import { useEffect, useRef } from 'react';

function slideDuration(speed, stretch) {
  return Math.max(140, Math.round((stretch / Math.max(speed, 1)) * 500));
}

export default function SquishSwitch({
  checked,
  onChange,
  label,
  trackColor = '#27272a',
  trackOnColor = '#f5f5f5',
  width = 76,
  height = 38,
  radius = 19,
  speed = 50,
  stretch = 36,
  hoverScale = 1.035,
  colorDuration = 320,
}) {
  const pad = Math.max(2, Math.round(height * 0.1));
  const rest = height - pad * 2;
  const travel = Math.max(0, width - rest - pad * 2);
  const duration = slideDuration(speed, stretch);
  const thumb = useRef(null);
  const ready = useRef(false);

  useEffect(() => {
    const node = thumb.current;
    if (!node) return undefined;
    const target = checked ? travel : 0;
    const reduced =
      typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (!ready.current || reduced) {
      ready.current = true;
      node.style.width = rest + 'px';
      node.style.transform = 'translateX(' + target + 'px)';
      return undefined;
    }
    const from = checked ? 0 : travel;
    const start = performance.now();
    let frame = 0;
    const tick = (now) => {
      const t = Math.min(1, (now - start) / duration);
      const ease = t < 0.5 ? 2 * t * t : 1 - ((-2 * t + 2) ** 2) / 2;
      const squish = Math.sin(Math.PI * t);
      const wide = Math.min(width - pad * 2, rest + stretch * squish);
      const room = Math.max(0, width - wide - pad * 2);
      const x = Math.max(0, Math.min(room, from + (target - from) * ease));
      node.style.width = wide + 'px';
      node.style.transform = 'translateX(' + x + 'px)';
      if (t < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [checked, duration, pad, rest, stretch, travel, width]);

  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      className="squish-switch"
      onClick={() => onChange(!checked)}
      style={{
        width,
        height,
        minHeight: height,
        borderRadius: radius,
        background: checked ? trackOnColor : trackColor,
        transition: 'background-color ' + colorDuration + 'ms ease, transform 160ms ease',
        ['--squish-hover']: hoverScale,
      }}
    >
      <span
        ref={thumb}
        className="squish-thumb"
        aria-hidden="true"
        style={{
          width: rest,
          height: rest,
          top: pad,
          left: pad,
          borderRadius: radius,
          background: checked ? '#1b1929' : '#f4f2f8',
          transition: 'background-color ' + colorDuration + 'ms ease',
        }}
      />
    </button>
  );
}
