// Страница просмотрщика: стартовое окно выбора игры, верхняя панель инструментов, ресурсы слева, сцена/меши/анимации справа.
import {
  buildDiagnostics, createRegistry, engineTitle, presetText, tr, translatePlacement, instanceAt, rotatePlacement, sceneTree, ViewerSession, writeZip,
  type ArchiveItem, type BlobFile, type DecodedImage, type ExportContext, type ExportTexture, type GamePreset, type Model, type Motion, type NodeBlend, type NodeLayer, type NodeMotion, type RayHit, type SceneNode,
} from '@gmvjs/core';
import { allEngines } from '@gmvjs/all';
import { configureAssimp } from '@gmvjs/assimp';
import { autoLayers, XRAY_FX_PART } from '@gmvjs/xray-v1';
import { ModelViewer, type ViewerTool } from '@gmvjs/renderer';
import { attachDrop } from './drop';
import { loadWorkspace, needsAccess, requestAccess, restoreInto, sourceName, type Workspace } from '../shared/workspace';
import { createExportDialog } from './export-dialog';
import { createLayers } from './layers';
import { createStartScreen } from './start';
import { applyDom, initLang, onLangChange, setLang, t } from './i18n';
import { applySettings, attachCameraSettings, cameraKey, loadSettings } from '../shared/a11y';
import { createA11yDialog, wantsWelcome } from './a11y-dialog';
import { createTour } from './tour';

// специальные возможности — до всего остального, чтобы окно сразу открылось с нужным размером текста и контрастом
const a11yInitial = loadSettings();
applySettings(a11yInitial);

const $ = <T extends HTMLElement = HTMLElement>(id: string): T => {
  const el = document.getElementById(id);
  if (!el) throw new Error('missing element #' + id);
  return el as T;
};
const input = (id: string) => $<HTMLInputElement>(id);
const select = (id: string) => $<HTMLSelectElement>(id);
const button = (id: string) => $<HTMLButtonElement>(id);

const PREF_KEY = 'fmt';
const prefGet = (k: string): string | null => { try { return localStorage.getItem(k); } catch { return null; } };
const prefSet = (k: string, v: string): void => { try { localStorage.setItem(k, v); } catch { /* приватный режим */ } };
// язык — до создания интерфейса: статусы сессии и названия пресетов берутся на нём
await initLang(prefGet('lang'));
const appVersion = (() => { try { return chrome.runtime.getManifest().version; } catch { return ''; } })();

function setStatus(text: string, err = false): void {
  const s = $('status');
  s.textContent = text;
  s.className = 'status' + (err ? ' err' : '');
}

// ---------- состояние страницы ----------
let curMotion = -1;
let pendingMesh = -1;
let archItems: ArchiveItem[] = [];
/** Выбранный объект сцены: меш или экземпляр. */
let selection: { kind: 'mesh'; mesh: number } | { kind: 'instance'; index: number } | null = null;

// ---------- ядро ----------
// assimpjs кладётся в lib/ при сборке (scripts/build.mjs, без eval для CSP); assimpjs-all.* — если положить вручную
configureAssimp({ baseUrl: new URL('lib/', location.href).href, scripts: ['assimpjs.js', 'assimpjs-all.js'] });
const registry = createRegistry(allEngines);
const session = new ViewerSession(registry, prefGet(PREF_KEY));
let viewer: ModelViewer;
try {
  viewer = new ModelViewer($<HTMLCanvasElement>('gl'), {
    onFrame: (s) => {
      const m = s.motion;
      if (!m) return;
      input('rngTime').value = String(Math.round((s.time / (m.duration || 1)) * 1000));
      $('lblTime').textContent = `${s.time.toFixed(2)} / ${m.duration.toFixed(2)}`;
    },
    onEnded: () => { button('btnPlay').textContent = '▶'; },
    onAim: () => syncAim(),
    onPick: (hit) => pickHit(hit),
    onToolDrag: (dx, dy, e) => (viewer.tool === 'move' ? moveSelected(e, dx, dy) : rotateSelected(dx * 0.01)),
  });
} catch (e) {
  setStatus(t('status.webgl', { error: (e as Error).message }), true);
  throw e;
}
$('ver').textContent = appVersion ? 'v' + appVersion : '';
// мышь: чувствительность и инверсия из настроек; клавиатура: стрелки, + / −, Home, когда холст в фокусе
attachCameraSettings(viewer, () => a11yInitial);
$<HTMLCanvasElement>('gl').addEventListener('keydown', (e) => { if (!e.ctrlKey && !e.metaKey && !e.altKey && cameraKey(viewer, e)) { e.preventDefault(); flySpeedLabel(); } });
// для автотестов и отладки из консоли
(globalThis as unknown as { __gmvViewer: ModelViewer }).__gmvViewer = viewer;
session.on('status', ({ text, error }) => {
  setStatus(text, error);
  button('btnDiag').hidden = !(error && session.lastFailure);
});

// ---------- стартовое окно и выбор игры ----------
const start = createStartScreen($('start'), $('gameGrid'), input('gameFilter'), button('btnBack'), registry.games, (id) => {
  const changed = id !== session.preset.id;
  session.setPreset(id);
  enterViewer();
  // другая игра, а архивы прошлой ещё открыты: подсказать про «Очистить»
  if (changed && session.archives.length) setStatus(t('status.otherGame'));
});
function enterViewer(): void {
  start.hide();
  $('app').hidden = false;
}
button('btnGame').onclick = () => start.show(session.preset.id, true);

// ---------- специальные возможности и тур по окну ----------
// тур идёт по окну просмотра: со стартового окна оно открывается на время тура, потом стартовое возвращается
let tourFromStart = false;
const tour = createTour(() => { if (tourFromStart) start.show(prefGet(PREF_KEY)); tourFromStart = false; });
const a11yDialog = createA11yDialog(a11yInitial, () => {
  tourFromStart = start.visible;
  if (tourFromStart) enterViewer();
  requestAnimationFrame(() => tour.start());
});
button('btnA11y').onclick = () => a11yDialog.open();
button('btnA11yStart').onclick = () => a11yDialog.open();

