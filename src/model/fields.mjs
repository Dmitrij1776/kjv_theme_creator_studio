import { baseColors } from './defaults.mjs';

export const bases = {
  light: 'Светлая', sepia: 'Сепия', dark: 'Темная', rose: 'Розовая',
};

const groups = [
  ['base', 'Основные цвета', 'reader', {
    paper: 'Фон страницы', ink: 'Основной текст', accent: 'Акцент', 'on-accent': 'Текст на акценте',
    muted: 'Вторичный текст', faint: 'Приглушенный текст', 'accent-soft': 'Мягкий акцент',
    surface: 'Панели и карточки', 'surface-2': 'Вторичная поверхность', line: 'Разделители',
    'line-strong': 'Контуры', shadow: 'Тени',
  }],
  ['details', 'Читалка и поиск', 'reader', {
    'red-letter': ['Слова Христа', 'words'],
    'ai-ink': ['Текст ИИ-поиска', 'search'], 'ai-tint': ['Фон ИИ-поиска', 'search'],
    'not-found-art': ['Иллюстрация на странице 404', 'not-found'],
  }],
  ['glass', 'Aquamorphic', 'glass', {
    'aqua-fill': 'Заливка панели', 'aqua-bar': 'Верхняя панель', 'aqua-control': 'Фон кнопок',
    'aqua-hover': 'Наведение на кнопку', 'aqua-light': 'Отблеск', 'aqua-rim': 'Верхняя кромка',
    'aqua-lower-rim': 'Нижняя кромка', 'aqua-shadow': 'Тень под стеклом', 'aqua-scrim': 'Подложка затемнения',
    'aqua-muted': 'Вторичный текст на стекле', 'aqua-faint': 'Приглушенный текст на стекле',
  }],
  ['books', 'Группы книг', 'books', {
    'book-group-law': 'Пятикнижие', 'book-group-history': 'Исторические книги', 'book-group-poetry': 'Поэтические книги',
    'book-group-major': 'Большие пророки', 'book-group-minor': 'Малые пророки', 'book-group-gospels': 'Евангелия',
    'book-group-acts': 'Деяния', 'book-group-paul': 'Послания Павла', 'book-group-general': 'Соборные послания',
    'book-group-revelation': 'Откровение',
  }],
  ['history', 'История церкви', 'history', {
    'history-baptist': 'Баптисты', 'history-bible': 'Библейское христианство',
    'history-catholic': 'Католицизм', 'history-other': 'Другие движения',
  }],
  ['map', 'Древо деноминаций', 'map', {
    'dmap-old': 'Ветхозаветная вера', 'dmap-true': 'Новозаветные церкви', 'dmap-anabaptist': 'Анабаптисты',
    'dmap-baptist': 'Баптисты и ЕХБ', 'dmap-catholic': 'Католицизм', 'dmap-orthodox': 'Православие',
    'dmap-eastern': 'Древневосточные церкви', 'dmap-spiritual': 'Духовные христиане',
    'dmap-protestant': 'Протестанты Реформации', 'dmap-revival': 'Методисты и движение святости',
    'dmap-pentecostal': 'Пятидесятники и харизматы', 'dmap-free': 'Братья, реставрационисты, адвентисты',
    'dmap-messianic': 'Мессианские общины', 'dmap-independent': 'Независимые церкви Африки и Азии',
    'dmap-early': 'Ранние группы', 'dmap-pagan': 'Язычество', 'dmap-judaism': 'Иудаизм',
    'dmap-gnostic': 'Гностики и ислам', 'dmap-heresy': 'Ереси и культы',
  }],
  ['ministry', 'Служителям', 'ministry', {
    'soul-heart': 'Сердца и ошибки в тренажере', 'soul-correct': 'Правильные ответы в тренажере',
  }],
];

export const colorGroups = groups.map(([id, label, scene, entries]) => ({
  id, label, scene, tokens: Object.keys(entries),
}));
export const colorFields = Object.fromEntries(groups.flatMap(([group, groupLabel, scene, entries]) =>
  Object.entries(entries).map(([id, descriptor]) => {
    const [label, target = scene] = Array.isArray(descriptor) ? descriptor : [descriptor];
    return [id, { label, scene: target, group, description: group === 'base' || group === 'details' ? label : `${groupLabel} — ${label}` }];
  }),
));

