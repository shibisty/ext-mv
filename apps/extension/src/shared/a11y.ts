// Специальные возможности: размер текста, высокая контрастность, удобочитаемый шрифт, меньше движения, заметная рамка
// фокуса, чувствительность и инверсия мыши. Хранятся в localStorage страницы расширения (общий для просмотрщика, попапа
// и боковой панели) и применяются классами на <html> и переменной --fs (множитель размера шрифтов в CSS).
import type { ModelViewer } from '@gmvjs/renderer';

export interface A11ySettings {
  /** Множитель размера текста: 1 … 1.75. */
  scale: number;
  contrast: boolean;
  readableFont: boolean;
  reduceMotion: boolean;
  focusRing: boolean;
  /** Множитель чувствительности мыши (поворот и сдвиг камеры): 0.25 … 2. */
  sensitivity: number;
  invertY: boolean;
}

const KEY = 'a11y';
export const SCALES = [1, 1.15, 1.3, 1.5, 1.75] as const;

const media = (q: string): boolean => { try { return globalThis.matchMedia?.(q).matches ?? false; } catch { return false; } };

/** По умолчанию — как в системе: «уменьшить движение» и «повышенная контрастность». */
export function defaultSettings(): A11ySettings {
  return { scale: 1, contrast: media('(prefers-contrast: more)') || media('(forced-colors: active)'), readableFont: false, reduceMotion: media('(prefers-reduced-motion: reduce)'),
    focusRing: false, sensitivity: 1, invertY: false };
}

const num = (v: unknown, lo: number, hi: number, d: number) => (typeof v === 'number' && isFinite(v) ? Math.max(lo, Math.min(hi, v)) : d);

export function loadSettings(): A11ySettings {
  const d = defaultSettings();
  let raw: Partial<A11ySettings> = {};
  try { raw = JSON.parse(localStorage.getItem(KEY) ?? '{}') as Partial<A11ySettings>; } catch { /* нет или испорчено */ }
  return {
    scale: num(raw.scale, 1, 1.75, d.scale),
    contrast: typeof raw.contrast === 'boolean' ? raw.contrast : d.contrast,
    readableFont: !!raw.readableFont,
    reduceMotion: typeof raw.reduceMotion === 'boolean' ? raw.reduceMotion : d.reduceMotion,
    focusRing: !!raw.focusRing,
    sensitivity: num(raw.sensitivity, 0.25, 2, 1),
    invertY: !!raw.invertY,
  };
}

export function saveSettings(s: A11ySettings): void {
  try { localStorage.setItem(KEY, JSON.stringify(s)); } catch { /* приватный режим */ }
}

/** Классы на <html>: hc (контраст), rf (шрифт), rm (меньше движения), fr (рамка фокуса); --fs — размер текста. */
export function applySettings(s: A11ySettings, root: HTMLElement = document.documentElement): void {
  root.style.setProperty('--fs', String(s.scale));
  root.classList.toggle('hc', s.contrast);
  root.classList.toggle('rf', s.readableFont);
  root.classList.toggle('rm', s.reduceMotion);
  root.classList.toggle('fr', s.focusRing || s.contrast);
}

/**
 * Чувствительность и инверсия мыши: камера просмотрщика получает поворот и сдвиг уже умноженными.
 * Настройки читаются при каждом движении — менять их можно на лету.
 */
const rawRotate = new WeakMap<object, (dx: number, dy: number) => void>();

export function attachCameraSettings(viewer: ModelViewer, get: () => A11ySettings): void {
  const cam = viewer.camera, rotate = cam.rotate.bind(cam), pan = cam.pan.bind(cam);
  rawRotate.set(cam, rotate);
  cam.rotate = (dx: number, dy: number) => { const s = get(); rotate(dx * s.sensitivity, dy * s.sensitivity * (s.invertY ? -1 : 1)); };
  cam.pan = (dx: number, dy: number) => { const s = get(); pan(dx * s.sensitivity, dy * s.sensitivity); };
}

/**
 * Камера с клавиатуры, когда холст в фокусе: стрелки — поворот вокруг модели (в полёте — обзор), + и − — масштаб (в полёте — скорость),
 * Home — показать модель целиком. Возвращает true, если клавиша обработана.
 */
export function cameraKey(viewer: ModelViewer, e: KeyboardEvent): boolean {
  // стрелки — без чувствительности и инверсии мыши: «вверх» всегда смотрит вверх
  const step = e.shiftKey ? 60 : 20, cam = viewer.camera, rotate = rawRotate.get(cam) ?? cam.rotate.bind(cam);
  switch (e.key) {
    case 'ArrowLeft': rotate(-step, 0); return true;
    case 'ArrowRight': rotate(step, 0); return true;
    // орбита: «вверх» поднимает камеру над моделью; полёт: «вверх» — взгляд вверх
    case 'ArrowUp': rotate(0, viewer.cameraMode === 'fly' ? -step : step); return true;
    case 'ArrowDown': rotate(0, viewer.cameraMode === 'fly' ? step : -step); return true;
    case '+': case '=': cam.zoom(0.85); return true;
    case '-': case '_': cam.zoom(1 / 0.85); return true;
    case 'Home': viewer.fit(); return true;
    default: return false;
  }
}
