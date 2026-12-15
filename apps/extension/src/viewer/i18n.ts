// Язык интерфейса: английский (эталон) и русский — здесь, остальные языки — locales/<код>.json, загружаются по требованию.
// Статичный текст страницы размечен атрибутами data-i (текст), data-i-title, data-i-ph (placeholder), data-i-aria;
// динамический — через t(). Библиотека (@gmvjs/core: игры, статусы сессии) знает только ru и en: для остальных языков — en.
import { setLocale } from '@gmvjs/core';

export type Dict = Record<string, string>;

const RU: Dict = {
  'start.back': 'Назад к просмотру ▸', 'start.back.t': 'Вернуться к просмотру без смены игры (Esc)',
  'start.intro': 'Выберите игру или формат. Можно сразу перетащить в окно файлы модели или папку игры — игра определится сама.',
  'start.search': 'Поиск игры или формата', 'start.none': 'Ничего не найдено', 'start.last': 'последняя выбранная',
  'badge.beta': 'бета', 'badge.bridge': 'мост',
  'top.game.t': 'Сменить игру или формат', 'top.tools': 'Инструмент', 'top.camera': 'Камера',
  'tool.camera': 'Камера', 'tool.camera.t': 'Камера: ЛКМ — вращение, ПКМ / Shift — сдвиг, колесо — масштаб (C)',
  'tool.select': 'Выбор', 'tool.select.t': 'Выбор объекта в сцене щелчком (V). Esc — снять выбор',
  'tool.rotate': 'Поворот', 'tool.rotate.t': 'Поворот выбранного объекта сцены: тянуть ЛКМ влево-вправо (R)',
  'tool.move': 'Двигать', 'tool.move.t': 'Перемещение выбранного объекта сцены: тянуть ЛКМ по полу, с Ctrl — вверх-вниз (G)',
  'view.lm': 'Карта освещения', 'view.lm.t': 'Запечённое освещение уровня (карта освещения), если оно есть в файлах уровня',
  'view.fx': 'Отражения и преломление', 'view.fx.t': 'Вода и стекло: отражение сцены, преломление с искажением и туман по глубине. Выключено — полупрозрачный цвет', 'view.lmK': 'Яркость освещения', 'view.lmK.t': 'Яркость запечённого освещения',
  'sel.dragMove': 'тяните ЛКМ по полу, с Ctrl — вверх-вниз',
  'anim.filter': 'Поиск анимации',
  'tool.rotL.t': 'Повернуть на 90° против часовой', 'tool.rotR.t': 'Повернуть на 90° по часовой',
  'cam.orbit': 'Орбита', 'cam.orbit.t': 'Орбита вокруг модели', 'cam.fly': 'Полёт',
  'cam.fly.t': 'Полёт внутри уровня: W/A/S/D — движение, E/Пробел — вверх, Q/C — вниз, Shift — быстрее, Alt — медленнее; ЛКМ — обзор, ПКМ — сдвиг, колесо — скорость',
  'cam.fit.t': 'Показать модель целиком', 'cam.speed': '{v} ед/с',
  'view': 'Вид', 'view.tex': 'Текстуры', 'view.wire': 'Каркас', 'view.skeleton': 'Скелет', 'view.grid': 'Сетка', 'view.alpha': 'Альфа-тест (вырезание)',
  'view.normals': 'Карты нормалей', 'view.normals.t': 'Карты нормалей из материалов модели или рядом с текстурой (_n, _nohq, __n_d, _normal…)',
  'view.pbr': 'PBR (шероховатость, металличность)', 'view.pbr.t': 'Шероховатость, металличность, AO и блик из материалов игры: модель GGX с отражением неба',
  'view.flipY': 'Инвертировать Y нормалей', 'view.flipY.t': 'Зелёный канал: OpenGL (Y вверх) ↔ DirectX (Y вниз). По умолчанию — как принято в игре',
  'view.zup': 'Ось Z вверх (повернуть модель)', 'view.relief': 'Рельеф', 'view.relief.t': 'Как в Normal Map Studio: XY нормали карты умножаются на силу',
  'progress.pick': 'Выбор папки… Для большой папки браузер сначала перечисляет все файлы — это может занять минуту.', 'progress.percent': '{p} %', 'progress.walk': 'Чтение папки: найдено файлов {n}…',
  'view.dist': 'Дальность', 'view.dist.t': 'Не рисовать части уровня дальше этого расстояния от камеры (на больших картах — быстрее)', 'view.drawn': 'в кадре {n} треуг.',
  'view.clip': 'Срез сверху', 'view.clip.t': 'Убрать всё выше заданной высоты — заглянуть внутрь зданий и подземелий', 'view.clipOff': 'выкл.',
  'view.mode': 'Показ', 'view.mode0': 'освещение', 'view.mode1': 'нормали цветом', 'view.mode2': 'карта нормалей (касательные)', 'view.mode3': 'поверхность PBR (R — AO, G — шероховатость, B — металл)',
  'top.info': 'Сведения', 'top.info.t': 'Сведения о модели', 'top.export': 'Экспорт…', 'top.export.t': 'Выгрузить модель или уровень в формат другой игры или редактора',
  'left.folder': 'Папка игры…', 'left.folder.t': 'Папка игры или распакованных ресурсов', 'left.archive': 'Открыть архив…', 'left.model': 'Модель…',
  'left.tex': 'Текстуры…', 'left.tex.t': 'Файлы текстур', 'left.texDir': 'Папка текстур…', 'left.texDir.t': 'Папка текстур',
  'left.resources': 'Ресурсы', 'left.search': 'Поиск по ресурсам (например: door)', 'left.list': 'Модели в открытых архивах и папках',
  'left.hintMore': 'Подробнее ▾', 'left.hintLess': 'Свернуть ▴',
  'left.disc': 'Образ / установщик…', 'left.disc.t': 'Образ диска (ISO, BIN/CUE, образ Xbox) или архив с игрой (ZIP): открывается как папка игры, архивы внутри — тоже',
  'left.mode': 'Что показывать в списке ресурсов', 'left.modeModels': 'Модели', 'left.modeAll': 'Все файлы', 'left.modeAll.t': 'Все файлы открытых образов, архивов и папок — просмотр и извлечение',
  'left.listAll': 'Все файлы в открытых образах, архивах и папках', 'left.allInfo': '{a} арх. · файлов {n} · {size}', 'left.shownN': ' (показано {n})',
  'left.save': 'Сохранить файл', 'left.save.t': 'Сохранить выбранный файл на диск', 'left.extract': 'Извлечь все ({n})', 'left.extract.t': 'Сохранить все файлы из списка (по фильтру) в папку, а если браузер не умеет — одним ZIP',
  'status.notModel': '{name} · {size} — не модель этой игры; «Сохранить файл» извлечёт его', 'status.extracted': 'Извлечено файлов: {n}', 'progress.extract': 'Извлечение: {name}',
  'left.clear': 'Очистить', 'left.clear.t': 'Закрыть все открытые архивы, папки и текстуры — перед выбором другой игры',
  'left.archInfo': '{a} арх. · моделей {n}', 'left.shown400': ' (показано 400)', 'left.diag': 'Скопировать диагностику',
  'status.initial': 'Откройте папку игры, архив или файл модели (или перетащите их в окно).',
  'status.otherGame': 'Ресурсы прошлой игры ещё открыты — нажмите «Очистить», чтобы убрать их',
  'status.webgl': 'Ошибка WebGL: {error}', 'status.diagCopied': 'Диагностика скопирована в буфер обмена', 'status.diagFailed': 'Не удалось скопировать — диагностика выведена в «Сведения»',
  'drop': 'Отпустите файлы или папку',
  'right.scene': 'Сцена', 'right.layers': 'Слои сцены', 'right.meshes': 'Меши и текстуры', 'right.options': 'Вид модели', 'right.anim': 'Анимация', 'right.objects': 'объектов {n}',
  'anim.speed': 'Скорость', 'anim.loop': 'Цикл', 'anim.invert': 'Инвертировать вращение (подбирается автоматически)',
  'anim.loading': 'Чтение анимации {name}…', 'anim.loaded': 'Анимация: {name}', 'anim.error': 'Ошибка анимации: {error}',
  'anim.layer': 'Другие части тела', 'anim.layerAuto': 'авто: {names}', 'anim.layerNone': 'нет (bind-поза)', 'anim.layerNode': 'Слой поверх', 'anim.layerOff': 'нет', 'anim.layerOn': 'Слой: {names}', 'anim.aimX': 'Прицел ↔', 'anim.aimY': '↕', 'anim.aimHint': 'Прицел: ползунки или Alt + перетаскивание по сцене', 'anim.part': 'часть: {part}',
  'anim.bind': '— bind-поза —', 'anim.frames': '{n} кадр.', 'anim.seconds': '{n} с',
  'mesh.pick': 'Выбрать текстуру вручную', 'info.file': 'Файл: {name}',
  'sel.mesh': 'Меш {i}: {name}', 'sel.tris': '{n} тр.', 'sel.rotateOnlyObjects': 'двигать и поворачивать можно только объекты сцены', 'sel.object': 'объект', 'sel.hidden': ' (скрыт)', 'sel.drag': 'тяните ЛКМ влево-вправо',
  'layers.toggle': 'Показать / скрыть', 'layers.more': 'ещё {n} из {left}',
  'exp.title': 'Экспорт', 'exp.close': 'Закрыть', 'exp.targets': 'Куда выгрузить', 'exp.run': 'Экспортировать', 'exp.from': 'из: {src}', 'exp.rec': 'для этой игры',
  'exp.running': 'Экспорт…', 'exp.statusRunning': 'Экспорт: {title}…', 'exp.done': 'Готово: {n} файлов, {mb} МБ — {name}.zip', 'exp.statusDone': 'Экспорт готов: {name}.zip',
  'exp.error': 'Ошибка: {error}', 'exp.statusError': 'Ошибка экспорта: {error}', 'exp.noModel': 'Сначала загрузите модель или уровень', 'exp.none': 'Для этой модели вариантов выгрузки пока нет.',
  // быстрый просмотр: попап и боковая панель
  'mini.preset.t': 'Игра или формат: подсказывает, как читать файл, если расширение одинаковое у разных игр',
  'mini.open': 'Открыть файлы…', 'mini.open.t': 'Открыть модель, карту, текстуры, анимации или архивы',
  'mini.side.t': 'Открыть в боковой панели: туда удобно перетаскивать файлы', 'mini.full.t': 'Открыть в полном просмотрщике (вкладка): слои, анимации, экспорт',
  'mini.drop': 'Перетащите сюда модель, карту или папку игры', 'mini.popup.head': 'Откройте модель, карту или архив игры',
  'mini.drop.hint': 'Можно сразу несколько файлов: модель с текстурами и анимациями. ЛКМ — вращение, колесо — масштаб, ПКМ — сдвиг.',
  'mini.popup.hint': 'Попап закрывается, когда переключаешься в проводник, поэтому здесь файлы открываются кнопкой. Перетаскивать — в боковую панель.',
  'mini.ff.hint': 'В Firefox окно выбора файла закрывает попап — откройте файлы в боковой панели.',
  'mini.filter': 'Поиск модели', 'mini.found': 'моделей: {n}', 'mini.foundMore': 'моделей: {n}, показаны первые {k}',
  'mini.side.na': 'Боковая панель недоступна в этом браузере',
  'mini.auto': 'Авто — по файлу', 'mini.autoNow': 'Авто: {title}',
  'mini.readAs': 'Читать как:', 'mini.readAs.t': 'Файл подходит нескольким играм или форматам — выберите, как его читать',
  'mini.clear.t': 'Закрыть всё и начать заново',
  'mini.resume': 'Продолжить: {names}', 'mini.access': 'Разрешить доступ и продолжить: {names}', 'mini.accessDenied': 'Доступ к файлам не дан — откройте их снова',
  'mini.restoring': 'Открываю снова: {names}…', 'mini.restoreFailed': 'Не удалось открыть снова: {error}',  // специальные возможности и тур по окну
  'a11y.btn': 'Доступность',
  'a11y.btn.t': 'Специальные возможности и тур по окну',
  'a11y.title': 'Специальные возможности',
  'a11y.welcome': 'Добро пожаловать в Game Model Viewer',
  'a11y.intro': 'Настройте окно под себя. Изменить это можно в любой момент кнопкой «Доступность» вверху.',
  'a11y.lang': 'Язык',
  'a11y.scale': 'Размер текста',
  'a11y.contrast': 'Высокая контрастность',
  'a11y.font': 'Удобочитаемый шрифт',
  'a11y.motion': 'Меньше движения (без анимаций интерфейса)',
  'a11y.focus': 'Заметная рамка фокуса клавиатуры',
  'a11y.sens': 'Чувствительность мыши',
  'a11y.invY': 'Инвертировать мышь по вертикали',
  'a11y.keys': 'Клавиатура: Tab — переход к окну просмотра, стрелки — поворот, + и − — масштаб, Home — вся модель, Shift — быстрее.',
  'a11y.tour': 'Показать тур по окну',
  'a11y.start': 'Начать тур',
  'a11y.skip': 'Пропустить',
  'a11y.done': 'Готово',
  'a11y.canvas': 'Окно просмотра 3D. Стрелки — поворот, плюс и минус — масштаб, Home — показать модель целиком',
  'anim.play': 'Воспроизведение / пауза',
  'tour.next': 'Далее →',
  'tour.back': '← Назад',
  'tour.done': 'Готово',
  'tour.close': 'Закончить',
  'tour.step': '{i} из {n}',
  'tour.game': 'Игра или формат',
  'tour.game.t': 'Здесь видно, какая игра выбрана. Щелчок возвращает к списку игр и форматов.',
  'tour.open': 'Открыть файлы',
  'tour.open.t': 'Папка игры, архив или отдельная модель с текстурами. Файлы и папки можно просто перетащить в окно.',
  'tour.list': 'Ресурсы',
  'tour.list.t': 'Модели и уровни из открытых папок и архивов. Поиск сверху; выберите строку, чтобы открыть.',
  'tour.view': 'Окно просмотра',
  'tour.view.t': 'Мышь: левая кнопка — поворот, правая — сдвиг, колесо — масштаб. Клавиатура: Tab сюда, затем стрелки, + и −, Home.',
  'tour.tools': 'Инструменты',
  'tour.tools.t': 'Камера (C), выбор объекта (V), перемещение (G) и поворот (R) объектов сцены.',
  'tour.camera': 'Орбита и полёт',
  'tour.camera.t': 'Орбита — вращение вокруг модели. Полёт — свободная камера для уровней: W, A, S, D и мышь.',
  'tour.menu': 'Вид',
  'tour.menu.t': 'Текстуры, каркас, скелет, сетка, карты нормалей, освещение, срез сверху и дальность прорисовки.',
  'tour.right': 'Сцена, меши и анимации',
  'tour.right.t': 'Слои сцены с видимостью, меши с их текстурами и список анимаций с воспроизведением.',
  'tour.export': 'Сведения и экспорт',
  'tour.export.t': '«{info}» — данные о модели; «{export}» — выгрузка в формат другой игры или редактора.',
  'tour.a11y': 'Доступность',
  'tour.a11y.t': 'Размер текста, контраст, шрифт, мышь — и этот тур ещё раз. Удачного просмотра!',
};

