import { useEffect, useRef, useState } from 'react';
import { defaultTheme } from './model/fields.mjs';
import { loadDraft, saveDraft } from './model/draft.mjs';

const newDraft = () => ({ theme: defaultTheme, images: {} });

export function useDraft() {
  const [draft, setDraft] = useState(newDraft);
  const [status, setStatus] = useState('loading');
  const [ready, setReady] = useState(false);
  const revision = useRef(0);
  const saveImmediately = useRef(false);

  function edit(update, immediate = false) {
    revision.current++;
    saveImmediately.current = immediate;
    setStatus('saving');
    setDraft(update);
  }

  function reset() { edit(newDraft(), true); }

  useEffect(() => {
    let alive = true;
    loadDraft().then(saved => {
      if (!alive) return;
      if (!revision.current) {
        if (saved?.theme && saved.images) setDraft(saved);
        setStatus('saved');
      }
    }).catch(() => { if (alive) setStatus('unavailable'); })
      .finally(() => { if (alive) setReady(true); });
    return () => { alive = false; };
  }, []);

  useEffect(() => {
    if (!ready || !revision.current) return;
    const scheduledRevision = revision.current;
    let alive = true;
    let writing = false;
    const current = () => alive && revision.current === scheduledRevision;
    function save() {
      if (!current() || writing) return;
      writing = true;
      saveDraft(draft).then(() => { if (current()) setStatus('saved'); })
        .catch(() => { writing = false; if (current()) setStatus('unavailable'); });
    }
    const timer = saveImmediately.current ? undefined : setTimeout(save, 220);
    if (saveImmediately.current) save();
    const flush = () => { if (document.visibilityState === 'hidden') { clearTimeout(timer); save(); } };
    document.addEventListener('visibilitychange', flush);
    return () => {
      alive = false;
      clearTimeout(timer);
      document.removeEventListener('visibilitychange', flush);
    };
  }, [ready, draft]);
  return [draft, edit, status, reset];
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
