// E2E: первая установка — фон открывает viewer.html?welcome: окно специальных возможностей, затем тур по окну.
// Отдельный профиль: событие установки (onInstalled, reason 'install') срабатывает в нём заново.
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { chromium, type BrowserContext, type Page } from 'playwright-core';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

const ext = resolve(__dirname, '../dist/chrome');
let ctx: BrowserContext, page: Page;
const errors: string[] = [];

beforeAll(async () => {
  ctx = await chromium.launchPersistentContext(join(mkdtempSync(join(tmpdir(), 'gmv-a11y-')), 'profile'), {
    headless: false,
    executablePath: process.env.CHROMIUM_PATH || (process.platform === 'linux' ? '/opt/pw-browsers/chromium' : undefined),
    args: ['--headless=new', `--disable-extensions-except=${ext}`, `--load-extension=${ext}`, '--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
  });
  // вкладка приветствия открывается сама после установки
  const welcome = (p: Page) => p.url().includes('viewer.html');
  page = ctx.pages().find(welcome) ?? await ctx.waitForEvent('page', { predicate: welcome, timeout: 20000 });
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  await page.setViewportSize({ width: 1100, height: 760 });
  await page.waitForLoadState();
});
afterAll(async () => { await ctx?.close(); });

describe('специальные возможности и тур', () => {
  it('после установки: приветствие с настройками, адрес без ?welcome', async () => {
    await expect.poll(() => page.locator('#dlgA11y').isVisible(), { timeout: 20000 }).toBe(true);
    expect(page.url()).not.toContain('welcome');
    expect(await page.locator('#btnA11ySkip').isVisible()).toBe(true);
    expect(await page.locator('#btnA11yDone').isVisible()).toBe(false);
    expect(await page.evaluate(() => document.activeElement?.id)).toBe('btnA11yTour');
  });

  it('настройки применяются сразу и сохраняются', async () => {
    await page.selectOption('#a11yScale', '1.3');
    await page.locator('#a11yContrast').check();
    await page.locator('#a11yMotion').check();
    const html = await page.evaluate(() => ({ cls: document.documentElement.className, fs: document.documentElement.style.getPropertyValue('--fs'), bg: getComputedStyle(document.body).backgroundColor, font: getComputedStyle(document.body).fontSize }));
    expect(html.cls).toContain('hc');
    expect(html.cls).toContain('rm');
    expect(html.fs).toBe('1.3');
    expect(html.bg).toBe('rgb(0, 0, 0)');
    expect(parseFloat(html.font)).toBeCloseTo(13 * 1.3, 1);
    expect(JSON.parse(await page.evaluate(() => localStorage.getItem('a11y') ?? '{}'))).toMatchObject({ scale: 1.3, contrast: true, reduceMotion: true });
  });

  it('тур проходит по окну просмотра и возвращает стартовое окно', async () => {
    await page.locator('#btnA11yTour').click();
    await expect.poll(() => page.locator('#tour').isVisible()).toBe(true);
    expect(await page.locator('#app').isVisible()).toBe(true);
    const titles: string[] = [];
    for (let i = 0; i < 20 && (await page.locator('#tour').isVisible()); i++) {
      titles.push((await page.locator('#tourTitle').textContent()) ?? '');
      // подсветка совпадает с элементом шага (не нулевая и в пределах окна)
      const box = await page.locator('#tourHole').boundingBox();
      expect(box!.width).toBeGreaterThan(10);
      await page.keyboard.press('ArrowRight');
    }
    expect(titles.length).toBeGreaterThanOrEqual(9);
    expect(new Set(titles).size).toBe(titles.length);
    await expect.poll(() => page.locator('#start').isVisible()).toBe(true);
    expect(await page.evaluate(() => localStorage.getItem('onboarded'))).toBe('1');
  });

  it('повторно: кнопка «Доступность», без приветствия; Esc закрывает тур', async () => {
    await page.reload();
    await page.waitForLoadState();
    expect(await page.locator('#dlgA11y').isVisible()).toBe(false);
    await page.locator('#btnA11yStart').click();
    expect(await page.locator('#btnA11yDone').isVisible()).toBe(true);
    expect(await page.locator('#a11yContrast').isChecked()).toBe(true);
    await page.locator('#btnA11yTour').click();
    await expect.poll(() => page.locator('#tour').isVisible()).toBe(true);
    await page.keyboard.press('Escape');
    await expect.poll(() => page.locator('#tour').isVisible()).toBe(false);
    expect(await page.locator('#start').isVisible()).toBe(true);
  });

  it('камера с клавиатуры: холст в фокусе, стрелки поворачивают', async () => {
    await page.locator('#gameGrid .card').first().click();
    await page.locator('#gl').focus();
    const yaw = () => page.evaluate(() => (globalThis as unknown as { __gmvViewer: { camera: { yaw: number } } }).__gmvViewer.camera.yaw);
    const before = await yaw();
    await page.keyboard.press('ArrowRight');
    expect(await yaw()).not.toBe(before);
    expect(errors).toEqual([]);
  });
});
