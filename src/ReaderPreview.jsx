import { useLayoutEffect, useRef, useState } from 'react';
import { motion } from 'motion/react';
import { clamp } from './model/color.mjs';
import { bases, colorFields, fontFamilies } from './model/fields.mjs';

const source = import.meta.env.BASE_URL + 'reader-preview/john3.html';
const chapterScenes = new Set(['reader', 'words', 'books', 'glass']);
const sidebarFields = new Set(['image-sidebar', 'surface-2', 'accent-soft']);
const overview = 'translate3d(0, 0, 0) scale(1)';

export function usesChapter(scene) { return chapterScenes.has(scene); }

const targets = {
  paper: '.reader-head', ink: '#v1 .russian', accent: '.reader-head h1', 'on-accent': '.account-button',
  muted: '.chapter-description', faint: '.eyebrow', 'accent-soft': '.chapter-list .active, #bookGrid .active',
  surface: '.location-pill', 'surface-2': '.context-panel, .library-sheet',
  line: '.reader-topbar', 'line-strong': '.location-pill', shadow: '.context-card, .reader-controls',
  'red-letter': '#v3 .russian', 'font-interface': '.reader-topbar', 'font-reading': '.reader-head',
  'verse-text': '#v1 .russian', 'reading-width': '#verses', 'image-background': '.reader-head',
  'image-header': '.reader-topbar', 'image-sidebar': '.rail, .library-sheet',
  'aqua-fill': '.settings-drawer', 'aqua-bar': '.rail, #searchStrip', 'aqua-control': '.location-pill',
  'aqua-hover': '.location-pill', 'aqua-light': '.settings-drawer', 'aqua-rim': '.settings-drawer',
  'aqua-lower-rim': '.settings-drawer', 'aqua-shadow': '.settings-drawer', 'aqua-scrim': '#settingsPanel',
  'aqua-muted': '.settings-section h3', 'aqua-faint': '.aquamorphic-setting small',
};

function syncStyle(style, name, value) {
  if (value) style.setProperty(name, value);
  else style.removeProperty(name);
}

function applyTheme(doc, theme, urls, scene, field, phone) {
  const { body, documentElement: root } = doc;
  const app = doc.getElementById('app');
  if (!app) return;
  for (const base of Object.keys(bases)) {
    body.classList.toggle('theme-' + base, theme.baseTheme === base);
    app.classList.toggle('theme-' + base, theme.baseTheme === base);
  }
  root.style.colorScheme = theme.baseTheme === 'dark' ? 'dark' : 'light';
  for (const token of Object.keys(colorFields)) syncStyle(root.style, '--custom-' + token, theme.colors[token]);
  for (const role of ['reading', 'interface']) syncStyle(root.style, '--custom-font-' + role, fontFamilies[theme.fonts[role]]);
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
  books.hidden = scene !== 'books' && !(phone && sidebarFields.has(field));
  books.dataset.compact = String(phone);

  for (const slot of ['background', 'header', 'sidebar']) {
    const url = urls[slot];
    syncStyle(root.style, '--preview-image-' + slot, url?.startsWith('blob:') ? `url("${url}")` : undefined);
  }
}

function chooseTarget(doc, field) {
  if (!field) return null;
  const selector = field.startsWith('book-group-') ? '#bookGrid .' + field : targets[field];
  if (!selector) return null;
  return [...doc.querySelectorAll(selector)].find(node => node.getClientRects().length);
}

function showTarget(target) {
  const doc = target.ownerDocument;
  const win = doc.defaultView;
  for (let parent = target.parentElement; parent && parent !== doc.body; parent = parent.parentElement) {
    if (parent.scrollHeight <= parent.clientHeight || !['auto', 'scroll'].includes(win.getComputedStyle(parent).overflowY)) continue;
    const pane = parent.getBoundingClientRect();
    const item = target.getBoundingClientRect();
    if (item.top < pane.top || item.bottom > pane.bottom) parent.scrollTop += item.top - pane.top - 24;
  }
  if (target.closest('#settingsPanel, #librarySheet')) return;
  const item = target.getBoundingClientRect();
  if (item.top < 0 || item.top > win.innerHeight - 80) {
    doc.scrollingElement.scrollTop += item.top - Math.min(180, win.innerHeight * 0.24);
  }
}

function useViewport(planeRef, device) {
  const [size, setSize] = useState({ width: 0, height: 0 });
  useLayoutEffect(() => {
    const frame = planeRef.current?.parentElement;
    if (!frame) return;
    const measure = () => {
      if (!frame.clientWidth || !frame.clientHeight) return;
      const { clientWidth: width, clientHeight: height } = frame;
      setSize(previous => previous.width === width && previous.height === height ? previous : { width, height });
    };
    const observer = new ResizeObserver(measure);
    observer.observe(frame);
    measure();
    return () => observer.disconnect();
  }, [planeRef]);
  const width = device === 'phone' ? 390 : 1280;
  const fit = size.width / width || 1;
  return { width, height: Math.ceil(size.height / fit) || 640, fit };
}

export function ReaderPreview({ device, theme, urls, scene, focus, reduceMotion }) {
  const planeRef = useRef(null);
  const [doc, setDoc] = useState(null);
  const [transform, setTransform] = useState(overview);
  const { width, height, fit } = useViewport(planeRef, device);
  const field = focus?.id;
  const phone = device === 'phone';

  useLayoutEffect(() => {
    if (doc) applyTheme(doc, theme, urls, scene, field, phone);
  }, [doc, theme, urls, scene, field, phone]);

  useLayoutEffect(() => {
    if (!doc) return;
    const target = chooseTarget(doc, field);
    if (!target) {
      setTransform(overview);
      if (!field && doc.scrollingElement) doc.scrollingElement.scrollTop = 0;
      return;
    }
    showTarget(target);
    if (reduceMotion) {
      setTransform(overview);
      return;
    }
    const position = () => {
      const bounds = target.getBoundingClientRect();
      const zoom = bounds.width > width * 0.75 ? 1.08 : (phone ? 1.16 : 1.24);
      const x = clamp(width / 2 - (bounds.left + bounds.width / 2) * zoom, width * (1 - zoom), 0);
      const y = clamp(height / 2 - (bounds.top + bounds.height / 2) * zoom, height * (1 - zoom), 0);
      setTransform(`translate3d(${(x * fit).toFixed(2)}px, ${(y * fit).toFixed(2)}px, 0) scale(${zoom})`);
    };
    position();
    const observer = new ResizeObserver(position);
    observer.observe(target);
    return () => observer.disconnect();
  }, [doc, field, scene, phone, width, height, fit, reduceMotion]);

  return (
    <motion.div ref={planeRef} className="reader-preview-plane" initial={false}
      animate={{ transform }} transition={{ duration: reduceMotion ? 0 : 0.25, ease: [0.77, 0, 0.175, 1] }}>
      <iframe className="reader-preview-iframe" src={source} title="Слово — Иоанн 3"
        sandbox="allow-same-origin" width={width} height={height} style={{ transform: `scale(${fit})` }}
        onLoad={event => setDoc(event.currentTarget.contentDocument)} />
    </motion.div>
  );
}