function applyPreset(p: GamePreset): void {
  const ui = p.ui ?? {}, exts = session.modelExtensions, motionExts = registry.presetMotionExtensions(p), x = presetText(p);
  $('gameTitle').textContent = x.title;
  button('btnGame').dataset.preset = p.id;
  $('fmtHint').textContent = x.hint;
  setHintOpen(false);
  input('fileModel').accept = exts.map((e) => '.' + e).join(',');
  input('fileModel').multiple = true; // спутники: .mtl/.bin (assimp), .vvd/.vtx (Source), *T.mdl (GoldSrc)
  const hasMotions = motionExts.length > 0 || !!ui.motionAny;
  button('btnOmf').hidden = !hasMotions;
  button('btnOmf').textContent = x.motionLabel ?? '+ .' + (motionExts[0] ?? 'omf');
  input('fileOmf').accept = (ui.motionAny ? exts : motionExts).map((e) => '.' + e).join(',');
  $('lblZup').hidden = !ui.zUp;
  $('lblInv').hidden = !ui.invertQuat;
  button('btnArch').hidden = !ui.archives;
  input('fileArch').accept = (ui.archiveExts ?? ['bsa']).map((e) => '.' + e).join(',');
  button('btnArch').textContent = x.archiveLabel ?? t('left.archive');
  input('fileDisc').accept = registry.containerExtensions().map((e) => '.' + e).join(',');
  prefSet(PREF_KEY, p.id);
  refreshArchList();
}
// подсказка пресета: свёрнута до 4 строк, «Подробнее» раскрывает её целиком
function setHintOpen(open: boolean): void {
  const hint = $('fmtHint'), btn = button('btnHint');
  hint.classList.toggle('clamp', !open);
  btn.textContent = t(open ? 'left.hintLess' : 'left.hintMore');
  btn.setAttribute('aria-expanded', String(open));
  // кнопка нужна, только если текст не помещается в 4 строки
  btn.hidden = !open && hint.scrollHeight <= hint.clientHeight + 1;
}
button('btnHint').onclick = () => setHintOpen($('fmtHint').classList.contains('clamp'));
new ResizeObserver(() => { if ($('fmtHint').classList.contains('clamp')) setHintOpen(false); }).observe($('fmtHint'));
session.on('preset', applyPreset);

// ---------- модель, текстуры, анимации ----------
const meshStatus: Array<[string, boolean]> = [];

async function applyTextures(): Promise<void> {
  const m = session.model;
  if (!m) return;
  await Promise.all(m.meshes.map(async (_, i) => {
    const r = await session.resolveTexture(i);
    if (session.model !== m) return; // модель уже сменилась
    if (r.image) viewer.setTexture(i, r.image);
    meshStatus[i] = [r.label, r.ok];
    updateRow(i);
    // карта нормалей: из материала модели или рядом с диффузной (_n, _nohq, __n_d, _normal…)
    const n = await session.resolveNormal(i, r.source);
    if (session.model !== m) return;
    viewer.setNormalMap(i, n.image, n.packing);
    // PBR: шероховатость, металличность, AO, блик (из материала или упакованные карты рядом)
    const sf = await session.resolveSurface(i, r.source);
    if (session.model !== m) return;
    viewer.setSurface(i, sf.image);
    if (n.label || sf.label) { meshStatus[i] = [[r.label, n.label, sf.label].filter(Boolean).join(' · '), r.ok]; updateRow(i); }
  }));
}

session.on('model', ({ model, main, keepView }) => {
  enterViewer();
  // та же модель с другими настройками вида (Model.options): камера остаётся на месте
  const cam = keepView ? { yaw: viewer.camera.yaw, pitch: viewer.camera.pitch, dist: viewer.camera.dist, target: [...viewer.camera.target] } : null;
  viewer.setModel(model);
  if (cam) Object.assign(viewer.camera, cam);
  rebuildOptions(model);
  input('rngClip').value = '1000';
  applyClip();
  input('rngDist').value = '1000';
  applyDist();
  flySpeedLabel();
  input('chkZup').checked = !!model.defaultZUp;
  input('chkInvQuat').checked = false;
  curMotion = -1;
  $('info').textContent = [t('info.file', { name: main.name }), ...model.info].join('\n');
  setSelection(null);
  rebuildMeshList();
  const tree = sceneTree(model);
  layers.set(tree);
  $('layersInfo').textContent = model.instances?.placements.length ? t('right.objects', { n: model.instances.placements.length }) : '';
  rebuildMotions(session.motions);
  void applyTextures();
});
session.on('motions', rebuildMotions);
session.on('textures', () => void applyTextures());
session.on('archives', () => refreshArchList());
// ---------- полоса прогресса долгих операций ----------
function showProgress(p: { text: string; done?: number; total?: number } | null): void {
  const el = $('progress');
  if (!p) { el.hidden = true; return; }
  el.hidden = false;
  const known = p.total !== undefined && p.total > 0 && p.done !== undefined;
  el.classList.toggle('busy', !known);
  const pc = known ? Math.round((100 * p.done!) / p.total!) : 0;
  $('progressFill').style.width = known ? pc + '%' : '';
  $('progressText').textContent = known ? `${p.text} — ${t('progress.percent', { p: pc })}` : p.text;
  if (known) el.setAttribute('aria-valuenow', String(pc)); else el.removeAttribute('aria-valuenow');
}
session.on('progress', showProgress);

/** Настройки вида модели (диски, винил, окраска NFS World…): выпадающие списки, смена — пересборка модели. */
function rebuildOptions(model: Model): void {
  const box = $('modelOptions'), list = model.options ?? [];
  $('paneOptions').hidden = !list.length;
  box.textContent = '';
  for (const o of list) {
    const row = document.createElement('label');
    row.className = 'row';
    const span = document.createElement('span');
    span.textContent = o.label;
    const sel = document.createElement('select');
    sel.style.flex = '1';
    sel.style.minWidth = '0';
    for (const v of o.values) { const op = document.createElement('option'); op.value = v.id; op.textContent = v.label; sel.append(op); }
    sel.value = o.value;
    sel.onchange = () => { sel.disabled = true; void session.setModelOption(o.id, sel.value); };
    row.append(span, sel);
    box.append(row);
  }
}

function rebuildMeshList(): void {
  const box = $('meshList'), model = session.model;
  box.textContent = '';
  meshStatus.length = 0;
  model?.meshes.forEach((m, i) => {
    const row = document.createElement('div');
    row.className = 'mesh';
    row.id = 'mesh' + i;
    const cb = document.createElement('input');
    cb.type = 'checkbox';
    cb.checked = !m.defaultHidden;
    cb.onchange = () => { viewer.renderer.setMeshVisible(i, cb.checked); layers.syncLeaf(`m${i}`); };
    const nm = document.createElement('span');
    nm.className = 'n';
    nm.textContent = `${m.name || '#' + i}${m.texture && m.texture !== m.name && !m.name.endsWith(m.texture) ? ' — ' + m.texture : ''}`;
    nm.title = [m.texture, m.shader, m.material].filter(Boolean).join('\n');
    nm.onclick = () => setSelection({ kind: 'mesh', mesh: i });
    const st = document.createElement('span');
    st.className = 'st';
    const bt = document.createElement('button');
    bt.textContent = '…';
    bt.title = t('mesh.pick');
    bt.onclick = () => { pendingMesh = i; input('fileMeshTex').value = ''; input('fileMeshTex').click(); };
    row.append(cb, nm, st, bt);
    box.append(row);
  });
}
function updateRow(i: number): void {
  const st = document.querySelector<HTMLElement>(`#mesh${i} .st`);
  if (!st) return;
  const [t, ok] = meshStatus[i] ?? ['', false];
  st.textContent = t;
  st.className = 'st ' + (ok ? 'ok' : 'bad');
}
const meshCheckbox = (i: number) => document.querySelector<HTMLInputElement>(`#mesh${i} input[type=checkbox]`);