const EN: Dict = {
  'start.back': 'Back to viewer ▸', 'start.back.t': 'Return to the viewer without changing the game (Esc)',
  'start.intro': 'Choose a game or format. You can also drop model files or a game folder onto the window — the game is detected automatically.',
  'start.search': 'Search games and formats', 'start.none': 'Nothing found', 'start.last': 'last used',
  'badge.beta': 'beta', 'badge.bridge': 'bridge',
  'top.game.t': 'Change game or format', 'top.tools': 'Tool', 'top.camera': 'Camera',
  'tool.camera': 'Camera', 'tool.camera.t': 'Camera: LMB — rotate, RMB / Shift — pan, wheel — zoom (C)',
  'tool.select': 'Select', 'tool.select.t': 'Select an object in the scene by clicking (V). Esc — clear selection',
  'tool.rotate': 'Rotate', 'tool.rotate.t': 'Rotate the selected scene object: drag LMB left-right (R)',
  'tool.move': 'Move', 'tool.move.t': 'Move the selected scene object: drag LMB along the floor, with Ctrl — up and down (G)',
  'view.lm': 'Lightmap', 'view.lm.t': 'Baked level lighting (lightmap) when the level files have it',
  'view.fx': 'Reflections and refraction', 'view.fx.t': 'Water and glass: scene reflection, distorted refraction and depth fog. Off — a translucent colour', 'view.lmK': 'Lighting brightness', 'view.lmK.t': 'Brightness of the baked lighting',
  'sel.dragMove': 'drag LMB along the floor, with Ctrl — up and down',
  'anim.filter': 'Search animations',
  'tool.rotL.t': 'Rotate 90° counter-clockwise', 'tool.rotR.t': 'Rotate 90° clockwise',
  'cam.orbit': 'Orbit', 'cam.orbit.t': 'Orbit around the model', 'cam.fly': 'Fly',
  'cam.fly.t': 'Fly inside the level: W/A/S/D — move, E/Space — up, Q/C — down, Shift — faster, Alt — slower; LMB — look, RMB — pan, wheel — speed',
  'cam.fit.t': 'Show the whole model', 'cam.speed': '{v} u/s',
  'view': 'View', 'view.tex': 'Textures', 'view.wire': 'Wireframe', 'view.skeleton': 'Skeleton', 'view.grid': 'Grid', 'view.alpha': 'Alpha test (cut-out)',
  'view.normals': 'Normal maps', 'view.normals.t': 'Normal maps from model materials or next to the texture (_n, _nohq, __n_d, _normal…)',
  'view.pbr': 'PBR (roughness, metalness)', 'view.pbr.t': 'Roughness, metalness, AO and specular from game materials: GGX with sky reflections',
  'view.flipY': 'Flip normal map Y', 'view.flipY.t': 'Green channel: OpenGL (Y up) ↔ DirectX (Y down). Default follows the game',
  'view.zup': 'Z axis up (rotate the model)', 'view.relief': 'Relief', 'view.relief.t': 'As in Normal Map Studio: normal XY is multiplied by the strength',
  'progress.pick': 'Choosing a folder… For a big folder the browser first lists every file — this can take a minute.', 'progress.percent': '{p}%', 'progress.walk': 'Reading the folder: {n} files found…',
  'view.dist': 'Draw distance', 'view.dist.t': 'Do not draw parts of the level farther than this from the camera (faster on big maps)', 'view.drawn': '{n} tris in view',
  'view.clip': 'Cut from above', 'view.clip.t': 'Hide everything above a height — look inside buildings and underground', 'view.clipOff': 'off',
  'view.mode': 'Display', 'view.mode0': 'lighting', 'view.mode1': 'normals as colour', 'view.mode2': 'normal map (tangent space)', 'view.mode3': 'PBR surface (R — AO, G — roughness, B — metal)',
  'top.info': 'Info', 'top.info.t': 'Model information', 'top.export': 'Export…', 'top.export.t': 'Export the model or level to another game or editor',
  'left.folder': 'Game folder…', 'left.folder.t': 'Game folder or unpacked resources', 'left.archive': 'Open archive…', 'left.model': 'Model…',
  'left.tex': 'Textures…', 'left.tex.t': 'Texture files', 'left.texDir': 'Texture folder…', 'left.texDir.t': 'Texture folder',
  'left.resources': 'Resources', 'left.search': 'Search resources (e.g. door)', 'left.list': 'Models in opened archives and folders',
  'left.hintMore': 'More ▾', 'left.hintLess': 'Less ▴',
  'left.disc': 'Disc image / installer…', 'left.disc.t': 'Disc image (ISO, BIN/CUE, Xbox image) or an archive of a game (ZIP): opens like a game folder, archives inside too',
  'left.mode': 'What the resource list shows', 'left.modeModels': 'Models', 'left.modeAll': 'All files', 'left.modeAll.t': 'All files of opened images, archives and folders — browse and extract',
  'left.listAll': 'All files in opened images, archives and folders', 'left.allInfo': '{a} arch. · {n} files · {size}', 'left.shownN': ' ({n} shown)',
  'left.save': 'Save file', 'left.save.t': 'Save the selected file to disk', 'left.extract': 'Extract all ({n})', 'left.extract.t': 'Save all listed (filtered) files to a folder, or as one ZIP if the browser cannot',
  'status.notModel': '{name} · {size} — not a model of this game; "Save file" extracts it', 'status.extracted': 'Files extracted: {n}', 'progress.extract': 'Extracting: {name}',
  'left.clear': 'Clear', 'left.clear.t': 'Close all opened archives, folders and textures — before choosing another game',
  'left.archInfo': '{a} arch. · {n} models', 'left.shown400': ' (400 shown)', 'left.diag': 'Copy diagnostics',
  'status.initial': 'Open a game folder, an archive or a model file (or drop them onto the window).',
  'status.otherGame': 'Resources of the previous game are still open — press "Clear" to remove them',
  'status.webgl': 'WebGL error: {error}', 'status.diagCopied': 'Diagnostics copied to the clipboard', 'status.diagFailed': 'Could not copy — diagnostics are shown in "Info"',
  'drop': 'Drop files or a folder',
  'right.scene': 'Scene', 'right.layers': 'Scene layers', 'right.meshes': 'Meshes and textures', 'right.options': 'Model look', 'right.anim': 'Animation', 'right.objects': '{n} objects',
  'anim.speed': 'Speed', 'anim.loop': 'Loop', 'anim.invert': 'Invert rotation (chosen automatically)',
  'anim.loading': 'Reading animation {name}…', 'anim.loaded': 'Animation: {name}', 'anim.error': 'Animation error: {error}',
  'anim.layer': 'Other body parts', 'anim.layerAuto': 'auto: {names}', 'anim.layerNone': 'none (bind pose)', 'anim.layerNode': 'Layer on top', 'anim.layerOff': 'none', 'anim.layerOn': 'Layer: {names}', 'anim.aimX': 'Aim ↔', 'anim.aimY': '↕', 'anim.aimHint': 'Aim: sliders or Alt + drag in the scene', 'anim.part': 'part: {part}',
  'anim.bind': '— bind pose —', 'anim.frames': '{n} frames', 'anim.seconds': '{n} s',
  'mesh.pick': 'Choose a texture manually', 'info.file': 'File: {name}',
  'sel.mesh': 'Mesh {i}: {name}', 'sel.tris': '{n} tris', 'sel.rotateOnlyObjects': 'only scene objects can be moved and rotated', 'sel.object': 'object', 'sel.hidden': ' (hidden)', 'sel.drag': 'drag LMB left-right',
  'layers.toggle': 'Show / hide', 'layers.more': '{n} more of {left}',
  'exp.title': 'Export', 'exp.close': 'Close', 'exp.targets': 'Export target', 'exp.run': 'Export', 'exp.from': 'from: {src}', 'exp.rec': 'for this game',
  'exp.running': 'Exporting…', 'exp.statusRunning': 'Export: {title}…', 'exp.done': 'Done: {n} files, {mb} MB — {name}.zip', 'exp.statusDone': 'Export ready: {name}.zip',
  'exp.error': 'Error: {error}', 'exp.statusError': 'Export error: {error}', 'exp.noModel': 'Load a model or level first', 'exp.none': 'No export targets for this model yet.',
  'mini.preset.t': 'Game or format: tells how to read a file when different games share an extension',
  'mini.open': 'Open files…', 'mini.open.t': 'Open a model, a map, textures, animations or archives',
  'mini.side.t': 'Open in the side panel: easy to drop files there', 'mini.full.t': 'Open in the full viewer (tab): layers, animations, export',
  'mini.drop': 'Drop a model, a map or a game folder here', 'mini.popup.head': 'Open a model, a map or a game archive',
  'mini.drop.hint': 'Several files at once work too: a model with its textures and animations. Left drag — rotate, wheel — zoom, right drag — pan.',
  'mini.popup.hint': 'The popup closes when you switch to the file manager, so here files are opened with the button. To drag and drop, use the side panel.',
  'mini.ff.hint': 'In Firefox the file dialog closes the popup — open files in the side panel.',
  'mini.filter': 'Find a model', 'mini.found': 'models: {n}', 'mini.foundMore': 'models: {n}, first {k} shown',
  'mini.side.na': 'The side panel is not available in this browser',
  'mini.auto': 'Auto — by file', 'mini.autoNow': 'Auto: {title}',
  'mini.readAs': 'Read as:', 'mini.readAs.t': 'The file fits several games or formats — choose how to read it',
  'mini.clear.t': 'Close everything and start over',
  'mini.resume': 'Continue: {names}', 'mini.access': 'Allow access and continue: {names}', 'mini.accessDenied': 'No access to the files — open them again',
  'mini.restoring': 'Reopening: {names}…', 'mini.restoreFailed': 'Could not reopen: {error}',  // специальные возможности и тур по окну
  'a11y.btn': 'Accessibility',
  'a11y.btn.t': 'Accessibility settings and a tour of the window',
  'a11y.title': 'Accessibility',
  'a11y.welcome': 'Welcome to Game Model Viewer',
  'a11y.intro': 'Adjust the window to suit you. You can change this at any time with the Accessibility button at the top.',
  'a11y.lang': 'Language',
  'a11y.scale': 'Text size',
  'a11y.contrast': 'High contrast',
  'a11y.font': 'Readable font',
  'a11y.motion': 'Reduce motion (no interface animations)',
  'a11y.focus': 'Prominent keyboard focus outline',
  'a11y.sens': 'Mouse sensitivity',
  'a11y.invY': 'Invert mouse vertically',
  'a11y.keys': 'Keyboard: Tab — move to the 3D view, arrows — rotate, + and − — zoom, Home — whole model, Shift — faster.',
  'a11y.tour': 'Show a tour of the window',
  'a11y.start': 'Start the tour',
  'a11y.skip': 'Skip',
  'a11y.done': 'Done',
  'a11y.canvas': '3D view. Arrows — rotate, plus and minus — zoom, Home — show the whole model',
  'anim.play': 'Play / pause',
  'tour.next': 'Next →',
  'tour.back': '← Back',
  'tour.done': 'Done',
  'tour.close': 'End tour',
  'tour.step': '{i} of {n}',
  'tour.game': 'Game or format',
  'tour.game.t': 'Shows the selected game. Click it to return to the list of games and formats.',
  'tour.open': 'Open files',
  'tour.open.t': 'A game folder, an archive or a single model with its textures. You can also drag files and folders onto the window.',
  'tour.list': 'Resources',
  'tour.list.t': 'Models and levels from the open folders and archives. Search above; select a row to open it.',
  'tour.view': '3D view',
  'tour.view.t': 'Mouse: left button — rotate, right — pan, wheel — zoom. Keyboard: Tab here, then arrows, + and −, Home.',
  'tour.tools': 'Tools',
  'tour.tools.t': 'Camera (C), select an object (V), move (G) and rotate (R) scene objects.',
  'tour.camera': 'Orbit and fly',
  'tour.camera.t': 'Orbit rotates around the model. Fly is a free camera for levels: W, A, S, D and the mouse.',
  'tour.menu': 'View',
  'tour.menu.t': 'Textures, wireframe, skeleton, grid, normal maps, lighting, cut from above and draw distance.',
  'tour.right': 'Scene, meshes and animations',
  'tour.right.t': 'Scene layers with visibility, meshes with their textures and the animation list with playback.',
  'tour.export': 'Info and export',
  'tour.export.t': '“{info}” shows model details; “{export}” saves it in the format of another game or editor.',
  'tour.a11y': 'Accessibility',
  'tour.a11y.t': 'Text size, contrast, font, mouse — and this tour again. Enjoy viewing!',
};

