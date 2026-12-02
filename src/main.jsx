import { useMemo, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { ArrowDown, Braces, Check, Download, FileUp, FolderOpen, RotateCcw, SwatchBook } from 'lucide-react';
import '@fontsource-variable/manrope';
import './studio.css';
import './preview.css';
import { BasePicker, ColorEditor } from './ColorEditor.jsx';
import { FontFields, ImageFields, ReadingFields } from './EditorFields.jsx';
import { Preview } from './Preview.jsx';
import { useDraft, useImageUrls } from './use-draft.jsx';
import { colorFields, colorGroups, getColorDefaults } from './model/fields.mjs';
import { downloadFile, makeThemeArchive, readArchiveFile, readImageFile, readJsonFile, writeThemeJson } from './model/files.mjs';

const editorTabs = [
  ['colors', 'Палитра'],
  ['fonts', 'Шрифты'],
  ['reading', 'Чтение'],
  ['images', 'Изображения'],
];

const draftLabels = {
  loading: 'Открываем черновик',
  saving: 'Сохраняем на устройстве',
  saved: 'Сохранено на устройстве',
  unavailable: 'Локальное сохранение недоступно',
};

function FileDeck({ busy, message, onAction }) {
  const json = useRef(null);
  const archive = useRef(null);

  function open(event, type) {
    const file = event.target.files[0];
    event.target.value = '';
    if (file) onAction(type, file);
  }

  return (
    <section className="file-deck" id="theme-files" aria-labelledby="file-heading">
      <div className="file-heading"><FolderOpen size={19} /><h2 id="file-heading">Файлы темы</h2></div>
      <div className="file-group">
        <div className="file-format"><Braces size={18} /><div><h3>Для ИИ <small>.json</small></h3><p>Параметры с комментариями. Изображения остаются в черновике.</p></div></div>
        <div className="file-buttons">
          <button type="button" className="soft-button" disabled={busy} onClick={() => json.current.click()}><FileUp size={16} /> Импорт .json</button>
          <button type="button" className="soft-button" disabled={busy} onClick={() => onAction('json-export')}><Download size={16} /> Экспорт .json</button>
          <input type="file" accept=".json,application/json" hidden ref={json} data-file-kind="json" onChange={event => open(event, 'json-import')} />
        </div>
      </div>
      <div className="file-group">
        <div className="file-format"><SwatchBook size={18} /><div><h3>Для читалки <small>.kjvtheme</small></h3><p>Архив с оформлением и изображениями.</p></div></div>
        <div className="file-buttons">
          <button type="button" className="soft-button" disabled={busy} onClick={() => archive.current.click()}><FileUp size={16} /> Загрузить .kjvtheme</button>
          <button type="button" className="primary-button" disabled={busy} onClick={() => onAction('archive-export')}><Download size={16} /> Создать тему</button>
          <input type="file" accept=".kjvtheme" hidden ref={archive} data-file-kind="archive" onChange={event => open(event, 'archive-import')} />
        </div>
      </div>
      {message && <p className="inline-message" data-error={message.error || undefined} role={message.error ? 'alert' : 'status'}>{message.text}</p>}
    </section>
  );
}

function Studio() {
  const [draft, edit, draftStatus, resetDraft] = useDraft();
  const { theme, images } = draft;
  const [tab, setTab] = useState('colors');
  const [groupId, setGroupId] = useState('base');
  const [token, setToken] = useState('paper');
  const [scene, setScene] = useState('reader');
  const [focus, setFocus] = useState(null);
  const [device, setDevice] = useState(() => matchMedia('(max-width: 760px)').matches ? 'phone' : 'desktop');
  const [pane, setPane] = useState('editor');
  const [pending, setPending] = useState('');
  const [imageMessage, setImageMessage] = useState('');
  const [fileMessage, setFileMessage] = useState(null);
  const [revision, setRevision] = useState(0);
  const nameInput = useRef(null);
  const workspace = useRef(null);
  const resetDialog = useRef(null);
  const cancelReset = useRef(null);
  const actionInProgress = useRef(false);
  const urls = useImageUrls(images);
  const fallbackColors = useMemo(() => getColorDefaults(theme), [theme]);
  const palette = useMemo(() => ({ ...fallbackColors, ...theme.colors }), [fallbackColors, theme.colors]);
  const group = colorGroups.find(item => item.id === groupId);

  function changeTheme(fields) {
    edit(current => ({ ...current, theme: { ...current.theme, ...fields } }));
  }

  function changeField(section, key, value) {
    edit(current => {
      const fields = { ...current.theme[section] };
      if (value === undefined) delete fields[key];
      else fields[key] = value;
      return { ...current, theme: { ...current.theme, [section]: fields } };
    });
  }

  function showSpot(targetScene, id, label) {
    setScene(targetScene);
    setFocus({ id, label });
  }

  function selectToken(key) {
    const field = colorFields[key];
    setToken(key);
    showSpot(field.scene, key, field.label);
  }

  function openTab(value) {
    setTab(value);
    if (value === 'colors') setScene(colorFields[token].scene);
    else setScene('reader');
    setFocus(null);
  }

  function showPane(value) {
    setPane(value);
    if (workspace.current.getBoundingClientRect().top < 0) workspace.current.scrollIntoView({ block: 'start' });
  }

  async function handleFile(action, file) {
    if (actionInProgress.current) return;
    if (action.endsWith('export') && !theme.name.trim()) {
      setFileMessage({ text: 'Укажите название темы перед экспортом.', error: true });
      setPane('editor');
      requestAnimationFrame(() => nameInput.current.focus());
      return;
    }
    actionInProgress.current = true;
    setPending(action);
    setFileMessage({ text: action.endsWith('import') ? 'Читаем файл…' : 'Готовим файл…' });
    try {
      if (action === 'json-export') {
        downloadFile(new Blob([writeThemeJson(theme)], { type: 'application/json;charset=utf-8' }), theme.name, '.json');
        setFileMessage({ text: 'Файл .json готов.' });
      } else if (action === 'json-import') {
        const imported = await readJsonFile(file);
        edit(current => ({ ...current, theme: imported }));
        setRevision(value => value + 1);
        setFileMessage({ text: 'Оформление из .json загружено.' });
      } else if (action === 'archive-import') {
        edit(await readArchiveFile(file));
        setRevision(value => value + 1);
        setFileMessage({ text: 'Архив .kjvtheme загружен.' });
      } else {
        downloadFile(await makeThemeArchive(theme, images), theme.name, '.kjvtheme');
        setFileMessage({ text: 'Тема .kjvtheme готова.' });
      }
    } catch (error) {
      setFileMessage({ text: `Не удалось обработать файл. ${error.message}`, error: true });
    } finally { actionInProgress.current = false; setPending(''); }
  }

  async function addImage(slot, file) {
    if (actionInProgress.current) return;
    actionInProgress.current = true;
    setPending(slot);
    setImageMessage('');
    try {
      const blob = await readImageFile(file);
      edit(current => ({ ...current, images: { ...current.images, [slot]: blob } }));
    } catch (error) { setImageMessage(error.message); }
    finally { actionInProgress.current = false; setPending(''); }
  }

  function removeImage(slot) {
    edit(current => {
      const assets = { ...current.images };
      delete assets[slot];
      return { ...current, images: assets };
    });
    setImageMessage('');
  }

  function resetTheme() {
    if (actionInProgress.current) return;
    resetDraft();
    setTab('colors');
    setGroupId('base');
    setToken('paper');
    setScene('reader');
    setFocus(null);
    setPane('editor');
    setImageMessage('');
    setFileMessage(null);
    setRevision(value => value + 1);
    resetDialog.current.close();
  }

  return (
    <>
      <header className="studio-header">
        <div className="studio-header-inner">
          <div className="studio-brand"><img src={import.meta.env.BASE_URL + 'mark.svg'} alt="" width="42" height="42" /><span>KJV Theme Studio</span></div>
          <div className="header-actions">
            <span className="draft-status" data-status={draftStatus} role="status">{draftStatus === 'saved' && <Check size={15} />}{draftLabels[draftStatus]}</span>
            <a className="header-link" href="#theme-files" onClick={() => setPane('editor')}><FolderOpen size={17} /> <span>Файлы</span><ArrowDown size={14} className="header-arrow" /></a>
          </div>
        </div>
      </header>
      <main className="studio-main">
        <div className="studio-heading">
          <h1>Редактор тем</h1>
          <button type="button" className="soft-button reset-trigger" aria-label="Сбросить тему" title="Начать заново" aria-haspopup="dialog"
            disabled={Boolean(pending)} onClick={() => {
              resetDialog.current.showModal();
              cancelReset.current.focus();
            }}><RotateCcw size={17} /> Сбросить</button>
        </div>
        <div className="mobile-pane-toggle" role="group" aria-label="Область редактора">
          <button type="button" aria-pressed={pane === 'editor'} onClick={() => showPane('editor')}>Редактор</button>
          <button type="button" aria-pressed={pane === 'preview'} onClick={() => showPane('preview')}>Предпросмотр</button>
        </div>
        <div className="workspace" ref={workspace} data-pane={pane}>
          <div className="editor-column">
            <section className="editor-panel" aria-label="Параметры темы">
              <div className="identity-fields">
                <label><span className="field-label">Название темы</span><input ref={nameInput} value={theme.name} maxLength={120} required onChange={event => changeTheme({ name: event.target.value })} /></label>
                <label><span className="field-label">Автор <small>необязательно</small></span><input value={theme.author ?? ''} maxLength={120} placeholder="Имя автора" onChange={event => changeTheme({ author: event.target.value })} /></label>
              </div>
              <div className="editor-tabs" role="group" aria-label="Параметры оформления">
                {editorTabs.map(([value, label]) => (
                  <button type="button" key={value} aria-pressed={tab === value} onClick={() => openTab(value)}>{label}</button>
                ))}
              </div>
              <div className="editor-content">
                {tab === 'colors' && (
                  <>
                    <BasePicker value={theme.baseTheme} onChange={baseTheme => {
                      changeTheme({ baseTheme });
                      setRevision(value => value + 1);
                    }} />
                    <ColorEditor revision={revision} token={token} value={palette[token]} group={group}
                      inherited={!Object.hasOwn(theme.colors, token)} fromBase={fallbackColors[token]}
                      onChange={value => {
                        if (focus?.id !== token) selectToken(token);
                        changeField('colors', token, value);
                      }}
                      onReset={() => changeField('colors', token, undefined)}
                      onSelect={selectToken}
                      onGroupChange={value => { setGroupId(value); selectToken(colorGroups.find(item => item.id === value).tokens[0]); }}
                      palette={palette} overrides={theme.colors} />
                  </>
                )}
                {tab === 'fonts' && <FontFields values={theme.fonts}
                  onFocus={(role, label) => showSpot('reader', 'font-' + role, label)}
                  onChange={(role, value) => changeField('fonts', role, value)} />}
                {tab === 'reading' && <ReadingFields values={theme.reading}
                  onFocus={(id, label) => showSpot('reader', id, label)}
                  onChange={(key, value) => changeField('reading', key, value)} />}
                {tab === 'images' && <ImageFields urls={urls} pending={pending} message={imageMessage}
                  onFocus={(slot, label) => showSpot('reader', 'image-' + slot, label)} onFile={addImage} onRemove={removeImage} />}
              </div>
            </section>
            <FileDeck busy={Boolean(pending)} message={fileMessage} onAction={handleFile} />
          </div>
          <Preview device={device} onDevice={setDevice} scene={scene} focus={focus} onOverview={() => setFocus(null)}
            theme={theme} palette={palette} urls={urls} />
        </div>
      </main>
      <dialog className="reset-dialog" ref={resetDialog} aria-labelledby="reset-title" aria-describedby="reset-description">
        <h2 id="reset-title">Начать заново?</h2>
        <p id="reset-description">Сбросятся название, имя автора, настройки оформления и изображения текущей темы.</p>
        <div className="dialog-actions">
          <button type="button" className="soft-button" ref={cancelReset} onClick={() => resetDialog.current.close()}>Отмена</button>
          <button type="button" className="primary-button" onClick={resetTheme}>Сбросить тему</button>
        </div>
      </dialog>
    </>
  );
}

createRoot(document.getElementById('root')).render(<Studio />);
