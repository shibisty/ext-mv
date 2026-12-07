// Окно «Специальные возможности». При первой установке открывается само (viewer.html?welcome) как приветствие:
// сначала настройки, затем — тур по окну или «Пропустить». Позже — кнопкой «Доступность» (вверху и на стартовом окне).
import { applySettings, saveSettings, SCALES, type A11ySettings } from '../shared/a11y';
import { t } from './i18n';

export interface A11yDialog {
  open(welcome?: boolean): void;
  readonly settings: A11ySettings;
}

export function createA11yDialog(initial: A11ySettings, onTour: () => void): A11yDialog {
  const dlg = document.getElementById('dlgA11y') as HTMLDialogElement;
  const el = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;
  const scale = el<HTMLSelectElement>('a11yScale'), sens = el<HTMLInputElement>('a11ySens'), sensVal = el<HTMLOutputElement>('a11ySensVal');
  const checks = { contrast: el<HTMLInputElement>('a11yContrast'), readableFont: el<HTMLInputElement>('a11yFont'), reduceMotion: el<HTMLInputElement>('a11yMotion'),
    focusRing: el<HTMLInputElement>('a11yFocus'), invertY: el<HTMLInputElement>('a11yInvY') };
  const skip = el<HTMLButtonElement>('btnA11ySkip'), done = el<HTMLButtonElement>('btnA11yDone'), tour = el<HTMLButtonElement>('btnA11yTour');
  // тот же объект, что у камеры (attachCameraSettings): изменения действуют сразу
  const settings = initial;
  let welcome = false;

  const fill = () => {
    scale.value = String(SCALES.reduce((a, b) => (Math.abs(b - settings.scale) < Math.abs(a - settings.scale) ? b : a)));
    for (const [k, c] of Object.entries(checks)) c.checked = settings[k as keyof typeof checks];
    sens.value = String(settings.sensitivity);
    sensVal.value = settings.sensitivity.toFixed(2) + '×';
  };
  // каждое изменение применяется сразу — видно, как станет
  const commit = () => { applySettings(settings); saveSettings(settings); };
  scale.onchange = () => { settings.scale = +scale.value; commit(); };
  for (const [k, c] of Object.entries(checks)) c.onchange = () => { settings[k as keyof typeof checks] = c.checked; commit(); };
  sens.oninput = () => { settings.sensitivity = +sens.value; sensVal.value = settings.sensitivity.toFixed(2) + '×'; commit(); };

  const markSeen = () => { try { localStorage.setItem('onboarded', '1'); } catch { /* приватный режим */ } };
  tour.onclick = () => { markSeen(); dlg.close(); onTour(); };
  dlg.addEventListener('close', () => { if (welcome) markSeen(); welcome = false; });

  return {
    open(isWelcome = false) {
      welcome = isWelcome;
      fill();
      // data-i — чтобы при смене языка прямо в окне подписи остались те же
      el('a11yTitle').dataset.i = isWelcome ? 'a11y.welcome' : 'a11y.title';
      el('a11yTitle').textContent = t(el('a11yTitle').dataset.i!);
      tour.dataset.i = isWelcome ? 'a11y.start' : 'a11y.tour';
      skip.hidden = !isWelcome;
      done.hidden = isWelcome;
      tour.textContent = t(tour.dataset.i);
      tour.classList.toggle('primary', isWelcome);
      if (!dlg.open) dlg.showModal();
      (isWelcome ? tour : scale).focus();
    },
    get settings() { return settings; },
  };
}

/** Показать приветствие: страница открыта после установки (?welcome) и оно ещё не было пройдено. */
export function wantsWelcome(): boolean {
  let seen = false;
  try { seen = localStorage.getItem('onboarded') === '1'; } catch { /* приватный режим */ }
  return !seen && new URLSearchParams(location.search).has('welcome');
}