/** Языки интерфейса: код (как в _locales, en_* — один английский) и самоназвание. */
export const LANGS: ReadonlyArray<readonly [code: string, name: string]> = [
  ['en', 'English'], ['ar', 'العربية'], ['am', 'አማርኛ'], ['bg', 'Български'], ['bn', 'বাংলা'], ['ca', 'Català'], ['cs', 'Čeština'],
  ['da', 'Dansk'], ['de', 'Deutsch'], ['el', 'Ελληνικά'], ['es', 'Español'], ['es_419', 'Español (Latinoamérica)'], ['et', 'Eesti'],
  ['fa', 'فارسی'], ['fi', 'Suomi'], ['fil', 'Filipino'], ['fr', 'Français'], ['gu', 'ગુજરાતી'], ['he', 'עברית'], ['hi', 'हिन्दी'],
  ['hr', 'Hrvatski'], ['hu', 'Magyar'], ['id', 'Bahasa Indonesia'], ['it', 'Italiano'], ['ja', '日本語'], ['kn', 'ಕನ್ನಡ'], ['ko', '한국어'],
  ['lt', 'Lietuvių'], ['lv', 'Latviešu'], ['ml', 'മലയാളം'], ['mr', 'मराठी'], ['ms', 'Bahasa Melayu'], ['nl', 'Nederlands'], ['no', 'Norsk'],
  ['pl', 'Polski'], ['pt_BR', 'Português (Brasil)'], ['pt_PT', 'Português (Portugal)'], ['ro', 'Română'], ['ru', 'Русский'], ['sk', 'Slovenčina'],
  ['sl', 'Slovenščina'], ['sr', 'Српски'], ['sv', 'Svenska'], ['sw', 'Kiswahili'], ['ta', 'தமிழ்'], ['te', 'తెలుగు'], ['th', 'ไทย'],
  ['tr', 'Türkçe'], ['uk', 'Українська'], ['vi', 'Tiếng Việt'], ['zh_CN', '简体中文'], ['zh_TW', '繁體中文'],
];
const CODES = new Set(LANGS.map(([c]) => c));
/** Языки, написанные справа налево. */
const RTL = new Set(['ar', 'fa', 'he']);

