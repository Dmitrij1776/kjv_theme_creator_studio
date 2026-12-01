import { useLayoutEffect, useRef, useState } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { ArrowLeft, BookOpen, CircleCheck, Heart, Maximize, Monitor, Search, Smartphone, TriangleAlert } from 'lucide-react';
import { clamp } from './model/color.mjs';
import { colorFields, colorGroups, fontFamilies, readingFields, sceneLabels } from './model/fields.mjs';
import { ReaderPreview, usesChapter } from './ReaderPreview.jsx';

const historyDescriptions = [
  ['1 век', 'Первые церкви'],
  ['4 век', 'Церковь и империя'],
  ['16 век', 'Реформация'],
  ['17 век', 'Баптистские общины'],
];

function layerImage(url, tone, opacity) {
  if (!url) return;
  const overlay = `color-mix(in srgb, var(${tone}) ${opacity}%, transparent)`;
  return `linear-gradient(${overlay}, ${overlay}), url("${url}")`;
}

function BookGroups({ focus, scene }) {
  const group = colorGroups.find(item => item.id === scene);
  const index = group.tokens.indexOf(focus);
  const start = index < 8 ? 0 : Math.min(index - 3, group.tokens.length - 8);
  return (
    <section className={`example-scene ${scene === 'map' ? 'map-scene' : ''}`}>
      <h3>{sceneLabels[scene]}</h3>
      <div className="sample-token-grid">
        {group.tokens.slice(start, start + 8).map(token =>
          <span key={token} data-focus={token} className="sample-token" style={{ '--sample-color': `var(--${token})` }}>
            <i />{colorFields[token].label}
          </span>)}
      </div>
    </section>
  );
}

function HistorySample() {
  const group = colorGroups.find(item => item.id === 'history');
  return (
    <section className="example-scene">
      <h3>История церкви</h3>
      <div className="history-sample">{historyDescriptions.map(([date, title], index) => {
        const token = group.tokens[index];
        return <div key={date} data-focus={token} style={{ '--sample-color': `var(--${token})` }}><i /><small>{date}</small><b>{title}</b></div>;
      })}</div>
    </section>
  );
}

function ExampleScene({ scene, focus }) {
  if (scene === 'map') return <BookGroups focus={focus} scene={scene} />;
  if (scene === 'history') return <HistorySample />;
  if (scene === 'ministry') return (
    <section className="example-scene trainer-scene">
      <span className="sample-hearts" data-focus="soul-heart"><Heart /><Heart /><Heart /></span>
      <h3>Тренажёр</h3><p>Библия и благовестие</p>
      <span className="sample-correct" data-focus="soul-correct"><CircleCheck size={18} /> Правильный ответ</span>
    </section>
  );
  if (scene === 'not-found') return (
    <section className="example-scene missing-scene">
      <div className="missing-illustration" data-focus="not-found-art"><BookOpen size={78} strokeWidth={0.9} /></div>
      <h3>Страница не найдена</h3><span><ArrowLeft size={16} /> Вернуться к чтению</span>
    </section>
  );
  if (scene === 'search') return (
    <section className="example-scene search-scene">
      <h3>Поиск по Библии</h3>
      <div className="sample-search"><Search size={18} /> свет <span data-focus="ai-ink ai-tint">ИИ</span></div>
      <p>Генезис 1:3 · И сказал Бог, Пусть будет свет: и стал свет.</p>
    </section>
  );
  return null;
}

function textContrast(paper, ink) {
  function luminance(hex) {
    const components = hex.slice(1).match(/../g).map(channel => Number.parseInt(channel, 16) / 255)
      .map(value => value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4);
    return components[0] * 0.2126 + components[1] * 0.7152 + components[2] * 0.0722;
  }
  const a = luminance(paper);
  const b = luminance(ink);
  return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
}

const overview = 'translate3d(0px, 0px, 0) scale(1)';