function motionLabel(m: Motion): string {
  if (m.load) return m.name;
  return `${m.name} (${m.frames ? t('anim.frames', { n: m.frames }) : t('anim.seconds', { n: m.duration.toFixed(2) })})${m.kind === 'xray' && m.part ? ' · ' + t('anim.part', { part: m.part }) : ''}${m.source && m.source !== 'model' ? ' · ' + m.source : ''}`;
}

/** Анимация части тела X-Ray: остальные части играют выбранную (или подобранную) анимацию. */
function rebuildLayers(m: Motion | null): Motion | null {
  const sel = select('motionLayer'), lbl = $('lblLayer');
  sel.textContent = '';
  const cap = lbl.querySelector<HTMLElement>('[data-i]');
  if (cap) cap.textContent = t(m?.kind === 'node' ? 'anim.layerNode' : 'anim.layer');
  if (m?.kind === 'node') return rebuildNodeLayers(m);
  if (!m || m.kind !== 'xray' || !m.part || m.part === XRAY_FX_PART) { lbl.hidden = true; return m; }
  const auto = autoLayers(m, session.motions);
  const add = (parent: HTMLElement, v: string, text: string) => { const o = document.createElement('option'); o.value = v; o.textContent = text; parent.append(o); };
  add(sel, 'auto', t('anim.layerAuto', { names: auto.map((x) => x.name).join(' + ') || '—' }));
  add(sel, 'none', t('anim.layerNone'));
  const groups = new Map<string, HTMLOptGroupElement>();
  session.motions.forEach((x, i) => {
    if (x.kind !== 'xray' || !x.part || x.part === m.part || x.part === XRAY_FX_PART) return;
    let g = groups.get(x.part);
    if (!g) { g = document.createElement('optgroup'); g.label = x.part; groups.set(x.part, g); sel.append(g); }
    add(g, String(i), x.name);
  });
  lbl.hidden = groups.size === 0;
  sel.value = 'auto';
  return { ...m, layers: auto };
}
/** Слои поверх анимации узлов (Enfusion: прицеливание, дыхание): «авто» — подобранный движком слой. */
function rebuildNodeLayers(m: NodeMotion): Motion {
  const sel = select('motionLayer'), lbl = $('lblLayer'), pool = m.layerPool ?? [];
  const shown: NodeMotion = { ...m, layers: [] };
  if (!pool.length) { lbl.hidden = true; return shown; }
  const add = (parent: HTMLElement, v: string, text: string) => { const o = document.createElement('option'); o.value = v; o.textContent = text; parent.append(o); };
  add(sel, 'auto', t('anim.layerAuto', { names: m.layerAuto?.join(' + ') || '—' }));
  add(sel, 'none', t('anim.layerOff'));
  const groups = new Map<string, HTMLOptGroupElement>();
  pool.forEach((x, i) => {
    const dir = x.name.includes('/') ? x.name.slice(0, x.name.lastIndexOf('/')) : '';
    let g = groups.get(dir);
    if (!g) { g = document.createElement('optgroup'); g.label = dir || '—'; groups.set(dir, g); sel.append(g); }
    add(g, String(i), x.name.slice(x.name.lastIndexOf('/') + 1));
  });
  lbl.hidden = false;
  sel.value = 'auto';
  void applyNodeLayers(shown, 'auto');
  return shown;
}
async function applyNodeLayers(shown: NodeMotion, v: string): Promise<void> {
  const pool = shown.layerPool ?? [];
  const pick = v === 'none' ? [] : v === 'auto' ? pool.filter((p) => shown.layerAuto?.includes(p.name)) : [pool[+v]].filter((x): x is NodeMotion => !!x);
  const layers: NodeLayer[] = [];
  for (let p of pick) {
    if (p.load) {
      try {
        const idx = pool.indexOf(p), full = (await p.load()) as NodeMotion;
        if (idx >= 0) pool[idx] = full;
        p = full;
      } catch (e) { setStatus(t('anim.error', { error: (e as Error).message }), true); continue; }
    }
    layers.push({ motion: p, ...(p.asLayer?.(p) ?? {}) });
  }
  shown.layers = layers;
  syncAim();
  if (layers.length) setStatus(t('anim.layerOn', { names: layers.map((l) => l.motion.name.slice(l.motion.name.lastIndexOf('/') + 1)).join(' + ') }));
}
/** Ползунки прицела: показаны, если у слоя есть сетка поз; +100 — вправо/вверх (столбец 0 — вправо, строка 2 — вверх). */
function syncAim(): void {
  const g = viewer.aimGrid();
  $('aimRow').hidden = !g;
  if (!g) return;
  const lx = $('aimRow').querySelector<HTMLElement>('[data-i="anim.aimX"]'), ly = $('aimRow').querySelector<HTMLElement>('[data-i="anim.aimY"]');
  const yLabel = input('rngAimY').closest('label') as HTMLElement | null;
  if (isBlend(g)) {
    // смешивание анимаций: ползунок — параметр последовательности (направление движения и т. п.) от края до края
    const val = (k: 0 | 1, pos: number, n: number) => { const p = g.params?.[k]; return p ? `${p.name} ${Math.round(p.start + (p.end - p.start) * (n > 1 ? pos / (n - 1) : 0))}` : ''; };
    input('rngAimX').value = String(Math.round((g.cols > 1 ? g.x / (g.cols - 1) : 0) * 200 - 100));
    input('rngAimY').value = String(Math.round((g.rows > 1 ? g.y / (g.rows - 1) : 0) * 200 - 100));
    if (lx) lx.textContent = val(0, g.x, g.cols) || '↔';
    if (ly) ly.textContent = val(1, g.y, g.rows) || '↕';
    if (yLabel) yLabel.hidden = g.rows < 2;
    return;
  }
  if (lx) lx.textContent = t('anim.aimX');
  if (ly) ly.textContent = t('anim.aimY');
  if (yLabel) yLabel.hidden = false;
  input('rngAimX').value = String(Math.round((1 - g.x) * 100));
  input('rngAimY').value = String(Math.round((g.y - 1) * 100));
}
const isBlend = (g: object): g is NodeBlend => 'motions' in g;
const aimInput = () => {
  const g = viewer.aimGrid();
  if (!g) return;
  if (isBlend(g)) {
    g.x = ((+input('rngAimX').value + 100) / 200) * Math.max(0, g.cols - 1);
    g.y = ((+input('rngAimY').value + 100) / 200) * Math.max(0, g.rows - 1);
    syncAim();
    return;
  }
  g.x = Math.max(0, Math.min(g.cols - 1, 1 - +input('rngAimX').value / 100));
  g.y = Math.max(0, Math.min(g.rows - 1, 1 + +input('rngAimY').value / 100));
};
input('rngAimX').oninput = aimInput;
input('rngAimY').oninput = aimInput;
select('motionLayer').onchange = () => {
  const cur = viewer.state.motion;
  if (cur?.kind === 'node') { void applyNodeLayers(cur, select('motionLayer').value); return; }
  const base = session.motions[curMotion];
  if (!base || base.kind !== 'xray') return;
  const v = select('motionLayer').value, auto = autoLayers(base, session.motions);
  let layers = auto;
  if (v === 'none') layers = [];
  else if (v !== 'auto') { const pick = session.motions[+v]; if (pick?.kind === 'xray') layers = [pick, ...auto.filter((x) => x.part !== pick.part)]; }
  const time = viewer.state.time;
  viewer.setMotion({ ...base, layers });
  viewer.state.time = time;
};
function rebuildMotions(list: readonly Motion[]): void {
  const sel = select('motionSel');
  sel.textContent = '';
  const add = (v: number, t: string) => { const o = document.createElement('option'); o.value = String(v); o.textContent = t; sel.append(o); };
  add(-1, t('anim.bind'));
  list.forEach((m, i) => add(i, motionLabel(m)));
  if (curMotion >= list.length) curMotion = -1;
  sel.value = String(curMotion);
  // длинные списки (Metro: тысячи анимаций) — с поиском
  input('motionFilter').hidden = list.length < 20;
  filterMotions();
}
async function selectMotion(i: number): Promise<void> {
  curMotion = i;
  let m = i >= 0 ? session.motions[i] ?? null : null;
  // анимации из длинных списков (Metro) читаются при выборе
  if (m?.load) {
    const model = session.model;
    try {
      setStatus(t('anim.loading', { name: m.name }));
      const full = { ...(await m.load()), source: m.source };
      if (session.model !== model) return;
      session.motions[i] = full;
      m = full;
      const opt = select('motionSel').querySelector<HTMLOptionElement>(`option[value="${i}"]`);
      if (opt) opt.textContent = motionLabel(full);
      setStatus(t('anim.loaded', { name: full.name }));
    } catch (e) {
      setStatus(t('anim.error', { error: (e as Error).message }), true);
      return;
    }
  }
  if (curMotion !== i) return;
  viewer.setMotion(rebuildLayers(m));
  syncAim();
  input('chkInvQuat').checked = viewer.state.invert;
  button('btnPlay').textContent = '⏸';
}