export const DICTS: Record<string, Dict> = { ru: RU, en: EN };
const loaders = import.meta.glob<Dict>('./locales/*.json', { import: 'default' });
let lang = 'en';
const listeners: Array<() => void> = [];

export const getLang = (): string => lang;

export function t(key: string, params: Record<string, string | number> = {}): string {
  const s = DICTS[lang]?.[key] ?? EN[key] ?? key;
  return s.replace(/\{(\w+)\}/g, (_, k: string) => (params[k] !== undefined ? String(params[k]) : `{${k}}`));
}

/** Заполнить переключатели языка (select.lang) списком LANGS. */
function fillLangSelects(): void {
  document.querySelectorAll<HTMLSelectElement>('select.lang').forEach((s) => {
    if (s.options.length !== LANGS.length) {
      s.textContent = '';
      for (const [code, name] of LANGS) { const o = document.createElement('option'); o.value = code; o.textContent = name; s.append(o); }
    }
    s.value = lang;
  });
}

/** Перевести размеченный статичный текст внутри root. */
export function applyDom(root: ParentNode = document): void {
  root.querySelectorAll<HTMLElement>('[data-i]').forEach((el) => { el.textContent = t(el.dataset.i!); });
  root.querySelectorAll<HTMLElement>('[data-i-title]').forEach((el) => { el.title = t(el.dataset.iTitle!); });
  root.querySelectorAll<HTMLInputElement>('[data-i-ph]').forEach((el) => { el.placeholder = t(el.dataset.iPh!); });
  root.querySelectorAll<HTMLElement>('[data-i-aria]').forEach((el) => { el.setAttribute('aria-label', t(el.dataset.iAria!)); });
  document.documentElement.lang = lang.replace('_', '-');
  document.documentElement.dir = RTL.has(lang) ? 'rtl' : 'ltr';
  fillLangSelects();
}

