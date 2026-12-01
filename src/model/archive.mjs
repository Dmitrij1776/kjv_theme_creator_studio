import { zipSync } from 'fflate';
import { imageSize } from 'image-size';
import { bases, colorFields, fontFamilies, imageFields } from './fields.mjs';
import { supportsAlpha } from './color.mjs';

export const FORMAT = 'kingjames-theme';
export const VERSION = 1;
export const MIME = 'application/vnd.kingjames.theme';
export const LIMITS = { archive: 20 * 1024 * 1024, image: 8 * 1024 * 1024, manifest: 32 * 1024, dimension: 4096, pixels: 16_777_216 };
export const COLOR_TOKENS = Object.keys(colorFields);
export const IMAGE_TYPES = { 'image/png': 'png', 'image/jpeg': 'jpg', 'image/webp': 'webp' };
export const READING_LIMITS = { fontSize: [16, 30], lineHeight: [1.4, 2.1], readingWidth: [580, 900] };

const slots = Object.keys(imageFields);
const ranks = Object.keys(fontFamilies);
const metadataFields = ['name', 'author', 'baseTheme', 'colors', 'fonts', 'reading'];
const utf8 = new TextDecoder('utf-8', { fatal: true });

function requireValid(condition, message) {
  if (!condition) throw new Error(message);
}

export function record(value, keys, label) {
  requireValid(value !== null && typeof value === 'object' && !Array.isArray(value), `Поле «${label}» должно быть объектом.`);
  const unexpected = Object.keys(value).find(key => !keys.includes(key));
  requireValid(unexpected === undefined, `Неизвестный параметр в «${label}»: ${unexpected}.`);
  return value;
}

export function validateMetadata(value) {
  record(value, metadataFields, 'тема');
  for (const key of ['name', 'author']) {
    if (key === 'author' && value[key] === undefined) continue;
    const text = value[key];
    requireValid(typeof text === 'string' && text.trim() && text.length <= 120 && !/\p{Cc}/u.test(text), `Проверьте поле «${key}».`);
  }
  requireValid(Object.hasOwn(bases, value.baseTheme), 'Указана неизвестная базовая тема.');
  const colors = Object.fromEntries(Object.entries(record(value.colors ?? {}, COLOR_TOKENS, 'colors')).map(([token, hex]) => {
    const pattern = supportsAlpha(token) ? /^#[\da-f]{6}(?:[\da-f]{2})?$/i : /^#[\da-f]{6}$/i;
    requireValid(typeof hex === 'string' && pattern.test(hex), `Неверный HEX-цвет: ${token}.`);
    return [token, hex.toLowerCase()];
  }));
  const fonts = record(value.fonts ?? {}, ['interface', 'reading'], 'fonts');
  for (const [role, family] of Object.entries(fonts)) requireValid(ranks.includes(family), `Неизвестный шрифт: ${role}.`);
  const reading = record(value.reading ?? {}, Object.keys(READING_LIMITS), 'reading');
  for (const [key, number] of Object.entries(reading)) {
    const [min, max] = READING_LIMITS[key];
    requireValid(Number.isFinite(number) && number >= min && number <= max, `${key} должно быть от ${min} до ${max}.`);
  }
  return { name: value.name, ...(value.author === undefined ? {} : { author: value.author }), baseTheme: value.baseTheme, colors, fonts, reading };
}

export function inspectImage(bytes, mime) {
  const type = IMAGE_TYPES[mime];
  requireValid(type && bytes.length > 0 && bytes.length <= LIMITS.image, 'Проверьте формат и размер изображения.');
  let info;
  try { info = imageSize(bytes); }
  catch { throw new Error('Файл не похож на допустимое изображение.'); }
  const { width, height } = info;
  requireValid(info.type === type && width > 0 && height > 0 && width <= LIMITS.dimension &&
    height <= LIMITS.dimension && width * height <= LIMITS.pixels, 'Проверьте формат и размеры изображения.');
}

const crcTable = Array.from({ length: 256 }, (_, value) => {
  for (let bit = 0; bit < 8; bit++) value = (value >>> 1) ^ ((value & 1) ? 0xedb88320 : 0);
  return value;
});

function checksum(bytes) {
  let state = -1;
  for (const byte of bytes) state = (state >>> 8) ^ crcTable[(state ^ byte) & 255];
  return (~state) >>> 0;
}