function filterMotions(): void {
  const q = input('motionFilter').value.trim().toLowerCase();
  for (const o of select('motionSel').options) o.hidden = !!q && o.value !== '-1' && !o.textContent!.toLowerCase().includes(q);
}
input('motionFilter').oninput = filterMotions;
select('motionSel').onchange = (e) => void selectMotion(parseInt((e.target as HTMLSelectElement).value, 10));
button('btnPlay').onclick = () => { viewer.state.playing = !viewer.state.playing; button('btnPlay').textContent = viewer.state.playing ? '⏸' : '▶'; };
input('rngTime').oninput = (e) => { viewer.seek(+(e.target as HTMLInputElement).value / 1000); button('btnPlay').textContent = '▶'; };
input('rngSpeed').oninput = (e) => { const v = +(e.target as HTMLInputElement).value; viewer.state.speed = v; $('lblSpeed').textContent = v.toFixed(1) + '×'; };
input('chkLoop').onchange = (e) => { viewer.state.loop = (e.target as HTMLInputElement).checked; };
input('chkInvQuat').onchange = (e) => { viewer.state.invert = (e.target as HTMLInputElement).checked; };

// ---------- вид (выпадающее меню) ----------
const syncView = () => {
  Object.assign(viewer.options, {
    tex: input('chkTex').checked, wire: input('chkWire').checked, skeleton: input('chkSkeleton').checked, grid: input('chkGrid').checked, alpha: input('chkAlpha').checked,
    normals: input('chkNormals').checked, normalFlipY: input('chkNormFlip').checked, pbr: input('chkPbr').checked,
    normalView: +select('selNormView').value as 0 | 1 | 2 | 3, normalStrength: +input('rngNI').value,
    lightmap: input('chkLm').checked, lightmapScale: +input('rngLm').value, screenFx: input('chkFx').checked,
  });
  $('lblLm').textContent = (+input('rngLm').value).toFixed(2);
};
for (const id of ['chkTex', 'chkWire', 'chkSkeleton', 'chkGrid', 'chkAlpha', 'chkNormals', 'chkNormFlip', 'chkPbr', 'chkLm', 'chkFx']) input(id).onchange = syncView;
input('rngLm').oninput = syncView;
select('selNormView').onchange = syncView;
input('rngNI').oninput = () => { $('lblNI').textContent = (+input('rngNI').value).toFixed(2); syncView(); };
syncView();

/** Выпадающие окна верхней панели: закрываются щелчком мимо и Esc. */
function popup(btnId: string, boxId: string): { close(): void } {
  const btn = button(btnId), box = $(boxId);
  const set = (open: boolean) => { box.hidden = !open; btn.setAttribute('aria-expanded', String(open)); };
  btn.onclick = (e) => { e.stopPropagation(); set(box.hidden); };
  document.addEventListener('pointerdown', (e) => { if (!box.hidden && !box.contains(e.target as Node) && e.target !== btn) set(false); });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !box.hidden) set(false); });
  return { close: () => set(false) };
}
popup('btnView', 'viewMenu');
popup('btnInfo', 'infoPop');

