import { useEffect, useRef, useState } from 'react';
import { HugeiconsIcon } from '@hugeicons/react';

function useNarrow() {
  const [narrow, setNarrow] = useState(false);
  useEffect(() => {
    const query = window.matchMedia('(max-width: 720px)');
    const apply = () => setNarrow(query.matches);
    apply();
    query.addEventListener('change', apply);
    return () => query.removeEventListener('change', apply);
  }, []);
  return narrow;
}

function GlassTile({ item, index, settings }) {
  const plateRef = useRef(null);
  const reduce = useRef(false);
  useEffect(() => {
    reduce.current = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  }, []);

  function shift(event) {
    const plate = plateRef.current;
    if (!plate || reduce.current || settings.plate !== 'tilt') return;
    const rect = event.currentTarget.getBoundingClientRect();
    const reach = settings.parallax * 18 * settings.spread;
    const x = ((event.clientX - rect.left) / rect.width - 0.5) * reach;
    const y = ((event.clientY - rect.top) / rect.height - 0.5) * reach;
    plate.style.translate = x.toFixed(1) + 'px ' + y.toFixed(1) + 'px';
  }

  function reset() {
    if (plateRef.current) plateRef.current.style.translate = '0 0';
  }

  const Tag = item.href ? 'a' : 'button';
  return (
    <Tag
      className={
        'glass-item' +
        (settings.hover === 'press' ? ' is-press' : '') +
        (settings.intro ? ' is-intro' : '')
      }
      style={{ '--i': index, '--c': item.color }}
      href={item.href}
      type={item.href ? undefined : 'button'}
      onClick={item.onClick}
      onPointerMove={shift}
      onPointerLeave={reset}
    >
      <span ref={plateRef} className={'glass-plate' + (settings.plate === 'tilt' ? ' is-tilt' : '')} />
      <span className="glass-tile">
        <span className="glass-shine" />
        {settings.dispersion > 0 && <span className="glass-disperse" aria-hidden="true" />}
        <span className="glass-icon">
          <HugeiconsIcon icon={item.icon} size={Math.round(settings.size * 0.36)} color={settings.iconColor} />
        </span>
      </span>
      <span className={'glass-label' + (settings.labels === 'hover' ? ' is-hover' : '')}>{item.label}</span>
    </Tag>
  );
}

export function GlassIcons({
  items,
  size = 82,
  gap = 66,
  columns = 3,
  roundness = 0.6,
  refraction = 0.8,
  bevel = 0.6,
  dispersion = 0,
  frost = 0.2,
  shine = 0.85,
  tint = '#dfdfdf',
  tintOpacity = 0.2,
  iconColor = '#ffffff',
  plate = 'tilt',
  tilt = 30,
  spread = 0.5,
  hover = 'press',
  parallax = 1,
  labels = 'hover',
  intro = true,
  theme = 'dark',
}) {
  const narrow = useNarrow();
  const usedSize = narrow ? Math.min(size, 62) : size;
  const usedGap = narrow ? Math.min(gap, 30) : gap;
  const settings = {
    size: usedSize,
    plate,
    hover,
    parallax,
    spread,
    labels,
    intro,
    iconColor,
    dispersion,
  };
  return (
    <div
      className={'glass-icons' + (theme === 'dark' ? ' is-dark' : '') + (intro ? ' is-intro' : '')}
      style={{
        '--size': usedSize + 'px',
        '--gap': usedGap + 'px',
        '--cols': columns,
        '--round': roundness,
        '--refract': refraction,
        '--bevel': bevel,
        '--disperse': dispersion,
        '--frost': frost,
        '--shine': shine,
        '--tint': tint,
        '--tint-a': tintOpacity,
        '--icon': iconColor,
        '--tilt': tilt + 'deg',
        '--spread': spread,
      }}
    >
      {items.map((item, index) => (
        <GlassTile key={item.label} item={item} index={index} settings={settings} />
      ))}
    </div>
  );
}
