import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';

const preview = new URL('../public/reader-preview/', import.meta.url);

test('the preview snapshot contains the entire chapter and real reader controls without runtime scripts', async () => {
  const html = await readFile(new URL('john3.html', preview), 'utf8');
  const css = await readFile(new URL('reader.css', preview), 'utf8');
  assert.match(html, /id="readerBook">Иоанн<\/b> <i id="chapterNumber">3<\/i>/);
  assert.deepEqual([...html.matchAll(/\bid="v(\d+)"/g)].map(match => Number(match[1])), Array.from({ length: 36 }, (_, i) => i + 1));
  assert.match(html, /id="bookGrid"/);
  assert.match(html, /id="settingsPanel"/);
  assert.doesNotMatch(html, /<(?:script|iframe)\b|\s(?:src|href)="(?:https?:)?\/\//i);
  assert.match(css, /\.mobile-nav/);
  assert.match(css, /var\(--custom-paper,/);
});