function unpack(bytes) {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const u16 = at => view.getUint16(at, true);
  const u32 = at => view.getUint32(at, true);
  const end = bytes.length - 22;
  const valid = condition => requireValid(condition, 'Архив повреждён или использует неподдерживаемый формат ZIP.');
  valid(end >= 0);
  valid(u32(end) === 0x06054b50 && u32(end + 4) === 0 && u16(end + 20) === 0);
  const total = u16(end + 10);
  const directory = u32(end + 16);
  valid(total >= 1 && total <= slots.length + 1 && total === u16(end + 8) && directory + u32(end + 12) === end);

  const entries = new Map();
  const ranges = [];
  let nextRecord = directory;
  for (let index = 0; index < total; index++) {
    const at = nextRecord;
    valid(at + 46 <= end && u32(at) === 0x02014b50);
    const flags = u16(at + 8);
    const size = u32(at + 24);
    const nameSize = u16(at + 28);
    const hash = u32(at + 16);
    const local = u32(at + 42);
    nextRecord = at + 46 + nameSize;
    valid(nextRecord <= end && nameSize > 0 && nameSize < 48);
    valid((flags === 0 || flags === 0x800) && u16(at + 10) === 0 && u32(at + 20) === size &&
      u16(at + 30) === 0 && u16(at + 32) === 0 && u16(at + 34) === 0);
    const name = utf8.decode(bytes.subarray(at + 46, nextRecord));
    valid(!entries.has(name) && /^(manifest\.json|assets\/(background|header|sidebar)\.(png|jpg|webp))$/.test(name));
    valid(size > 0 && size <= (name === 'manifest.json' ? LIMITS.manifest : LIMITS.image));
    const start = local + 30 + nameSize;
    valid(start + size <= directory && u32(local) === 0x04034b50);
    valid(u16(local + 6) === flags && u16(local + 8) === 0 && u32(local + 14) === hash &&
      u32(local + 18) === size && u32(local + 22) === size && u16(local + 26) === nameSize && u16(local + 28) === 0);
    valid(utf8.decode(bytes.subarray(local + 30, start)) === name);
    const payload = bytes.subarray(start, start + size);
    valid(checksum(payload) === hash);
    entries.set(name, payload);
    ranges.push([local, start + size]);
  }
  valid(nextRecord === end);
  let position = 0;
  for (const [start, finish] of ranges.sort((a, b) => a[0] - b[0])) {
    valid(start === position);
    position = finish;
  }
  valid(position === directory);
  return entries;
}

async function digest(bytes) {
  const hash = new Uint8Array(await crypto.subtle.digest('SHA-256', bytes));
  return Array.from(hash, byte => byte.toString(16).padStart(2, '0')).join('');
}

export async function encodeTheme(metadata, assets) {
  const metadataValues = validateMetadata(metadata);
  const descriptors = {};
  const files = {};
  for (const [slot, blob] of Object.entries(record(assets, slots, 'images'))) {
    requireValid(blob instanceof Blob && blob.size <= LIMITS.image, 'Проверьте размер изображения.');
    const bytes = new Uint8Array(await blob.arrayBuffer());
    inspectImage(bytes, blob.type);
    const path = `assets/${slot}.${IMAGE_TYPES[blob.type]}`;
    descriptors[slot] = { path, mime: blob.type, bytes: bytes.length, sha256: await digest(bytes) };
    files[path] = bytes;
  }
  files['manifest.json'] = new TextEncoder().encode(JSON.stringify({
    format: FORMAT, version: VERSION, ...metadataValues, images: descriptors,
  }));
  const bytes = zipSync(files, { level: 0 });
  requireValid(bytes.length <= LIMITS.archive, 'Архив больше 20 МиБ. Уменьшите изображения.');
  return new Blob([bytes], { type: MIME });
}

export async function decodeTheme(archive) {
  requireValid(archive.size <= LIMITS.archive, 'Архив больше 20 МиБ.');
  const entries = unpack(new Uint8Array(await archive.arrayBuffer()));
  const manifestBytes = entries.get('manifest.json');
  requireValid(manifestBytes, 'В архиве отсутствует manifest.json.');
  let value;
  try { value = JSON.parse(utf8.decode(manifestBytes)); }
  catch { throw new Error('Не удалось прочитать manifest.json.'); }
  record(value, ['format', 'version', ...metadataFields, 'images'], 'manifest.json');
  const { format, version, images: descriptors, ...fields } = value;
  requireValid(format === FORMAT && version === VERSION, 'Версия архива темы не поддерживается.');
  const metadata = validateMetadata(fields);
  const images = {};
  const declared = Object.entries(record(descriptors, slots, 'images'));
  requireValid(entries.size === declared.length + 1, 'Набор файлов архива не совпадает с манифестом.');
  for (const [slot, info] of declared) {
    record(info, ['path', 'mime', 'bytes', 'sha256'], slot);
    const extension = IMAGE_TYPES[info.mime];
    requireValid(extension && info.path === `assets/${slot}.${extension}`, 'Неверный путь к локальному изображению.');
    const payload = entries.get(info.path);
    requireValid(payload && payload.length === info.bytes && await digest(payload) === info.sha256, 'Проверка SHA-256 изображения не прошла.');
    inspectImage(payload, info.mime);
    images[slot] = new Blob([payload], { type: info.mime });
  }
  return { manifest: { format, version, ...metadata, images: descriptors }, images };
}