async function loadDict(l: string): Promise<void> {
  if (DICTS[l]) return;
  const load = loaders[`./locales/${l}.json`];
  if (load) DICTS[l] = await load();
}

/** Сменить язык: словарь (подгружается), библиотека, разметка страницы, подписчики (перерисовка динамических частей). */
export async function setLang(l: string): Promise<void> {
  const next = CODES.has(l) ? l : 'en';
  await loadDict(next).catch(() => undefined);
  lang = DICTS[next] ? next : 'en';
  setLocale(lang === 'ru' ? 'ru' : 'en');
  applyDom();
  for (const fn of listeners) fn();
}
export const onLangChange = (fn: () => void): void => { listeners.push(fn); };

/**
 * Язык браузера (BCP 47: «pt-BR», «zh-Hant-TW», «es-419») -> код из LANGS; нет такого — en.
 * Старые коды iw/in/tl -> he/id/fil, норвежские nb/nn -> no.
 */
export function matchBrowserLang(raw: string): string {
  const parts = raw.replace(/_/g, '-').split('-').filter(Boolean);
  let base = (parts[0] ?? 'en').toLowerCase();
  base = ({ iw: 'he', in: 'id', tl: 'fil', nb: 'no', nn: 'no' } as Record<string, string>)[base] ?? base;
  const rest = parts.slice(1).map((p) => p.toLowerCase());
  const region = rest.find((p) => /^([a-z]{2}|\d{3})$/.test(p))?.toUpperCase();
  if (region && CODES.has(`${base}_${region}`)) return `${base}_${region}`;
  if (base === 'zh') return rest.includes('hant') || ['TW', 'HK', 'MO'].includes(region ?? '') ? 'zh_TW' : 'zh_CN';
  if (base === 'pt') return region === 'PT' ? 'pt_PT' : 'pt_BR';
  if (base === 'es') return region && region !== 'ES' ? 'es_419' : 'es';
  return CODES.has(base) ? base : 'en';
}

/** Язык по умолчанию: сохранённый выбор, иначе язык браузера. */
export function detectLang(saved: string | null): string {
  if (saved && CODES.has(saved)) return saved;
  return matchBrowserLang(globalThis.navigator?.languages?.[0] ?? globalThis.navigator?.language ?? 'en');
}

/** Выбрать язык при запуске страницы (до построения интерфейса). */
export const initLang = (saved: string | null): Promise<void> => setLang(detectLang(saved));