// ---------- камера: орбита / полёт, срез ----------
const flySpeedLabel = () => { $('lblFlySpeed').textContent = viewer.cameraMode === 'fly' ? t('cam.speed', { v: viewer.camera.speed < 10 ? viewer.camera.speed.toFixed(1) : Math.round(viewer.camera.speed) }) : ''; };
function setCameraMode(mode: 'orbit' | 'fly'): void {
  viewer.setCameraMode(mode);
  button('btnOrbit').classList.toggle('on', mode === 'orbit');
  button('btnFly').classList.toggle('on', mode === 'fly');
  flySpeedLabel();
  (document.activeElement as HTMLElement | null)?.blur();
}
button('btnOrbit').onclick = () => setCameraMode('orbit');
button('btnFly').onclick = () => setCameraMode('fly');
button('btnCam').onclick = () => viewer.fit();
$<HTMLCanvasElement>('gl').addEventListener('wheel', () => flySpeedLabel(), { passive: true });
const applyClip = () => {
  const v = +input('rngClip').value;
  if (v >= 1000 || !viewer.model) { viewer.options.clipY = undefined; $('lblClip').textContent = t('view.clipOff'); return; }
  const [lo, hi] = viewer.heightRange(), y = lo + ((hi - lo) * v) / 1000;
  viewer.options.clipY = y;
  $('lblClip').textContent = y.toFixed(1);
};
input('rngClip').oninput = applyClip;
// дальность прорисовки: 1000 — без ограничения, иначе по логарифмической шкале от 20 единиц до размера сцены
const fmtTris = (n: number) => (n >= 1e6 ? (n / 1e6).toFixed(1) + 'M' : n >= 1e3 ? Math.round(n / 1e3) + 'K' : String(Math.round(n)));
const distLabel = () => {
  const d = viewer.options.drawDistance;
  $('lblDist').textContent = `${d ? Math.round(d) : '∞'} · ${t('view.drawn', { n: fmtTris(viewer.renderer.drawStats.tris) })}`;
};
const applyDist = () => {
  const v = +input('rngDist').value, size = Math.max(40, viewer.renderer.bounds.radius * 2);
  viewer.options.drawDistance = v >= 1000 || !viewer.model ? undefined : 20 * Math.pow(size / 20, v / 1000);
  distLabel();
};
input('rngDist').oninput = applyDist;
setInterval(() => { if (!$('lblDist').closest('[hidden]')) distLabel(); }, 500);
input('chkZup').onchange = (e) => { viewer.setZUp((e.target as HTMLInputElement).checked); applyClip(); };

// ---------- инструменты: камера, выбор, поворот ----------
function setTool(t: ViewerTool): void {
  viewer.tool = t;
  for (const [id, v] of [['toolCamera', 'camera'], ['toolSelect', 'select'], ['toolMove', 'move'], ['toolRotate', 'rotate']] as const) button(id).classList.toggle('on', t === v);
  $('rotSteps').hidden = t !== 'rotate';
  const main = document.querySelector('main')!;
  main.classList.toggle('tool-select', t === 'select');
  main.classList.toggle('tool-rotate', t === 'rotate' || t === 'move');
  showSelInfo();
}
button('toolCamera').onclick = () => setTool('camera');
button('toolSelect').onclick = () => setTool('select');
button('toolRotate').onclick = () => setTool('rotate');
button('toolMove').onclick = () => setTool('move');
button('btnRotL').onclick = () => rotateSelected(-Math.PI / 2);
button('btnRotR').onclick = () => rotateSelected(Math.PI / 2);
document.addEventListener('keydown', (e) => {
  const t = e.target as HTMLElement | null;
  if (t && (t.tagName === 'INPUT' && !['checkbox', 'range', 'button'].includes((t as HTMLInputElement).type) || t.tagName === 'TEXTAREA' || t.tagName === 'SELECT') || $('app').hidden || e.ctrlKey || e.metaKey || e.altKey) return;
  if (viewer.cameraMode === 'fly' && /^Key[WASDQEC]$/.test(e.code)) return;
  if (e.code === 'KeyV') setTool('select');
  else if (e.code === 'KeyR') setTool('rotate');
  else if (e.code === 'KeyG') setTool('move');
  else if (e.code === 'KeyC') setTool('camera');
  else if (e.key === 'Escape' && selection && !$<HTMLDialogElement>('dlgExport').open) setSelection(null);
  else if (e.code === 'KeyF' && selection) focusSelection();
});

/** Диапазоны индексов выбранного (для подсветки). */
function selectionRanges(): Array<{ mesh: number; iStart: number; iCount: number }> {
  const m = session.model;
  if (!m || !selection) return [];
  if (selection.kind === 'mesh') return [{ mesh: selection.mesh, iStart: 0, iCount: m.meshes[selection.mesh]?.indices.length ?? 0 }];
  return m.instances?.placements[selection.index]?.ranges?.map((r) => ({ mesh: r.mesh, iStart: r.iStart, iCount: r.iCount })) ?? [];
}
function showSelInfo(): void {
  const box = $('selInfo'), m = session.model;
  if (!m || !selection) { box.hidden = true; return; }
  box.hidden = false;
  if (selection.kind === 'mesh') {
    const x = m.meshes[selection.mesh]!;
    box.textContent = `${t('sel.mesh', { i: selection.mesh, name: x.name })}${x.texture ? ' — ' + x.texture : ''} · ${t('sel.tris', { n: x.indices.length / 3 })}${viewer.tool === 'rotate' || viewer.tool === 'move' ? ' · ' + t('sel.rotateOnlyObjects') : ''}`;
  } else {
    const p = m.instances!.placements[selection.index]!, proto = m.instances!.protos[p.proto]!;
    box.textContent = `${p.group ?? t('sel.object')} · ${p.name} — ${proto.name}${p.hidden ? t('sel.hidden') : ''}${viewer.tool === 'rotate' ? ' · ' + t('sel.drag') : viewer.tool === 'move' ? ' · ' + t('sel.dragMove') : ''}`;
  }
}
function setSelection(s: typeof selection): void {
  selection = s;
  viewer.renderer.setHighlight(selectionRanges());
  document.querySelectorAll('.mesh.cur').forEach((r) => r.classList.remove('cur'));
  if (s?.kind === 'mesh') document.getElementById('mesh' + s.mesh)?.classList.add('cur');
  layers.reveal(s ? (s.kind === 'mesh' ? `m${s.mesh}` : `i${s.index}`) : null);
  showSelInfo();
}
function pickHit(hit: RayHit | null): void {
  const m = session.model;
  if (!m || !hit) { setSelection(null); return; }
  const inst = instanceAt(m, hit.mesh, hit.index);
  setSelection(inst >= 0 ? { kind: 'instance', index: inst } : { kind: 'mesh', mesh: hit.mesh });
}
function rotateSelected(angle: number): boolean {
  const m = session.model;
  if (!m || selection?.kind !== 'instance') { if (selection) showSelInfo(); return false; }
  const p = m.instances!.placements[selection.index]!;
  for (const r of rotatePlacement(m, selection.index, angle)) viewer.renderer.updateRange(r.mesh, r.vStart, r.vCount, r.iStart, r.iCount, !!p.hidden);
  return true;
}
/**
 * Перетаскивание выбранного объекта: по горизонтальной плоскости через его начало координат (луч мыши до и после),
 * с Ctrl — по вертикали (пропорционально расстоянию до камеры).
 */
