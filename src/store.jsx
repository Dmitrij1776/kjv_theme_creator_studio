import { useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { ArrowDownToLine, ArrowLeft, X } from 'lucide-react';
import '@fontsource-variable/manrope';
import './studio.css';
import './preview.css';
import './store.css';
import { StudioHeader } from './StudioHeader.jsx';
import catalog from './generated/theme-store.json';

const readerOrigin = import.meta.env.VITE_READER_ORIGIN || 'https://kingjames.ru';
const devices = {
  desktop: { label: 'На компьютере', width: 1280, height: 680 },
  phone: { label: 'На телефоне', width: 390, height: 640 },
};

function ThemeCard({ theme, eager, onPreview }) {
  const { name, author, installPath, previews } = theme;
  const loading = eager ? 'eager' : 'lazy';
  return (
    <article className="theme-card">
      <div className="preview-stage theme-card-preview">
        {Object.entries(devices).map(([device, { label, width, height }]) => {
          const src = import.meta.env.BASE_URL + previews[device];
          return (
            <button type="button" className={`device-frame theme-card-${device}`} key={device}
              aria-label={`Увеличить превью «${name}» — ${label.toLowerCase()}`} aria-haspopup="dialog"
              onClick={() => onPreview({ name, src, device, label, width, height })}>
              {device === 'desktop' && (
                <span className="browser-bar" aria-hidden="true">
                  <span className="window-lights"><i /><i /><i /></span><span>kingjames.ru/john3</span><span />
                </span>
              )}
              <img src={src} width={width} height={height} alt="" loading={loading} decoding="async" />
            </button>
          );
        })}
      </div>
      <div className="theme-card-caption">
        <div>
          <h3>{name}</h3>
          <p>Автор — {author || 'не указан'}</p>
        </div>
        <a className="primary-button theme-install-link" href={new URL(installPath, readerOrigin).href}
          aria-label={`Установить «${name}»`}><ArrowDownToLine size={16} aria-hidden="true" /> Установить</a>
      </div>
    </article>
  );
}

function ThemeGroup({ id, title, themes, eager, onPreview }) {
  if (!themes.length) return null;
  return (
    <section className="theme-store-group" aria-labelledby={id}>
      <h2 id={id}>{title}</h2>
      <div className="theme-store-grid">
        {themes.map((theme, index) => <ThemeCard key={theme.id} theme={theme} eager={eager && index < 3} onPreview={onPreview} />)}
      </div>
    </section>
  );
}

function ThemeStore() {
  const [preview, setPreview] = useState(null);
  const dialog = useRef(null);

  function showPreview(value) {
    setPreview(value);
    dialog.current.showModal();
  }

  return (
    <>
      <StudioHeader>
        <a className="header-link studio-store-link" href="./"><ArrowLeft size={17} aria-hidden="true" /> Редактор тем</a>
      </StudioHeader>
      <main className="studio-main theme-store">
        <div className="studio-heading"><h1>Магазин тем</h1></div>
        <ThemeGroup id="with-wallpaper" title="С обоями" themes={catalog.filter(theme => theme.wallpaper)} eager onPreview={showPreview} />
        <ThemeGroup id="without-wallpaper" title="Без обоев" themes={catalog.filter(theme => !theme.wallpaper)} onPreview={showPreview} />
      </main>
      <dialog ref={dialog} className="theme-preview-dialog" data-device={preview?.device}
        aria-labelledby="theme-preview-title" onClose={() => setPreview(null)}>
        <div className="theme-preview-heading">
          <h2 id="theme-preview-title">{preview?.name} <span>{preview?.label}</span></h2>
          <form method="dialog">
            <button type="submit" className="icon-button" aria-label="Закрыть превью"><X size={20} aria-hidden="true" /></button>
          </form>
        </div>
        {preview && <img src={preview.src} width={preview.width} height={preview.height} alt={`«${preview.name}» — ${preview.label.toLowerCase()}`} />}
      </dialog>
    </>
  );
}

createRoot(document.getElementById('root')).render(<ThemeStore />);