export const sceneLabels = {
  reader: 'Читалка', words: 'Слова Христа', search: 'Поиск', 'not-found': 'Страница 404',
  glass: 'Aquamorphic', books: 'Книги Библии', history: 'История церкви',
  map: 'Древо деноминаций', ministry: 'Тренажер',
};

export const fontLabels = { interface: 'Шрифт интерфейса', reading: 'Шрифт чтения' };
export const fontOptions = {
  'system-ui': 'Системный', serif: 'С засечками', 'sans-serif': 'Без засечек', monospace: 'Моноширинный',
  georgia: 'Georgia', 'times-new-roman': 'Times New Roman', arial: 'Arial', verdana: 'Verdana',
  tahoma: 'Tahoma', 'trebuchet-ms': 'Trebuchet MS', 'courier-new': 'Courier New',
};
export const fontFamilies = {
  'system-ui': 'system-ui, sans-serif', serif: 'serif', 'sans-serif': 'sans-serif', monospace: 'monospace',
  georgia: 'Georgia, serif', 'times-new-roman': '"Times New Roman", serif',
  arial: 'Arial, sans-serif', verdana: 'Verdana, sans-serif', tahoma: 'Tahoma, sans-serif',
  'trebuchet-ms': '"Trebuchet MS", sans-serif', 'courier-new': '"Courier New", monospace',
};

export const readingFields = {
  fontSize: { label: 'Размер текста', value: 21, step: 0.1, unit: 'пкс', anchor: 'verse-text' },
  lineHeight: { label: 'Интервал между строками', value: 1.75, step: 0.01, unit: '', anchor: 'verse-text' },
  readingWidth: { label: 'Ширина колонки', value: 740, step: 1, unit: 'пкс', anchor: 'reading-width' },
};

export const imageFields = {
  background: { label: 'Фон страницы', description: 'За текстом и панелями читалки.' },
  header: { label: 'Верхняя панель', description: 'В шапке окна предпросмотра.' },
  sidebar: { label: 'Навигация', description: 'В меню книг и глав.' },
};

export const defaultTheme = { name: 'Новая тема', baseTheme: 'light', colors: {}, fonts: {}, reading: {} };

export function getBaseColors(baseTheme) {
  return { ...baseColors.light, ...baseColors[baseTheme] };
}

function channels(hex) {
  return hex.slice(1).match(/[0-9a-f]{2}/gi).slice(0, 3).map(channel => Number.parseInt(channel, 16));
}

export function hexByte(number) {
  return Math.round(number).toString(16).padStart(2, '0');
}

function mixColors(first, second, ratio) {
  const other = channels(second);
  return '#' + channels(first).map((value, i) => hexByte(value * ratio + other[i] * (1 - ratio))).join('');
}

export function getColorDefaults(theme) {
  const base = getBaseColors(theme.baseTheme);
  const palette = { ...base, ...theme.colors };
  const dark = theme.baseTheme === 'dark';
  return {
    ...base,
    'aqua-fill': palette.surface + hexByte((dark ? 0.86 : 0.82) * 255),
    'aqua-bar': palette.paper + hexByte((dark ? 0.78 : 0.74) * 255),
    'aqua-control': dark ? '#ffffff0e' : palette.surface + '8f',
    'aqua-hover': dark ? '#ffffff1c' : palette.surface + 'db',
    'aqua-light': dark ? '#ffffff0e' : '#ffffff52',
    'aqua-rim': dark ? '#ffffff33' : '#ffffffc7',
    'aqua-lower-rim': dark ? '#ffffff09' : '#ffffff2e',
    'aqua-shadow': dark ? '#00000052' : '#272d3429',
    'aqua-scrim': dark ? '#0000004d' : '#1a1e2233',
    'aqua-muted': theme.colors.muted ?? mixColors(palette.ink, palette.surface, 0.78),
    'aqua-faint': theme.colors.faint ?? mixColors(palette.ink, palette.surface, 0.72),
  };
}