function moveSelected(e: PointerEvent, dx: number, dy: number): boolean {
  const m = session.model;
  if (!m || selection?.kind !== 'instance') { if (selection) showSelInfo(); return false; }
  const p = m.instances!.placements[selection.index]!, up = viewer.renderer.zUpOn ? 2 : 1, piv = [p.pose[12]!, p.pose[13]!, p.pose[14]!];
  const d = [0, 0, 0];
  if (e.ctrlKey) {
    const eye = viewer.camera.eye(), dist = Math.hypot(...[0, 1, 2].map((k) => eye[k]! - viewer.renderer.toView(piv[0]!, piv[1]!, piv[2]!)[k]!));
    d[up] = -dy * dist * 0.002;
  } else {
    const hit = (cx: number, cy: number) => {
      const r = viewer.rayAt(cx, cy);
      if (!r || Math.abs(r.dir[up]!) < 1e-6) return null;
      const t = (piv[up]! - r.origin[up]!) / r.dir[up]!;
      return t > 0 ? r.origin.map((o, k) => o + r.dir[k]! * t) : null;
    };
    const a = hit(e.clientX - dx, e.clientY - dy), b = hit(e.clientX, e.clientY);
    if (!a || !b) return true;
    for (let k = 0; k < 3; k++) d[k] = b[k]! - a[k]!;
    // не уносить объект за горизонт одним рывком
    const len = Math.hypot(d[0]!, d[1]!, d[2]!), max = viewer.renderer.bounds.radius * 0.2;
    if (len > max) for (let k = 0; k < 3; k++) d[k] = (d[k]! / len) * max;
  }
  for (const r of translatePlacement(m, selection.index, d)) viewer.renderer.updateRange(r.mesh, r.vStart, r.vCount, r.iStart, r.iCount, !!p.hidden);
  return true;
}
/** Камера на выбранное: центр рамки его вершин. */
function focusSelection(): void {
  const m = session.model;
  if (!m || !selection) return;
  const lo = [Infinity, Infinity, Infinity], hi = [-Infinity, -Infinity, -Infinity];
  const add = (mesh: number, vStart: number, vCount: number) => {
    const P = m.meshes[mesh]!.pos;
    for (let v = vStart; v < vStart + vCount; v++) for (let k = 0; k < 3; k++) { const x = P[v * 3 + k]!; if (x < lo[k]!) lo[k] = x; if (x > hi[k]!) hi[k] = x; }
  };
  if (selection.kind === 'mesh') add(selection.mesh, 0, m.meshes[selection.mesh]!.vertexCount);
  else for (const r of m.instances!.placements[selection.index]!.ranges ?? []) add(r.mesh, r.vStart, r.vCount);
  if (!Number.isFinite(lo[0]!)) return;
  viewer.focusBox(lo, hi);
  flySpeedLabel();
}

// ---------- слои сцены ----------
const layers = createLayers($('layers'), {
  isVisible: (n) => {
    const m = session.model;
    if (n.kind === 'mesh') return viewer.renderer.isMeshVisible(n.mesh!);
    return !m?.instances?.placements[n.instance!]?.hidden;
  },
  setVisible: (leaves, visible) => {
    const m = session.model;
    if (!m) return;
    for (const n of leaves) {
      if (n.kind === 'mesh') {
        viewer.renderer.setMeshVisible(n.mesh!, visible);
        const cb = meshCheckbox(n.mesh!);
        if (cb) cb.checked = visible;
      } else if (n.kind === 'instance') {
        const p = m.instances!.placements[n.instance!]!;
        if (!p.hidden === visible) continue;
        p.hidden = !visible;
        for (const r of p.ranges ?? []) viewer.renderer.setRangeVisible(r.mesh, r.iStart, r.iCount, visible);
      }
    }
    showSelInfo();
  },
  select: (n: SceneNode) => setSelection(n.kind === 'mesh' ? { kind: 'mesh', mesh: n.mesh! } : { kind: 'instance', index: n.instance! }),
  focus: (n: SceneNode) => { if (n.kind !== 'group') { setSelection(n.kind === 'mesh' ? { kind: 'mesh', mesh: n.mesh! } : { kind: 'instance', index: n.instance! }); focusSelection(); } },
});

