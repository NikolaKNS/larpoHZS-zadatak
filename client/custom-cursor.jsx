import { useEffect, useRef } from 'react';

const INTERACTIVE =
  'a, button, summary, label, input, textarea, select, [role="button"], [data-cursor]';

function Hand({ closed }) {
  return (
    <svg viewBox="0 0 32 32" aria-hidden="true">
      {closed ? (
        <path
          fill="none"
          stroke="currentColor"
          strokeWidth="2.2"
          strokeLinecap="round"
          strokeLinejoin="round"
          d="M10.2 16.2c.2-1.3 1.4-2 2.4-1.6M12.4 15.2c.2-1.4 1.5-2.2 2.6-1.6M15.2 15.4c.3-1.4 1.6-2.1 2.6-1.4M18.2 16c.5-1.2 1.8-1.7 2.8-.8.7.6 1 1.6.8 2.6M9.2 17.2v2.2c0 3.6 2.8 6.2 6.6 6.4h1.4c3.4-.2 5.8-2.6 5.8-5.8v-2.2"
        />
      ) : (
        <path
          fill="none"
          stroke="currentColor"
          strokeWidth="2.15"
          strokeLinecap="round"
          strokeLinejoin="round"
          d="M11 16.2V8.6a1.55 1.55 0 0 1 3.1 0V15M14.1 15V6.6a1.55 1.55 0 0 1 3.1 0V15M17.2 14.6V8.2a1.55 1.55 0 0 1 3.1 0V16.2M20.3 16.4v-4.2a1.55 1.55 0 0 1 3.1 0v5.2c0 4.6-2.6 8-7.4 8.2h-1.2C10.2 25.6 8 22.2 8 18.2v-4.4a1.55 1.55 0 0 1 3.1 0v2.4"
        />
      )}
    </svg>
  );
}

