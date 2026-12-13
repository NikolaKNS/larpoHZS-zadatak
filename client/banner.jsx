import { useRef, useState } from 'react';
import { BANNER_PRESETS, DEFAULT_BANNER } from '../banners.js';
import { compressBanner } from './photo';
import { Avatar, Icon, PhotoControls, useApp } from './ui';

export function shownBanner(banner) {
  if (typeof banner === 'string' && (banner.startsWith('data:image/') || banner.startsWith('preset:'))) {
    return banner;
  }
  return DEFAULT_BANNER;
}

export function ProfileHeader({ name, photo, banner, headline, allowPhoto = false, extra = null }) {
  const { run } = useApp();
  const input = useRef(null);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState('');
  const chosen = shownBanner(banner);
  const custom = chosen.startsWith('data:');
  const preset = custom ? '' : chosen.slice('preset:'.length);
  async function onFile(event) {
    const file = event.target.files && event.target.files[0];
    event.target.value = '';
    if (!file) return;
    setPending(true);
    setError('');
    try {
      const next = await compressBanner(file);
      await run({ action: 'profileBanner', banner: next });
    } catch (err) {
      setError(err.message || 'Naslovna slika nije sačuvana.');
    }
    setPending(false);
  }
  return (
    <div className="cover">
      <div className={'cover-art' + (custom ? ' is-photo' : ' cover-' + preset)}>
        {custom ? <img alt="" src={chosen} /> : null}
        <div className="cover-tools">
          <button type="button" className="secondary" disabled={pending} onClick={() => input.current?.click()}>
            <Icon name="edit" />
            Naslovna
          </button>
          {custom ? (
            <button
              type="button"
              className="secondary"
              disabled={pending}
              onClick={() => run({ action: 'profileBanner', banner: '' })}
            >
              Podrazumevana
            </button>
          ) : null}
        </div>
        <input
          ref={input}
          className="photo-file"
          type="file"
          accept="image/jpeg,image/png,image/webp,image/gif"
          onChange={onFile}
        />
      </div>
      <div className="cover-body">
        <Avatar name={name} photo={photo} large />
        <div className="cover-copy stack">
          <div className="between">
            <h2>{name}</h2>
            {extra}
          </div>
          {headline ? <p className="cover-headline">{headline}</p> : null}
          {allowPhoto ? <PhotoControls photo={photo} /> : null}
          <div className="cover-presets" role="listbox" aria-label="Uzorci naslovne slike">
            {BANNER_PRESETS.map((item) => (
              <button
                key={item.id}
                type="button"
                role="option"
                aria-selected={preset === item.id}
                aria-label={'Uzorak ' + item.label}
                className={'cover-swatch cover-' + item.id + (preset === item.id ? ' is-on' : '')}
                onClick={() => run({ action: 'profileBanner', banner: 'preset:' + item.id })}
              />
            ))}
          </div>
          {error ? (
            <p className="notice" role="alert">
              {error}
            </p>
          ) : null}
        </div>
      </div>
    </div>
  );
}
