import assert from 'node:assert/strict';
import test from 'node:test';
import { COLOR_TOKENS, decodeTheme } from '../src/model/archive.mjs';
import { normalizeHex, toHsva, fromHsva, wheelPosition, withWheelPosition } from '../src/model/color.mjs';
import { bases, colorFields, defaultTheme, getColorDefaults } from '../src/model/fields.mjs';
import { writeThemeJson, readThemeJson, stripLineComments, makeThemeArchive } from '../src/model/files.mjs';

const theme = {
  name: 'Лес // "9"', author: 'https://пример.рф', baseTheme: 'dark',
  colors: { accent: '#a0ffbb', 'aqua-fill': '#222233bb' },
  fonts: { reading: 'times-new-roman' },
  reading: { lineHeight: 1.92 },
};

test('every supported color has an editor description and a fallback in all bases', () => {
  assert.deepEqual(Object.keys(colorFields).sort(), [...COLOR_TOKENS].sort());
  for (const baseTheme of Object.keys(bases)) {
    const palette = getColorDefaults({ ...defaultTheme, baseTheme });
    assert.deepEqual(Object.keys(palette).sort(), [...COLOR_TOKENS].sort());
    for (const color of Object.values(palette)) assert.match(color, /^#[\da-f]{6}(?:[\da-f]{2})?$/);
  }
});

test('the AI file comments explain each token and retain values, quoted slashes and escapes', () => {
  const json = writeThemeJson(theme);
  assert.deepEqual(readThemeJson(json), theme);
  assert.deepEqual(readThemeJson('\ufeff' + stripLineComments(json)), theme);
  for (const key of COLOR_TOKENS) assert.ok(json.match(new RegExp(`// [^\\n]+\\n\\s+"${key}":`)), key);
  assert.deepEqual(readThemeJson(writeThemeJson(defaultTheme)), defaultTheme);
  assert.throws(() => readThemeJson(json.replace('"version": 1', '"version": 2')), /версия/);
  assert.throws(() => readThemeJson(json.replace('"paper": null', '"unknown": null')), /Неизвестный параметр/);
  assert.throws(() => readThemeJson(json.replace('"paper": null', '"paper": "url(//invalid)"')), /Неверный HEX-цвет/);
});

test('the reader codec can decode an archive exported by Studio', async () => {
  const { manifest, images } = await decodeTheme(await makeThemeArchive(theme, {}));
  assert.equal(manifest.version, 1);
  assert.deepEqual(manifest.colors, theme.colors);
  assert.deepEqual(manifest.fonts, theme.fonts);
  assert.deepEqual(manifest.reading, theme.reading);
  assert.deepEqual(images, {});
});

test('the color wheel preserves its HEX values including opacity', () => {
  for (const hex of ['#fbfaf7', '#000000', '#fafafa', '#007aff', '#a0ffbb', '#77889966', '#ffffff00']) {
    assert.equal(fromHsva(toHsva(hex)), hex);
  }
  const previous = { h: 40, s: 0.1, v: 1, a: 1 };
  assert.deepEqual(withWheelPosition(0, -1, previous), { ...previous, h: 0, s: 1 });
  assert.deepEqual(wheelPosition(withWheelPosition(1, 0, previous)), [100, 50]);
  assert.equal(normalizeHex('C0FFEE77', true), '#c0ffee77');
  assert.equal(normalizeHex('C0FFEE77', false), null);
});
