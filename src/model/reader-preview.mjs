export function applyReaderPreviewTheme({ theme, fonts, urls, scene = 'reader', field, phone }, doc = document) {
  function syncStyle(style, name, value) {
    if (value) style.setProperty(name, value);
    else style.removeProperty(name);
  }

  const { body, documentElement: root } = doc;
  const app = doc.getElementById('app');
  if (!app) return;
  for (const base of ['light', 'sepia', 'rose', 'dark']) {
    body.classList.toggle('theme-' + base, theme.baseTheme === base);
    app.classList.toggle('theme-' + base, theme.baseTheme === base);
  }
  root.dataset.customTheme = theme.baseTheme;
  root.style.colorScheme = theme.baseTheme === 'dark' ? 'dark' : 'light';
  for (const name of Array.from(root.style)) {
    if (name.startsWith('--custom-')) root.style.removeProperty(name);
  }
  for (const [token, value] of Object.entries(theme.colors)) syncStyle(root.style, '--custom-' + token, value);
  for (const role of ['reading', 'interface']) syncStyle(root.style, '--custom-font-' + role, fonts[role]);
  const { fontSize, lineHeight, readingWidth } = theme.reading;
  syncStyle(app.style, '--reader-font-size', fontSize && fontSize + 'px');
  syncStyle(app.style, '--reader-line-height', lineHeight);
  syncStyle(app.style, '--reader-width', readingWidth && readingWidth + 'px');

  const aqua = scene === 'glass';
  body.dataset.aquamorphic = String(aqua);
  body.dataset.redLetter = String(scene === 'words');
  body.toggleAttribute('data-preview-aqua-hover', field === 'aqua-hover');
  doc.getElementById('searchStrip').hidden = !(aqua && field === 'aqua-bar' && phone);
  doc.getElementById('settingsPanel').hidden = !aqua || ['aqua-bar', 'aqua-control', 'aqua-hover'].includes(field);
  const books = doc.getElementById('librarySheet');
  books.hidden = scene !== 'books' && !(phone && ['image-sidebar', 'surface-2', 'accent-soft'].includes(field));
  books.dataset.compact = String(phone);

  for (const slot of ['background', 'header', 'sidebar']) {
    const url = urls[slot];
    const hasImage = /^(?:blob:|data:image\/(?:png|jpeg|webp);base64,)/.test(url);
    root.toggleAttribute('data-custom-image-' + slot, hasImage);
    syncStyle(root.style, '--custom-image-' + slot, hasImage ? `url("${url}")` : undefined);
  }
}
