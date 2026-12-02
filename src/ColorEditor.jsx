import { useState } from 'react';
import { ChevronDown, RotateCcw } from 'lucide-react';
import { fromHsva, normalizeHex, supportsAlpha, toHsva, wheelPosition, withWheelPosition } from './model/color.mjs';
import { colorFields, colorGroups, getBaseColors, bases } from './model/fields.mjs';

export function BasePicker({ value, onChange }) {
  return (
    <fieldset className="base-picker">
      <legend>Базовая тема</legend>
      <div className="base-options">
        {Object.entries(bases).map(([id, label]) => {
          const colors = getBaseColors(id);
          return (
            <label key={id} className="base-option">
              <input type="radio" name="base-theme" value={id} checked={value === id} onChange={() => onChange(id)} />
              <span className="base-dot" style={{ '--swatch': colors.paper, '--swatch-ink': colors.ink }} aria-hidden="true">Аа</span>
              <span>{label}</span>
            </label>
          );
        })}
      </div>
    </fieldset>
  );
}

function HexField({ value, alpha, onChange }) {
  const [draft, setDraft] = useState(null);
  const invalid = draft !== null && !normalizeHex(draft, alpha);
  return (
    <label className="hex-field">
      <span>HEX</span>
      <input
        aria-label="Цвет в HEX" aria-invalid={invalid} value={draft ?? value.toUpperCase()}
        autoComplete="off" autoCapitalize="characters" spellCheck={false} maxLength={alpha ? 9 : 7}
        onChange={event => {
          const typed = event.target.value.toUpperCase();
          setDraft(typed);
          const hex = normalizeHex(typed, alpha);
          if (hex) onChange(hex);
        }}
        onBlur={() => setDraft(null)}
        onKeyDown={event => {
          if (event.key === 'Enter' || event.key === 'Escape') event.currentTarget.blur();
        }}
      />
      <span className="paint-chip hex-chip" style={{ '--paint': value }} aria-hidden="true" />
    </label>
  );
}

function ColorWheel({ color, onChange }) {
  const [x, y] = wheelPosition(color);
  function choose(event) {
    const bounds = event.currentTarget.getBoundingClientRect();
    const horizontal = (event.clientX - bounds.left) / bounds.width * 2 - 1;
    const vertical = (event.clientY - bounds.top) / bounds.height * 2 - 1;
    onChange(withWheelPosition(horizontal, vertical, color));
  }

  return (
    <div className="wheel-surround">
      <div
        className="color-wheel" aria-hidden="true"
        style={{ '--dim': 1 - color.v, '--wheel-x': x + '%', '--wheel-y': y + '%', '--wheel-dot': fromHsva({ ...color, a: 1 }) }}
        onPointerDown={event => {
          if (event.button !== 0 || !event.isPrimary) return;
          event.currentTarget.setPointerCapture(event.pointerId);
          choose(event);
        }}
        onPointerMove={event => { if (event.currentTarget.hasPointerCapture(event.pointerId)) choose(event); }}
      >
        <span className="wheel-handle" />
      </div>
    </div>
  );
}

function ColorRange({ name, label, value, max, track, output, onChange }) {
  return (
    <label className={`color-range ${name}`}>
      <span>{label}</span><output>{output}</output>
      <input type="range" min="0" max={max} value={value}
        style={{ '--track': track }} onChange={event => onChange(Number(event.target.value))} />
    </label>
  );
}

function ColorControls({ token, value, inherited, fromBase, onChange, onReset }) {
  const current = toHsva(value);
  const [lastHue, setLastHue] = useState(current.h);
  const [lastSaturation, setLastSaturation] = useState(current.s);
  const color = { ...current, h: current.s ? current.h : lastHue, s: current.v ? current.s : lastSaturation };
  const alpha = supportsAlpha(token);
  const update = changes => {
    const next = { ...color, ...changes };
    setLastHue(next.h);
    setLastSaturation(next.s);
    onChange(fromHsva(next));
  };
  const setHex = hex => {
    const next = toHsva(hex);
    if (next.s) setLastHue(next.h);
    if (next.v) setLastSaturation(next.s);
    onChange(hex);
  };
  const saturationColor = fromHsva({ ...color, a: 1, s: 1, v: color.v || 1 });
  const brightnessColor = fromHsva({ ...color, a: 1, v: 1 });

  return (
    <div className="color-workbench">
        <ColorWheel color={color} onChange={update} />
        <div className="color-inspector">
          <div className="inspector-title">
            <div>
              <h2>{colorFields[token].label}</h2>
              <p>{inherited ? 'Цвет базовой темы' : 'Пользовательский цвет'}</p>
            </div>
            <button type="button" className="icon-button reset-color" disabled={inherited}
              onClick={onReset} aria-label="Вернуть цвет базовой темы" title={`Вернуть ${fromBase.toUpperCase()}`}>
              <RotateCcw size={17} />
            </button>
          </div>
          <HexField value={value} alpha={alpha} onChange={setHex} />
          <div className="color-ranges">
            <ColorRange name="hue" label="Оттенок" max={359} value={Math.round(color.h) % 360}
              output={Math.round(color.h) % 360 + '°'}
              track="linear-gradient(90deg, #f55, #f7ee44, #55f866, #47ddeb, #6068ff, #f254db, #f55)"
              onChange={h => update({ h, s: color.s || 1 })} />
            <ColorRange name="saturation" label="Насыщенность" max={100} value={Math.round(color.s * 100)}
              output={Math.round(color.s * 100) + '%'}
              track={`linear-gradient(90deg, ${fromHsva({ ...color, s: 0, a: 1 })}, ${saturationColor})`}
              onChange={s => update({ s: s / 100 })} />
            <ColorRange name="value" label="Яркость" max={100} value={Math.round(color.v * 100)}
              output={Math.round(color.v * 100) + '%'}
              track={`linear-gradient(90deg, #000, ${brightnessColor})`}
              onChange={v => update({ v: v / 100 })} />
            {alpha && <ColorRange name="alpha" label="Непрозрачность" max={100} value={Math.round(color.a * 100)}
              output={Math.round(color.a * 100) + '%'}
              track={`linear-gradient(90deg, transparent, ${fromHsva({ ...color, a: 1 })})`}
              onChange={a => update({ a: a / 100 })} />}
          </div>
        </div>
    </div>
  );
}

export function ColorEditor({ revision, token, value, inherited, fromBase, onSelect, onChange, onReset, group, onGroupChange, palette, overrides }) {
  return (
    <>
      <ColorControls key={`${token}-${revision}`} token={token} value={value}
        inherited={inherited} fromBase={fromBase} onChange={onChange} onReset={onReset} />
      <div className="color-palette">
        <label className="select palette-select">
          <span className="sr-only">Группа цветов</span>
          <select value={group.id} onChange={event => onGroupChange(event.target.value)}>
            {colorGroups.map(item => <option key={item.id} value={item.id}>{item.label}</option>)}
          </select>
          <ChevronDown size={16} aria-hidden="true" />
        </label>
        <div className="token-grid" key={group.id} role="group" aria-label={group.label}>
          {group.tokens.map(key => (
            <button type="button" key={key} className="token-button" aria-pressed={key === token}
              data-color-token={key} onClick={() => onSelect(key)}>
              <span className="paint-chip" style={{ '--paint': palette[key] }} aria-hidden="true" />
              <span className="token-label"><b>{colorFields[key].label}</b><small>{palette[key].toUpperCase()}</small></span>
              {Object.hasOwn(overrides, key) && <span className="edit-dot" aria-label="Изменен" />}
            </button>
          ))}
        </div>
      </div>
    </>
  );
}