function useCamera(frameRef, previewRef, focus, scene, device, reduceMotion) {
  const [transform, setTransform] = useState(overview);
  useLayoutEffect(() => {
    const frame = frameRef.current;
    const content = previewRef.current;
    const selector = `[data-focus~="${focus}"]`;
    const target = focus && content ? (content.matches(selector) ? content : content.querySelector(selector)) : null;
    if (!frame || !content || !target || reduceMotion) {
      setTransform(overview);
      return;
    }
    const position = () => {
      const wrapper = frame.getBoundingClientRect();
      const full = content.getBoundingClientRect();
      const box = target.getBoundingClientRect();
      if (!wrapper.width || !full.width || !box.width) return;
      const currentScale = full.width / wrapper.width;
      const x = (box.left + box.width / 2 - full.left) / currentScale;
      const y = (box.top + box.height / 2 - full.top) / currentScale;
      const zoom = box.width / full.width > 0.8 ? 1.08 : (device === 'phone' ? 1.17 : 1.25);
      const tx = clamp(wrapper.width / 2 - x * zoom, wrapper.width * (1 - zoom), 0);
      const ty = clamp(wrapper.height / 2 - y * zoom, Math.min(0, wrapper.height - full.height / currentScale * zoom), 0);
      setTransform(`translate3d(${tx.toFixed(2)}px, ${ty.toFixed(2)}px, 0) scale(${zoom})`);
    };
    position();
    const observer = new ResizeObserver(position);
    observer.observe(frame);
    observer.observe(target);
    return () => observer.disconnect();
  }, [device, focus, frameRef, previewRef, reduceMotion, scene]);
  return transform;
}

export function Preview({ device, onDevice, scene, focus, onOverview, theme, palette, urls }) {
  const reduceMotion = useReducedMotion();
  const frameRef = useRef(null);
  const previewRef = useRef(null);
  const transform = useCamera(frameRef, previewRef, focus?.id, scene, device, reduceMotion);
  const chapter = usesChapter(scene);
  const ratio = textContrast(palette.paper, palette.ink);
  const style = {
    ...Object.fromEntries(Object.entries(palette).map(([key, value]) => ['--' + key, value])),
    '--preview-font-size': (theme.reading.fontSize ?? readingFields.fontSize.value) + 'px',
    '--preview-leading': theme.reading.lineHeight ?? readingFields.lineHeight.value,
    '--preview-reading-width': (theme.reading.readingWidth ?? readingFields.readingWidth.value) / 900 * 100 + '%',
    '--preview-interface': fontFamilies[theme.fonts.interface] ?? 'system-ui, sans-serif',
    '--preview-reading': fontFamilies[theme.fonts.reading] ?? 'Georgia, serif',
  };
  return (
    <aside className="preview" id="preview" aria-labelledby="preview-title">
      <div className="preview-toolbar">
        <h2 id="preview-title">Предпросмотр</h2>
        <div className="device-toggle" role="group" aria-label="Устройство предпросмотра">
          <button type="button" aria-label="Компьютер" aria-pressed={device === 'desktop'} onClick={() => onDevice('desktop')}><Monitor size={17} /> <span>Компьютер</span></button>
          <button type="button" aria-label="Телефон" aria-pressed={device === 'phone'} onClick={() => onDevice('phone')}><Smartphone size={17} /> <span>Телефон</span></button>
        </div>
      </div>
      <div className="preview-stage" data-device={device}>
        <div className="device-frame" style={style}>
          <div className="browser-bar" aria-hidden="true">
            <span className="window-lights"><i /><i /><i /></span><span>{chapter ? 'kingjames.ru/john3' : 'kingjames.ru'}</span><span />
          </div>
          <div className="preview-window" ref={frameRef} data-scene={scene}>
            {chapter ? (
              <ReaderPreview device={device} theme={theme} urls={urls}
                scene={scene} focus={focus} reduceMotion={reduceMotion} />
            ) : (
              <motion.div
                className="preview-content" ref={previewRef} initial={false}
                animate={{ transform: reduceMotion ? overview : transform }}
                transition={{ duration: reduceMotion ? 0 : 0.25, ease: [0.77, 0, 0.175, 1] }}
                style={{ backgroundImage: layerImage(urls.background, '--paper', 58) }}
              >
                <ExampleScene scene={scene} focus={focus?.id} />
              </motion.div>
            )}
          </div>
        </div>
      </div>
      <div className="preview-caption">
        <div className="scene-name">
          <span>{scene === 'reader' ? 'Иоанн 3' : sceneLabels[scene]}</span>
          {focus && <small>{focus.label}</small>}
        </div>
        {focus && <button className="icon-button overview-button" type="button" onClick={onOverview} title="Показать целиком" aria-label="Показать целиком"><Maximize size={17} /></button>}
        <span className="contrast-meter" data-low={ratio < 4.5}>
          {ratio < 4.5 ? <TriangleAlert size={15} /> : <CircleCheck size={15} />}
          <span>Текст / фон {ratio.toFixed(1).replace('.', ',')}:1</span>
        </span>
      </div>
    </aside>
  );
}
