import { useEffect, useRef, useState } from 'react';
import { defaultTheme } from './model/fields.mjs';
import { loadDraft, saveDraft } from './model/draft.mjs';

export function useDraft() {
  const [draft, setDraft] = useState({ theme: defaultTheme, images: {} });
  const [status, setStatus] = useState('loading');
  const [ready, setReady] = useState(false);
  const changed = useRef(false);

  function edit(update) {
    changed.current = true;
    setStatus('saving');
    setDraft(update);
  }

  useEffect(() => {
    let alive = true;
    loadDraft().then(saved => {
      if (!alive) return;
      if (!changed.current) {
        if (saved?.theme && saved.images) setDraft(saved);
        setStatus('saved');
      }
    }).catch(() => { if (alive) setStatus('unavailable'); })
      .finally(() => { if (alive) setReady(true); });
    return () => { alive = false; };
  }, []);

  useEffect(() => {
    if (!ready || !changed.current) return;
    let alive = true;
    function save() {
      saveDraft(draft).then(() => { if (alive) setStatus('saved'); })
        .catch(() => { if (alive) setStatus('unavailable'); });
    }
    const timer = setTimeout(save, 220);
    const flush = () => { if (document.visibilityState === 'hidden') { clearTimeout(timer); save(); } };
    document.addEventListener('visibilitychange', flush);
    return () => {
      alive = false;
      clearTimeout(timer);
      document.removeEventListener('visibilitychange', flush);
    };
  }, [ready, draft]);
  return [draft, edit, status];
}

export function useImageUrls(images) {
  const [urls, setUrls] = useState({});
  useEffect(() => {
    const next = Object.fromEntries(Object.entries(images).map(([slot, file]) => [slot, URL.createObjectURL(file)]));
    setUrls(next);
    return () => { Object.values(next).forEach(url => URL.revokeObjectURL(url)); };
  }, [images]);
  return urls;
}
