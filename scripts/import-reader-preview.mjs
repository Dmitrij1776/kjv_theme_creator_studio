import { createServer } from 'node:http';
import { cp, mkdir, readFile, stat, writeFile } from 'node:fs/promises';
import { extname, resolve, sep } from 'node:path';
import { chromium } from 'playwright';

if (!process.argv[2]) throw new Error('npm run refresh:reader-preview -- /path/to/reader/dist-static');
const reader = resolve(process.argv[2]);
const output = new URL('../public/reader-preview/', import.meta.url);
const type = { '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.svg': 'image/svg+xml' };
const server = createServer(async (request, response) => {
  try {
    const url = new URL(request.url, 'http://localhost');
    let path = resolve(reader, '.' + decodeURIComponent(url.pathname));
    if (path !== reader && !path.startsWith(reader + sep)) return response.writeHead(404).end();
    if ((await stat(path)).isDirectory()) path = resolve(path, 'index.html');
    response.setHeader('content-type', type[extname(path)] ?? 'text/html; charset=utf-8');
    response.end(await readFile(path));
  } catch { response.writeHead(404).end(); }
});

await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
const origin = 'http://127.0.0.1:' + server.address().port;
let browser;
try {
  browser = await chromium.launch({ executablePath: process.env.CHROMIUM_EXECUTABLE });
  const page = await browser.newPage({ viewport: { width: 1280, height: 900 }, reducedMotion: 'reduce', serviceWorkers: 'block' });
  await page.route('**/*', route => {
    const url = new URL(route.request().url());
    if (url.origin !== origin) return route.abort();
    if (url.pathname.startsWith('/api/')) return route.fulfill({ status: 401, json: {} });
    return route.continue();
  });
  await page.addInitScript(() => localStorage.setItem('slovo-reader', JSON.stringify({ divideBooks: true })));
  await page.goto(origin + '/john3');
  await page.locator('#verses #v36 .russian').waitFor();
  await page.waitForFunction(() => document.querySelector('.topbar .icon svg'));
  await page.locator('.location-pill').click();
  await page.locator('#bookGrid button').last().waitFor({ state: 'attached' });

  const html = await page.evaluate(() => {
    function snapshot(selector) {
      const element = document.querySelector(selector).cloneNode(true);
      element.removeAttribute('inert');
      element.removeAttribute('style');
      if (selector !== '#app') element.hidden = true;
      element.querySelectorAll('script, iframe, video, audio, object, embed').forEach(node => node.remove());
      element.querySelectorAll('a, button, input, select, summary, [tabindex]').forEach(node => {
        node.setAttribute('tabindex', '-1');
        node.removeAttribute('href');
        node.removeAttribute('autofocus');
        if (node.tagName === 'BUTTON') node.type = 'button';
        if (node.tagName === 'INPUT' && node.type !== 'file') node.defaultValue = node.value;
      });
      for (const node of [element, ...element.querySelectorAll('*')]) {
        for (const { name } of [...node.attributes]) if (name.startsWith('on')) node.removeAttribute(name);
      }
      element.querySelectorAll('[src]').forEach(node => {
        if (node.getAttribute('src') === '/icons/brand-icon-64.png') node.setAttribute('src', './brand-icon.png');
        else node.removeAttribute('src');
        node.removeAttribute('srcset');
      });
      return element.outerHTML.replace(/^[\t ]+$/gm, '').replaceAll('><div class="verse ', '>\n<div class="verse ');
    }
    return {
      app: snapshot('#app'),
      settings: snapshot('#settingsPanel'),
      books: snapshot('#librarySheet'),
      css: [...document.head.querySelectorAll('style')].map(style => style.textContent).join('\n').trim(),
    };
  });

  await mkdir(output, { recursive: true });
  await cp(resolve(reader, 'icons/brand-icon-64.png'), new URL('brand-icon.png', output));
  await writeFile(new URL('reader.css', output), '/* Generated from the static Слово reader. */\n' + html.css + '\n');
  await writeFile(new URL('john3.html', output), `<!doctype html>
<!-- Generated from /john3 in the static Слово reader. -->
<html lang="ru">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'self' 'unsafe-inline'; img-src 'self' blob: data:; form-action 'none'">
  <title>Иоанн 3 — Слово</title>
  <link rel="stylesheet" href="./reader.css">
  <style>
    html { scroll-behavior: auto; overscroll-behavior: contain; }
    button, input, select { pointer-events: none; }
    #app, .reader-topbar, .rail, .library-sheet { background-position: center; background-size: cover; }
    #app { background-image: var(--preview-image-background, none); background-attachment: fixed; }
    .reader-topbar { background-image: var(--preview-image-header, none); }
    .rail, .library-sheet { background-image: var(--preview-image-sidebar, none); }
    [data-preview-aqua-hover][data-aquamorphic="true"] .location-pill { background: var(--aqua-hover); border-color: var(--line-strong); }
  </style>
</head>
<body class="theme-light">
${html.app}
${html.settings}
${html.books}
</body>
</html>
`);
} finally {
  await browser?.close();
  await new Promise(resolve => server.close(resolve));
}