export function CustomCursor() {
  const dotRef = useRef(null);
  const ringRef = useRef(null);
  const openRef = useRef(null);
  const shutRef = useRef(null);

  useEffect(() => {
    const fine = window.matchMedia('(pointer: fine)');
    const coarse = window.matchMedia('(pointer: coarse)');
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
    const dot = dotRef.current;
    const ring = ringRef.current;
    const open = openRef.current;
    const shut = shutRef.current;
    if (!dot || !ring || !open || !shut) return undefined;
    if (!fine.matches || coarse.matches || reduce.matches) return undefined;

    const root = document.documentElement;
    let x = 0;
    let y = 0;
    let rx = 0;
    let ry = 0;
    let rw = 28;
    let rh = 28;
    let rr = 14;
    let tx = 0;
    let ty = 0;
    let tw = 28;
    let th = 28;
    let tr = 14;
    let down = false;
    let seen = false;
    let grab = false;
    let hover = null;
    let frame = 0;
    let alive = true;

    function freeBox() {
      const size = down ? 16 : grab ? 34 : 28;
      return { x: x - size / 2, y: y - size / 2, w: size, h: size, r: size / 2 };
    }

    function radiusOf(el, rect) {
      const raw = getComputedStyle(el).borderTopLeftRadius || '0';
      const minSide = Math.min(rect.width, rect.height);
      if (raw.endsWith('%')) return Math.min(minSide / 2, (parseFloat(raw) / 100) * minSide);
      return Math.min(parseFloat(raw) || 0, minSide / 2);
    }

    function place(next) {
      tx = next.x;
      ty = next.y;
      tw = next.w;
      th = next.h;
      tr = next.r;
    }

    function look(target) {
      const el = target instanceof Element ? target.closest(INTERACTIVE) : null;
      const mode = el?.getAttribute('data-cursor');
      grab = mode === 'grab';
      hover = grab ? null : el;
      if (!hover) {
        place(freeBox());
        return;
      }
      const rect = hover.getBoundingClientRect();
      const shrink = down ? 0.94 : 1;
      const w = Math.max(8, rect.width * shrink);
      const h = Math.max(8, rect.height * shrink);
      place({
        x: rect.left + (rect.width - w) / 2,
        y: rect.top + (rect.height - h) / 2,
        w,
        h,
        r: radiusOf(hover, rect) * shrink,
      });
    }

    function showHands() {
      open.classList.toggle('is-on', grab && !down);
      shut.classList.toggle('is-on', grab && down);
      dot.style.opacity = seen && !grab ? '1' : '0';
    }

    function onMove(e) {
      if (e.pointerType === 'touch') {
        stop();
        return;
      }
      x = e.clientX;
      y = e.clientY;
      if (!seen) {
        seen = true;
        const box = freeBox();
        rx = box.x;
        ry = box.y;
        rw = box.w;
        rh = box.h;
        rr = box.r;
        root.classList.add('has-cursor');
        ring.style.opacity = '1';
      }
      look(e.target);
      showHands();
    }

    function onDown(e) {
      if (e.pointerType === 'touch') {
        stop();
        return;
      }
      down = true;
      look(e.target);
      showHands();
    }

    function onUp(e) {
      down = false;
      look(e.target);
      showHands();
    }

    function hide() {
      seen = false;
      grab = false;
      hover = null;
      root.classList.remove('has-cursor');
      dot.style.opacity = '0';
      ring.style.opacity = '0';
      open.classList.remove('is-on');
      shut.classList.remove('is-on');
    }

    function onOut(e) {
      if (!e.relatedTarget) hide();
    }

    function onScroll() {
      if (hover?.isConnected) look(hover);
    }

    function tick() {
      if (!alive) return;
      frame = requestAnimationFrame(tick);
      if (!seen) return;
      const k = 0.22;
      rx += (tx - rx) * k;
      ry += (ty - ry) * k;
      rw += (tw - rw) * k;
      rh += (th - rh) * k;
      rr += (tr - rr) * k;
      dot.style.transform = `translate3d(${x}px, ${y}px, 0) translate(-50%, -50%)`;
      ring.style.transform = `translate3d(${rx}px, ${ry}px, 0)`;
      ring.style.width = `${rw}px`;
      ring.style.height = `${rh}px`;
      ring.style.borderRadius = `${rr}px`;
      const hand = `translate3d(${x}px, ${y}px, 0) translate(-22%, -12%)`;
      open.style.transform = hand;
      shut.style.transform = hand;
    }

    function stop() {
      if (!alive) return;
      alive = false;
      hide();
      cancelAnimationFrame(frame);
      document.removeEventListener('pointermove', onMove);
      document.removeEventListener('pointerdown', onDown);
      document.removeEventListener('pointerup', onUp);
      document.removeEventListener('pointerout', onOut);
      window.removeEventListener('scroll', onScroll, true);
      fine.removeEventListener('change', onMedia);
      coarse.removeEventListener('change', onMedia);
      reduce.removeEventListener('change', onMedia);
    }

    function onMedia() {
      if (!fine.matches || coarse.matches || reduce.matches) stop();
    }

    document.addEventListener('pointermove', onMove, { passive: true });
    document.addEventListener('pointerdown', onDown);
    document.addEventListener('pointerup', onUp);
    document.addEventListener('pointerout', onOut);
    window.addEventListener('scroll', onScroll, true);
    fine.addEventListener('change', onMedia);
    coarse.addEventListener('change', onMedia);
    reduce.addEventListener('change', onMedia);
    frame = requestAnimationFrame(tick);
    return stop;
  }, []);

  return (
    <div className="cursor-layer" aria-hidden="true">
      <div className="cursor-ring" ref={ringRef} />
      <div className="cursor-dot" ref={dotRef} />
      <div className="cursor-hand" ref={openRef}>
        <Hand />
      </div>
      <div className="cursor-hand" ref={shutRef}>
        <Hand closed />
      </div>
    </div>
  );
}