// ---------- архивы и ресурсы ----------
let texturesAdded = false; // открыты текстуры вне архивов — тоже повод для «Очистить»
let measureCanvas: HTMLCanvasElement | undefined;
/** Общая папка путей ("a/b/" для "a/b/c", "a/b/d/e"); пустая, если её нет. */
function commonDir(paths: readonly string[]): string {
  let p = paths[0] ?? '';
  for (const x of paths) { while (p && !x.startsWith(p)) p = p.slice(0, p.length - 1); if (!p) break; }
  const k = p.lastIndexOf('/');
  return k < 0 ? '' : p.slice(0, k + 1);
}
let allFiles = false; // режим «Все файлы»: проводник по образам, архивам и папкам
const ALL_LIMIT = 3000;
function fmtSize(n: number): string {
  const u = ['B', 'KB', 'MB', 'GB'];
  let i = 0;
  while (n >= 1024 && i < u.length - 1) { n /= 1024; i++; }
  return (i ? n.toFixed(n < 10 ? 1 : 0) : String(n)) + ' ' + u[i];
}
function setAllFiles(on: boolean): void {
  allFiles = on;
  button('modeModels').setAttribute('aria-pressed', String(!on));
  button('modeAll').setAttribute('aria-pressed', String(on));
  $('extractRow').hidden = !on;
  select('archList').setAttribute('aria-label', t(on ? 'left.listAll' : 'left.list'));
  refreshArchList();
}
function refreshArchList(): void {
  const sel = select('archList'), q = input('archFilter').value;
  const res: { items: ArchiveItem[]; total: number; bytes?: number } = allFiles ? session.allEntries(q, ALL_LIMIT) : session.archiveModels(q), { items, total } = res;
  sel.textContent = '';
  archItems = items;
  // общая для всех строк папка (корень распакованного билда и т. п.) не повторяется в каждой строке — она в подсказке
  const paths = items.map((it) => it.entry.path), cut = items.length > 1 ? commonDir(paths) : '';
  items.forEach((it, i) => {
    const o = document.createElement('option'); o.value = String(i);
    o.textContent = it.entry.path.slice(cut.length) + (allFiles && it.entry.size != null ? '  · ' + fmtSize(it.entry.size) : '');
    o.title = allFiles ? `${it.archive.name}: ${it.entry.path}` : it.entry.path;
    if (allFiles && session.isModelEntry(it)) o.className = 'model';
    sel.append(o);
  });
  // список без своей прокрутки (все строки видны), прокручивает обёртка #archBox — по вертикали и горизонтали
  sel.size = Math.max(2, items.length);
  // ширина по самой длинной строке: у списка-select max-content не учитывает строки
  const cs = getComputedStyle(sel), ctx = (measureCanvas ??= document.createElement('canvas')).getContext('2d');
  let w = 0;
  if (ctx) { ctx.font = `${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`; for (const o of sel.options) w = Math.max(w, ctx.measureText(o.text).width); }
  sel.style.width = w ? `${Math.ceil(w) + 24}px` : '';
  sel.title = cut ? cut + '…' : '';
  $('archBox').scrollTop = 0; $('archBox').scrollLeft = 0;
  $('archInfo').textContent = !session.archives.length ? ''
    : allFiles ? t('left.allInfo', { a: session.archives.length, n: total, size: fmtSize(res.bytes ?? 0) }) + (items.length < total ? t('left.shownN', { n: items.length }) : '')
    : t('left.archInfo', { a: session.archives.length, n: total }) + (items.length >= 400 ? t('left.shown400') : '');
  button('btnSave').disabled = true;
  button('btnExtract').textContent = t('left.extract', { n: total });
  button('btnExtract').disabled = !total;
  button('btnClear').disabled = !session.archives.length && !texturesAdded;
}
// «Очистить»: закрыть архивы, папки и текстуры прошлой игры, чтобы ресурсы разных игр не смешивались в списке
button('btnClear').onclick = () => {
  session.clearResources();
  texturesAdded = false;
  input('archFilter').value = '';
  refreshArchList();
};
input('archFilter').oninput = refreshArchList;
// стрелки в списке: держать выбранную строку в видимой части обёртки (сам список не прокручивается)
select('archList').addEventListener('keyup', () => {
  const sel = select('archList'), box = $('archBox'), i = sel.selectedIndex;
  if (i < 0 || !sel.options.length) return;
  const row = sel.scrollHeight / sel.options.length, top = sel.offsetTop + i * row;
  if (top < box.scrollTop) box.scrollTop = top;
  else if (top + row > box.scrollTop + box.clientHeight) box.scrollTop = top + row - box.clientHeight;
});
select('archList').onchange = (e) => {
  const it = archItems[+(e.target as HTMLSelectElement).value];
  if (!it) return;
  button('btnSave').disabled = false;
  // в «Все файлы» модель открывается, остальное — только сведения и «Сохранить файл»
  if (!allFiles || session.isModelEntry(it)) void session.openEntry(it);
  else setStatus(t('status.notModel', { name: it.entry.path, size: it.entry.size != null ? fmtSize(it.entry.size) : '?' }));
};
button('modeModels').onclick = () => setAllFiles(false);
button('modeAll').onclick = () => setAllFiles(true);

