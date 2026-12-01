import { hexByte } from './fields.mjs';

export const clamp = (value, min, max) => Math.min(max, Math.max(min, value));
export const supportsAlpha = token => token === 'shadow' || token.startsWith('aqua-');

export function normalizeHex(value, alpha) {
  const hex = value.trim().replace(/^#/, '');
  if (!/^[\da-f]+$/i.test(hex) || (hex.length !== 6 && !(alpha && hex.length === 8))) return null;
  return '#' + hex.toLowerCase();
}

export function toHsva(hex) {
  const [r, g, b, a = 1] = hex.slice(1).match(/../g).map(channel => Number.parseInt(channel, 16) / 255);
  const max = Math.max(r, g, b);
  const delta = max - Math.min(r, g, b);
  let sector = 0;
  if (delta) {
    if (max === r) sector = (g - b) / delta;
    else if (max === g) sector = (b - r) / delta + 2;
    else sector = (r - g) / delta + 4;
  }
  return { h: (sector * 60 + 360) % 360, s: max ? delta / max : 0, v: max, a };
}

export function fromHsva({ h, s, v, a }) {
  const channel = offset => {
    const angle = (offset + h / 60) % 6;
    return hexByte((v - v * s * Math.max(0, Math.min(angle, 4 - angle, 1))) * 255);
  };
  return '#' + channel(5) + channel(3) + channel(1) + (a < 1 ? hexByte(a * 255) : '');
}

export function withWheelPosition(x, y, previous) {
  const saturation = clamp(Math.hypot(x, y), 0, 1);
  if (saturation < 0.001) return { ...previous, s: 0 };
  return { ...previous, h: (Math.atan2(x, -y) * 180 / Math.PI + 360) % 360, s: saturation };
}

export function wheelPosition({ h, s }) {
  const angle = h * Math.PI / 180;
  return [50 + Math.sin(angle) * s * 50, 50 - Math.cos(angle) * s * 50];
}
