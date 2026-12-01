import { useRef } from 'react';
import { ChevronDown, ImagePlus, Plus, RotateCcw, Trash2 } from 'lucide-react';
import { READING_LIMITS } from './model/archive.mjs';
import { fontFamilies, fontLabels, fontOptions, imageFields, readingFields } from './model/fields.mjs';

export function FontFields({ values, onChange, onFocus }) {
  return (
    <div className="editor-fields">
      {Object.entries(fontLabels).map(([role, label]) => (
        <div className="font-field" key={role}>
          <label>
            <span className="field-label">{label}</span>
            <span className="select">
              <select value={values[role] ?? ''} style={{ fontFamily: fontFamilies[values[role]] }}
                onFocus={() => onFocus(role, label)} onChange={event => onChange(role, event.target.value || undefined)}>
                <option value="">Из базовой темы</option>
                {Object.entries(fontOptions).map(([value, name]) =>
                  <option key={value} value={value} style={{ fontFamily: fontFamilies[value] }}>{name}</option>)}
              </select>
              <ChevronDown size={16} aria-hidden="true" />
            </span>
          </label>
          <span className="type-sample" style={{ fontFamily: fontFamilies[values[role]] ?? (role === 'reading' ? 'Georgia, serif' : undefined) }} aria-hidden="true">Аа</span>
        </div>
      ))}
    </div>
  );
}

const numberText = new Intl.NumberFormat('ru', { maximumFractionDigits: 2 });

export function ReadingFields({ values, onChange, onFocus }) {
  return (
    <div className="editor-fields">
      {Object.entries(readingFields).map(([key, field]) => {
        const [min, max] = READING_LIMITS[key];
        const value = values[key] ?? field.value;
        const inherited = values[key] === undefined;
        return (
          <div className="reading-field" key={key}>
            <label>
              <span className="field-label">{field.label}<output>{numberText.format(value)} {field.unit}</output></span>
              <input type="range" min={min} max={max} step={field.step} value={value}
                onFocus={() => onFocus(field.anchor, field.label)} onChange={event => onChange(key, Number(event.target.value))} />
            </label>
            <button type="button" className="icon-button" disabled={inherited} onClick={() => onChange(key, undefined)}
              aria-label={`Вернуть «${field.label}» к настройке читалки`} title="Сбросить">
              <RotateCcw size={16} />
            </button>
          </div>
        );
      })}
    </div>
  );
}

function ImageField({ slot, field, url, pending, disabled, onFocus, onFile, onRemove }) {
  const inputRef = useRef(null);
  return (
    <div className="image-field">
      <button type="button" className="image-target" aria-label={`Показать область «${field.label}»`} onClick={onFocus}>
        <span className="image-thumb" aria-hidden="true">{url ? <img src={url} alt="" /> : <ImagePlus size={19} />}</span>
        <span><b>{field.label}</b><small>{field.description}</small></span>
      </button>
      <div className="image-actions">
        <button type="button" className="icon-button" aria-label={`Загрузить «${field.label}»`} title="Выбрать файл"
          disabled={disabled} onClick={() => { onFocus(); inputRef.current.click(); }}>
          <Plus size={19} />
        </button>
        {url && <button type="button" className="icon-button" aria-label={`Удалить «${field.label}»`}
          disabled={disabled} onClick={onRemove} title="Удалить изображение"><Trash2 size={17} /></button>}
        <input ref={inputRef} type="file" accept=".png,.jpg,.jpeg,.webp,image/png,image/jpeg,image/webp" hidden
          data-image-slot={slot} onChange={event => {
            const file = event.target.files[0];
            event.target.value = '';
            if (file) onFile(file);
          }} />
      </div>
      {pending && <small className="image-loading" role="status">Читаем файл…</small>}
    </div>
  );
}

export function ImageFields({ urls, pending, message, onFocus, onFile, onRemove }) {
  return (
    <div className="editor-fields image-fields">
      {Object.entries(imageFields).map(([slot, field]) =>
        <ImageField key={slot} slot={slot} field={field} url={urls[slot]}
          disabled={Boolean(pending)} pending={pending === slot} onFocus={() => onFocus(slot, field.label)}
          onFile={file => onFile(slot, file)} onRemove={() => onRemove(slot)} />)}
      <p className="field-note">PNG, JPG или WebP · до 8 МиБ каждый.</p>
      {message && <p className="inline-message" role="alert">{message}</p>}
    </div>
  );
}
