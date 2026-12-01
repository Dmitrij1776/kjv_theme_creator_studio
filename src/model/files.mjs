import { COLOR_TOKENS, FORMAT, IMAGE_TYPES, LIMITS, READING_LIMITS, VERSION, decodeTheme, encodeTheme, inspectImage, record, validateMetadata } from './archive.mjs';
import { bases, colorFields, fontFamilies, fontLabels, readingFields, getColorDefaults } from './fields.mjs';
import { supportsAlpha } from './color.mjs';

const JSON_LIMIT = 128 * 1024;
const quote = value => JSON.stringify(value);

function commentedObject(entries, depth) {
  const pad = '  '.repeat(depth);
  return '{\n' + entries.map(([key, description, value]) => `${pad}  // ${description}\n${pad}  ${quote(key)}: ${value}`).join(',\n') + '\n' + pad + '}';
}

export function writeThemeJson(theme) {
  const metadata = normalizedTheme(theme);
  const defaults = getColorDefaults(metadata);
  const availableFonts = Object.keys(fontFamilies).join(', ');
  const fields = [
    ['format', 'Идентификатор формата. Сохраните это значение.', quote(FORMAT)],
    ['version', 'Версия формата. Сохраните число 1.', quote(VERSION)],
    ['name', 'Название темы от 1 до 120 символов.', quote(metadata.name)],
    ['author', 'Имя автора до 120 символов. null — без имени.', quote(metadata.author ?? null)],
    ['baseTheme', `Базовая тема. ${Object.entries(bases).map(([id, label]) => `${id} — ${label}`).join('; ')}.`, quote(metadata.baseTheme)],
    ['colors', 'Цвета в HEX. null наследует цвет из базы. Изменяйте нужные поля.', commentedObject(
      Object.entries(colorFields).map(([key, field]) => [
        key, `${field.description}. Базовое значение ${defaults[key]}. ${supportsAlpha(key) ? '#RRGGBB или #RRGGBBAA.' : '#RRGGBB.'}`,
        quote(metadata.colors[key] ?? null),
      ]), 1)],
    ['fonts', 'Локальные шрифты. null сохраняет шрифт базы.', commentedObject(
      Object.entries(fontLabels).map(([key, label]) => [key, `${label}. Допустимые значения: ${availableFonts}.`, quote(metadata.fonts?.[key] ?? null)]), 1)],
    ['reading', 'Параметры чтения. null наследует настройку читалки.', commentedObject(
      Object.entries(readingFields).map(([key, field]) => [
        key, `${field.label}. Диапазон ${READING_LIMITS[key].join('–')}${field.unit ? ' ' + field.unit : ''}. Типичное значение ${field.value}.`, quote(metadata.reading[key] ?? null),
      ]), 1)],
  ];
  return '// Тема для читалки «Слово» (JSON с комментариями).\n// Изображения переносятся отдельно в архиве .kjvtheme.\n' + commentedObject(fields, 0) + '\n';
}

export function stripLineComments(source) {
  let result = '';
  let inString = false;
  for (let i = source.charCodeAt(0) === 0xfeff ? 1 : 0; i < source.length; i++) {
    const char = source[i];
    if (inString && char === '\\') {
      result += char + (source[++i] ?? '');
      continue;
    }
    if (char === '"') inString = !inString;
    if (!inString && char === '/' && source[i + 1] === '/') {
      while (i + 1 < source.length && !/[\r\n]/.test(source[i + 1])) i++;
      continue;
    }
    result += char;
  }
  return result;
}

function optionalValues(value, keys, label) {
  if (value === undefined) return {};
  return Object.fromEntries(Object.entries(record(value, keys, label)).filter(([, entry]) => entry !== null));
}

export function readThemeJson(text) {
  let raw;
  try { raw = JSON.parse(stripLineComments(text)); }
  catch { throw new Error('В файле есть ошибка синтаксиса JSON.'); }
  record(raw, ['format','version','name','author','baseTheme','colors','fonts','reading'], 'JSON');
  if (raw.format !== FORMAT || raw.version !== VERSION) throw new Error('Эта версия формата темы не поддерживается.');
  return validateMetadata({
    name: raw.name, ...(raw.author == null ? {} : { author: raw.author }), baseTheme: raw.baseTheme,
    colors: optionalValues(raw.colors, COLOR_TOKENS, 'colors'),
    fonts: optionalValues(raw.fonts, Object.keys(fontLabels), 'fonts'),
    reading: optionalValues(raw.reading, Object.keys(READING_LIMITS), 'reading'),
  });
}

function normalizedTheme(theme) {
  const name = theme.name.trim();
  if (!name) throw new Error('Введите название темы.');
  const author = theme.author?.trim();
  return validateMetadata({
    name, ...(author ? { author } : {}), baseTheme: theme.baseTheme,
    colors: theme.colors, fonts: theme.fonts, reading: theme.reading,
  });
}

export async function readJsonFile(file) {
  if (!/\.json$/i.test(file.name)) throw new Error('Выберите файл .json.');
  if (file.size > JSON_LIMIT) throw new Error('Файл .json должен быть не больше 128 КиБ.');
  return readThemeJson(await file.text());
}

async function decodeRaster(blob) {
  try {
    let width, height;
    if (typeof createImageBitmap === 'function') {
      const bitmap = await createImageBitmap(blob);
      ({ width, height } = bitmap);
      bitmap.close();
    } else {
      const image = new Image();
      const url = URL.createObjectURL(blob);
      try {
        image.src = url;
        await image.decode();
        ({ naturalWidth: width, naturalHeight: height } = image);
      } finally { URL.revokeObjectURL(url); }
    }
    if (!width || !height || width > LIMITS.dimension || height > LIMITS.dimension || width * height > LIMITS.pixels) {
      throw new Error('Размер изображения выходит за пределы формата.');
    }
  } catch { throw new Error('Не удалось прочитать изображение. Проверьте формат и размеры файла.'); }
}

export async function readImageFile(file) {
  if (!file.size || file.size > LIMITS.image) throw new Error('Выберите изображение размером до 8 МиБ.');
  const extension = file.name.split('.').at(-1).toLowerCase();
  const type = Object.hasOwn(IMAGE_TYPES, file.type) ? file.type :
    Object.keys(IMAGE_TYPES).find(mime => IMAGE_TYPES[mime] === (extension === 'jpeg' ? 'jpg' : extension));
  if (!type) throw new Error('Поддерживаются изображения PNG, JPG и WebP.');
  const bytes = new Uint8Array(await file.arrayBuffer());
  inspectImage(bytes, type);
  const blob = new Blob([bytes], { type });
  await decodeRaster(blob);
  return blob;
}

export async function readArchiveFile(file) {
  if (!/\.kjvtheme$/i.test(file.name)) throw new Error('Выберите файл .kjvtheme.');
  const { manifest, images } = await decodeTheme(file);
  await Promise.all(Object.values(images).map(decodeRaster));
  const { name, author, baseTheme, colors, fonts = {}, reading } = manifest;
  return { theme: { name, ...(author ? { author } : {}), baseTheme, colors, fonts, reading }, images };
}

export function makeThemeArchive(theme, images) {
  return encodeTheme(normalizedTheme(theme), images);
}

export function downloadFile(blob, name, extension) {
  const safeName = name.trim().replace(/[<>:"/\\|?*\p{Cc}]/gu, '-').replace(/[. ]+$/g, '') || 'theme';
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = safeName + extension;
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
