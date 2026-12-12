import { createHash } from 'node:crypto';
import { mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { chromium } from 'playwright';
import { applyReaderPreviewTheme } from '../src/model/reader-preview.mjs';
import { fontFamilies } from '../src/model/fields.mjs';

const readerModule = process.env.KJV_READER_DIR
  ? pathToFileURL(resolve(process.env.KJV_READER_DIR, 'scripts/read-theme-store.mjs'))
  : new URL('../../Библия Короля Якова на русском/scripts/read-theme-store.mjs', import.meta.url);
const { readThemeStore } = await import(readerModule);
const themes = await readThemeStore();
const devices = {
  desktop: { viewport: { width: 1280, height: 680 }, deviceScaleFactor: 1 },
  phone: { viewport: { width: 390, height: 640 }, deviceScaleFactor: 1 },
};

const preview = new URL('../public/reader-preview/', import.meta.url);
const catalogDirectory = new URL('../src/generated/', import.meta.url);
const imageDirectory = new URL('../public/theme-previews/', import.meta.url);
const previewOrigin = 'http://localhost/reader-preview/';
const resources = new Map(await Promise.all(
  [['john3.html', 'text/html; charset=utf-8'], ['reader.css', 'text/css'], ['brand-icon.png', 'image/png']]
    .map(async ([name, contentType]) => [previewOrigin + name, { contentType, body: await readFile(new URL(name, preview)) }]),
));

const catalog = [];
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_EXECUTABLE });
try {
  await rm(imageDirectory, { recursive: true, force: true });
  await mkdir(imageDirectory, { recursive: true });
  await mkdir(catalogDirectory, { recursive: true });
  const pages = await Promise.all(Object.entries(devices).map(async ([device, settings]) => {
    const page = await browser.newPage({ ...settings, reducedMotion: 'reduce' });
    await page.route('**/*', route => {
      const resource = resources.get(route.request().url());
      return resource ? route.fulfill(resource) : route.abort();
    });
    await page.goto(previewOrigin + 'john3.html');
    return [device, page];
  }));
  for (const { id, installPath, manifest, images } of themes) {
    const urls = Object.fromEntries(await Promise.all(Object.entries(images).map(async ([slot, image]) => [
      slot, 'data:' + image.type + ';base64,' + Buffer.from(await image.arrayBuffer()).toString('base64'),
    ])));
    const fonts = { reading: fontFamilies[manifest.fonts.reading], interface: fontFamilies[manifest.fonts.interface] };
    const previews = Object.fromEntries(await Promise.all(pages.map(async ([device, page]) => {
      await page.evaluate(applyReaderPreviewTheme, { theme: manifest, fonts, urls, phone: device === 'phone' });
      await page.evaluate(async images => {
        await Promise.all([document.fonts.ready, ...images.map(async src => {
          const image = new Image();
          image.src = src;
          await image.decode();
        })]);
      }, Object.values(urls));
      const screenshot = await page.screenshot({ animations: 'disabled' });
      const hash = createHash('sha256').update(screenshot).digest('hex').slice(0, 12);
      const filename = `${id}-${device}-${hash}.png`;
      await writeFile(new URL(filename, imageDirectory), screenshot);
      return [device, 'theme-previews/' + filename];
    })));
    catalog.push({ id, name: manifest.name, author: manifest.author, installPath, previews, wallpaper: Boolean(images.background) });
  }
} finally {
  await browser.close();
}

await writeFile(new URL('theme-store.json', catalogDirectory), JSON.stringify(catalog));
console.log(`Магазин тем: ${catalog.length} тем и ${catalog.length * 2} превью.`);
