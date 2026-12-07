// Тур по окну просмотрщика: подсветка элемента («окно» в затемнении) и карточка с пояснением рядом.
// Шаги со скрытыми элементами пропускаются. Клавиатура: → / Enter — дальше, ← — назад, Esc — закончить; фокус держится в карточке.
import { t } from './i18n';

export interface TourStep {
  /** CSS-селектор элемента, который подсвечивается (первый видимый). */
  target: string;
  /** Ключи словаря: заголовок и текст. */
  title: string;
  text: string;
}

export const VIEWER_TOUR: readonly TourStep[] = [
  { target: '#btnGame', title: 'tour.game', text: 'tour.game.t' },
  { target: '#left .row.wrap', title: 'tour.open', text: 'tour.open.t' },
  { target: '#archList', title: 'tour.list', text: 'tour.list.t' },
  { target: 'main', title: 'tour.view', text: 'tour.view.t' },
  { target: '#top .grp[role=group]', title: 'tour.tools', text: 'tour.tools.t' },
  { target: '#btnOrbit', title: 'tour.camera', text: 'tour.camera.t' },
  { target: '#btnView', title: 'tour.menu', text: 'tour.menu.t' },
  { target: '#right', title: 'tour.right', text: 'tour.right.t' },
  { target: '#btnExport', title: 'tour.export', text: 'tour.export.t' },
  { target: '#btnA11y', title: 'tour.a11y', text: 'tour.a11y.t' },
];

const visible = (el: Element | null): el is HTMLElement => !!el && (el as HTMLElement).offsetParent !== null && el.getBoundingClientRect().width > 0;

export interface Tour { start(steps?: readonly TourStep[]): void; readonly running: boolean }

export function createTour(onEnd: () => void): Tour {
  const root = document.getElementById('tour')!, hole = document.getElementById('tourHole')!, card = document.getElementById('tourCard')!;
  const title = document.getElementById('tourTitle')!, text = document.getElementById('tourText')!, counter = document.getElementById('tourStep')!;
  const back = document.getElementById('tourBack') as HTMLButtonElement, next = document.getElementById('tourNext') as HTMLButtonElement;
  const close = document.getElementById('tourClose') as HTMLButtonElement;
  let steps: TourStep[] = [], i = 0, returnFocus: HTMLElement | null = null;

  const place = () => {
    const step = steps[i];
    if (!step) return;
    const el = [...document.querySelectorAll(step.target)].find(visible);
    if (!el) return;
    const r = el.getBoundingClientRect(), pad = 4, vw = innerWidth, vh = innerHeight;
    Object.assign(hole.style, { left: `${r.left - pad}px`, top: `${r.top - pad}px`, width: `${r.width + pad * 2}px`, height: `${r.height + pad * 2}px` });
    // карточка: под элементом, если не помещается — над ним, иначе — по центру элемента (большие области)
    const cw = card.offsetWidth, ch = card.offsetHeight, gap = 12;
    let top = r.bottom + gap;
    if (top + ch > vh - 8) top = r.top - gap - ch;
    if (top < 8) top = Math.max(8, Math.min(vh - ch - 8, r.top + r.height / 2 - ch / 2));
    const left = Math.max(8, Math.min(vw - cw - 8, r.left + r.width / 2 - cw / 2));
    Object.assign(card.style, { left: `${left}px`, top: `${top}px` });
  };

  const show = () => {
    const step = steps[i]!;
    title.textContent = t(step.title);
    text.textContent = t(step.text, { info: t('top.info'), export: t('top.export') });
    counter.textContent = t('tour.step', { i: i + 1, n: steps.length });
    back.disabled = i === 0;
    next.textContent = i === steps.length - 1 ? t('tour.done') : t('tour.next');
    place();
    card.focus();
  };

  const end = () => {
    root.hidden = true;
    removeEventListener('resize', place);
    document.removeEventListener('keydown', onKey, true);
    returnFocus?.focus();
    onEnd();
  };
  const go = (d: number) => { const n = i + d; if (n < 0) return; if (n >= steps.length) { end(); return; } i = n; show(); };

  function onKey(e: KeyboardEvent): void {
    if (root.hidden) return;
    if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); end(); return; }
    const inButton = (e.target as HTMLElement | null)?.tagName === 'BUTTON';
    if (e.key === 'ArrowRight' || (e.key === 'Enter' && !inButton)) { e.preventDefault(); go(1); return; }
    if (e.key === 'ArrowLeft') { e.preventDefault(); go(-1); return; }
    // фокус не уходит из карточки (как в модальном окне)
    if (e.key === 'Tab') {
      const f = [...card.querySelectorAll<HTMLButtonElement>('button:not(:disabled)')];
      const at = f.indexOf(document.activeElement as HTMLButtonElement);
      if (e.shiftKey && at <= 0) { e.preventDefault(); f[f.length - 1]?.focus(); }
      else if (!e.shiftKey && at === f.length - 1) { e.preventDefault(); f[0]?.focus(); }
    }
  }

  back.onclick = () => go(-1);
  next.onclick = () => go(1);
  close.onclick = end;

  return {
    start(list = VIEWER_TOUR) {
      steps = list.filter((s) => [...document.querySelectorAll(s.target)].some(visible));
      if (!steps.length) { onEnd(); return; }
      returnFocus = document.activeElement as HTMLElement | null;
      i = 0;
      root.hidden = false;
      addEventListener('resize', place);
      document.addEventListener('keydown', onKey, true);
      show();
    },
    get running() { return !root.hidden; },
  };
}