// ---------- извлечение файлов ----------
function saveBytes(name: string, data: Uint8Array, type = 'application/octet-stream'): void {
  const url = URL.createObjectURL(new Blob([data as BlobPart], { type })), a = document.createElement('a');
  a.href = url; a.download = name; a.click();
  setTimeout(() => URL.revokeObjectURL(url), 30000);
}
button('btnSave').onclick = async () => {
  const it = archItems[select('archList').selectedIndex];
  if (!it) return;
  try { saveBytes(it.entry.path.replace(/^.*\//, ''), await session.readEntry(it)); }
  catch (e) { setStatus(String((e as Error).message ?? e), true); }
};
type DirHandle = { getDirectoryHandle(n: string, o: { create: boolean }): Promise<DirHandle>; getFileHandle(n: string, o: { create: boolean }): Promise<{ createWritable(): Promise<{ write(d: BlobPart): Promise<void>; close(): Promise<void> }> }> };
button('btnExtract').onclick = async () => {
  const { items, total } = session.allEntries(input('archFilter').value, Infinity);
  if (!total) return;
  const picker = (window as unknown as { showDirectoryPicker?: (o: object) => Promise<DirHandle> }).showDirectoryPicker;
  let root: DirHandle | null = null;
  if (picker) {
    try { root = await picker({ mode: 'readwrite' }); } catch { return; } // отмена выбора папки
  }
  const zip: Array<[string, Uint8Array]> = [], errors: string[] = [];
  // несколько архивов: у каждого своя подпапка, чтобы одинаковые пути не перезаписали друг друга
  const multi = new Set(items.map((i) => i.archive)).size > 1, safe = (x: string) => x.replace(/[<>:"|?*\x00-\x1f]/g, '_').replace(/^\.+$/, '_');
  let done = 0;
  try {
    for (const it of items) {
      showProgress({ text: t('progress.extract', { name: it.entry.path }), done, total });
      const parts = [...(multi ? [it.archive.name.replace(/^.*[\\/]/, '')] : []), ...it.entry.path.split('/')].filter(Boolean).map(safe);
      try {
        const data = await session.readEntry(it);
        if (root) {
          let dir = root;
          for (const d of parts.slice(0, -1)) dir = await dir.getDirectoryHandle(d, { create: true });
          const w = await (await dir.getFileHandle(parts.at(-1)!, { create: true })).createWritable();
          await w.write(data as BlobPart); await w.close();
        } else zip.push([parts.join('/'), data]);
      } catch (e) { errors.push(`${it.entry.path}: ${(e as Error).message ?? e}`); }
      done++;
    }
    if (!root && zip.length) saveBytes('extracted.zip', writeZip(zip), 'application/zip');
  } finally { showProgress(null); }
  setStatus(t('status.extracted', { n: done - errors.length }) + (errors.length ? ' · ' + errors.slice(0, 3).join('; ') : ''), errors.length > 0 && done === errors.length);
};

// ---------- кнопки и файлы ----------
const pick = (btn: string, file: string) => { button(btn).onclick = () => { input(file).value = ''; input(file).click(); }; };
pick('btnModel', 'fileModel');
pick('btnOmf', 'fileOmf');
pick('btnTex', 'fileTex');
pick('btnTexDir', 'fileTexDir');
pick('btnFolder', 'fileFolder');
pick('btnArch', 'fileArch');
pick('btnDisc', 'fileDisc');
const filesOf = (id: string): File[] => Array.from(input(id).files ?? []);
input('fileModel').onchange = () => void session.addFiles(filesOf('fileModel'));
input('fileOmf').onchange = async () => { for (const f of filesOf('fileOmf')) await session.loadMotions(f); };
input('fileTex').onchange = () => { texturesAdded = true; refreshArchList(); void session.addFiles(filesOf('fileTex')); };
input('fileTexDir').onchange = () => { texturesAdded = true; session.addTextures(filesOf('fileTexDir')); refreshArchList(); };
// выбор папки: пока браузер перечисляет файлы (до события change), показываем неопределённый прогресс
button('btnFolder').addEventListener('click', () => showProgress({ text: t('progress.pick') }));
input('fileFolder').addEventListener('cancel', () => showProgress(null));
input('fileFolder').onchange = async () => {
  const list = filesOf('fileFolder');
  if (!list.length) { showProgress(null); return; }
  const a = await session.addFolderAsync(list);
  await session.openFolderArchives(a);
};
input('fileArch').onchange = () => void session.addArchives(filesOf('fileArch'));
// образ диска / установщик / архив игры: открывается как папка игры; без моделей пресета — сразу «Все файлы»
input('fileDisc').onchange = async () => {
  await session.addArchives(filesOf('fileDisc'));
  if (!allFiles && !session.archiveModels().total && session.archives.length) setAllFiles(true);
};
input('fileMeshTex').onchange = () => {
  const f = filesOf('fileMeshTex')[0];
  if (f && pendingMesh >= 0) { session.setTextureOverride(pendingMesh, f); void applyTextures(); }
};

button('btnDiag').onclick = async () => {
  const f = session.lastFailure;
  if (!f) return;
  const text = await buildDiagnostics({ file: f.file, format: f.format, preset: session.preset.id, error: f.error, appVersion });
  try { await navigator.clipboard.writeText(text); setStatus(t('status.diagCopied')); }
  catch { $('info').textContent = text; $('infoPop').hidden = false; setStatus(t('status.diagFailed'), true); }
};

attachDrop(window, $('drop'), async ({ files, folders }) => {
  enterViewer();
  for (const list of folders) {
    const a = await session.addFolderAsync(list as BlobFile[]);
    await session.openFolderArchives(a);
    // одна модель в папке — сразу открыть
    const models = a.entries.filter((e) => session.modelExtensions.some((x) => e.path.endsWith('.' + x)));
    if (models.length === 1 && !files.length) await session.openEntry({ archive: a, entry: models[0]! });
  }
  if (files.length) await session.addFiles(files);
}, (n) => { enterViewer(); showProgress({ text: t('progress.walk', { n }) }); });

// ---------- экспорт ----------
/** Пиксели картинки: браузерные PNG/JPG приходят как ImageBitmap — читаем через холст. */
function pixels(img: DecodedImage): DecodedImage {
  if (img.rgba || !img.bitmap) return img;
  const c = new OffscreenCanvas(img.width, img.height), g = c.getContext('2d')!;
  g.drawImage(img.bitmap, 0, 0);
  return { width: img.width, height: img.height, rgba: new Uint8Array(g.getImageData(0, 0, img.width, img.height).data.buffer) };
}
const exportDialog = createExportDialog({
  registry,
  status: setStatus,
  current: () => {
    const model = session.model;
    if (!model) return null;
    const hidden = new Set<number>();
    model.meshes.forEach((_, i) => { if (!viewer.renderer.isMeshVisible(i)) hidden.add(i); });
    const sourceEngine = session.format?.engine ?? session.preset.engine;
    const ctx: ExportContext = {
      preset: session.preset, sourceEngine, hidden,
      baseName: (session.main?.path?.split('/').slice(-2, -1)[0] && /^level$/i.test(session.main.name) ? session.main.path.split('/').slice(-2, -1)[0]! : (session.main?.name ?? 'model')).replace(/\.[^.]+$/, ''),
      texture: async (i): Promise<ExportTexture | null> => {
        const src = await session.textureSource(i);
        if (src && /\.dds$/i.test(src.name)) return { name: src.name, dds: new Uint8Array(await src.arrayBuffer()) };
        const r = await session.resolveTexture(i);
        return r.image ? { name: src?.name ?? '', image: pixels(r.image) } : null;
      },
    };
    return { model, ctx, engineTitle: `${presetText(session.preset).title} (${engineTitle(registry.engine(sourceEngine), sourceEngine)})` };
  },
});
button('btnExport').onclick = () => exportDialog.open();

// ---------- язык ----------
document.querySelectorAll<HTMLSelectElement>('select.lang').forEach((sel) => {
  sel.onchange = () => { prefSet('lang', sel.value); void setLang(sel.value); };
});
onLangChange(() => {
  applyPreset(session.preset);
  start.refresh();
  flySpeedLabel();
  applyClip();
  const model = session.model;
  if (model) {
    if (session.main) $('info').textContent = [t('info.file', { name: session.main.name }), ...model.info].join('\n');
    layers.set(sceneTree(model));
    if (selection) layers.reveal(selection.kind === 'mesh' ? `m${selection.mesh}` : `i${selection.index}`);
    $('layersInfo').textContent = model.instances?.placements.length ? t('right.objects', { n: model.instances.placements.length }) : '';
    rebuildMotions(session.motions);
    document.querySelectorAll<HTMLButtonElement>('#meshList .mesh button').forEach((b) => { b.title = t('mesh.pick'); });
    void applyTextures();
  }
  // строка статуса: последнее спокойное сообщение — на новом языке
  if (!$('status').classList.contains('err')) setStatus(session.main ? tr('session.loaded', { name: session.main.name }) : t('status.initial'));
  showSelInfo();
  exportDialog.refresh();
});
applyDom();
setStatus(t('status.initial'));
applyClip();

// ---------- запуск ----------
applyPreset(session.preset);
setTool('camera');
viewer.start();
// ресурсы, открытые в быстром просмотре (попап, боковая панель): сразу в просмотр, без стартового окна
async function restoreWorkspace(w: Workspace): Promise<void> {
  button('btnResume').hidden = true;
  enterViewer();
  try { await restoreInto(session, w, (n) => showProgress({ text: t('progress.walk', { n }) })); }
  catch (e) { setStatus(t('mini.restoreFailed', { error: (e as Error).message }), true); }
}
const handoff = new URLSearchParams(location.search).has('handoff') ? await loadWorkspace().catch(() => null) : null;
if (handoff) {
  history.replaceState(null, '', location.pathname);
  if (await needsAccess(handoff).catch(() => true)) {
    // браузер забыл разрешение на файлы — вернуть его можно только по щелчку
    enterViewer();
    const b = button('btnResume');
    b.textContent = t('mini.access', { names: handoff.sources.map(sourceName).slice(0, 3).join(', ') });
    b.hidden = false;
    b.onclick = async () => {
      if (await requestAccess(handoff).catch(() => false)) await restoreWorkspace(handoff);
      else setStatus(t('mini.accessDenied'), true);
    };
  } else await restoreWorkspace(handoff);
} else start.show(prefGet(PREF_KEY));
// первая установка (фон открывает viewer.html?welcome): сначала настройки доступности, затем тур
if (wantsWelcome()) {
  history.replaceState(null, '', location.pathname);
  a11yDialog.open(true);
}
