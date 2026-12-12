// lamp.jsx — engraving-style oil/brass lamp with pull cord physics
const { clamp } = window._util;

function Lamp({ on, onToggle }) {
  const lang = window.useLang();
  const [cordY, setCordY] = React.useState(0);
  const [pulling, setPulling] = React.useState(false);
  const [wiggle, setWiggle] = React.useState(0); // gentle attract-animation amplitude when lamp off
  const startRef = React.useRef({ y: 0, cordY: 0, t: 0, moved: false });

  React.useEffect(() => {
    const onMove = (e) => {
      if (!pulling) return;
      const dy = e.clientY - startRef.current.y;
      if (Math.abs(dy) > 4) startRef.current.moved = true;
      // more responsive: dy/55 means a small drag already lights the lamp
      setCordY(clamp(startRef.current.cordY + dy / 55, 0, 1));
    };
    const onUp = (e) => {
      if (!pulling) return;
      setPulling(false);
      const dt = performance.now() - startRef.current.t;
      const moved = startRef.current.moved;
      // tap-to-toggle: a short interaction with little movement counts as a click
      const isTap = !moved && dt < 350;
      // lowered threshold: 40% pull already toggles
      if (isTap || cordY > 0.4) onToggle();
      let from = isTap ? 0.55 : cordY; // tap shows a quick yank-down animation
      const start = performance.now();
      const a = (t) => {
        const k = Math.min(1, (t - start) / 320);
        const ease = 1 - Math.pow(1 - k, 3);
        const overshoot = Math.sin(k * Math.PI * 2) * 0.08 * (1 - k);
        setCordY(from * (1 - ease) + overshoot);
        if (k < 1) requestAnimationFrame(a);
        else setCordY(0);
      };
      requestAnimationFrame(a);
    };
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    return () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
    };
  }, [pulling, cordY, onToggle]);

  // Attract animation: while lamp is off and user hasn't interacted, gently wiggle the cord
  // every 4s, up to 3 times — enough to draw the eye, not enough to feel busy.
  React.useEffect(() => {
    if (on || pulling) return;
    let count = 0;
    let raf;
    const tick = () => {
      if (count >= 3) return;
      count++;
      const start = performance.now();
      const dur = 900;
      const step = (t) => {
        const k = Math.min(1, (t - start) / dur);
        // damped sine: amplitude ~0.18 → 0
        const amp = 0.18 * (1 - k);
        setWiggle(Math.sin(k * Math.PI * 4) * amp);
        if (k < 1) raf = requestAnimationFrame(step);
        else { setWiggle(0); setTimeout(tick, 2000); }
      };
      raf = requestAnimationFrame(step);
    };
    const t = setTimeout(tick, 2000);
    return () => { clearTimeout(t); cancelAnimationFrame(raf); setWiggle(0); };
  }, [on, pulling]);

  const onDown = (e) => {
    e.preventDefault();
    // Lock the pointer to this element so move events keep firing even after
    // the cursor leaves the (small) hit area — without this, drags drop the moment
    // the user moves more than a few px below the original press point.
    try { e.currentTarget.setPointerCapture(e.pointerId); } catch (_) {}
    startRef.current = { y: e.clientY, cordY, t: performance.now(), moved: false };
    setPulling(true);
  };

  // visual pull = active drag + idle wiggle (only when off & not pulling).
  // Clamp to ≥0 so the cord never floats upward (un-physical).
  const pull = Math.max(0, (cordY + (on || pulling ? 0 : wiggle))) * 50;
  const ink = '#2e1e10';

  return (
    <div className="lamp-holder">
      <svg viewBox="0 0 200 340">
        <defs>
          <filter id="lampSoft" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="9"/></filter>
          <filter id="lampSoftS" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="1.6"/></filter>
          <linearGradient id="lampBell" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="rgb(255,214,140)" stopOpacity=".5"/>
            <stop offset=".45" stopColor="rgb(255,214,140)" stopOpacity=".16"/>
            <stop offset="1" stopColor="rgb(255,214,140)" stopOpacity=".06"/>
          </linearGradient>
        </defs>

        {/* ===== light (behind the line art, lit only): soft bell of light opening down from the
             shade mouth, a faint spill above the shade and a small warm pool on the desk.
             No rays, no star flare. ===== */}
        <g className="lamp-light" style={{ opacity: on ? 1 : 0 }}>
          <path d="M 26 150 L 174 150 L 206 328 L -6 328 Z" fill="url(#lampBell)" filter="url(#lampSoft)"/>
          <ellipse cx="100" cy="20" rx="44" ry="8" fill="rgb(255,214,140)" opacity=".12" filter="url(#lampSoft)"/>
          <ellipse cx="100" cy="330" rx="84" ry="8" fill="rgb(255,206,128)" opacity=".38" filter="url(#lampSoft)"/>
        </g>
        {/* contact shadow: grounds the base on the desk line (a touch darker when lit) */}
        <ellipse className="lamp-contact" cx="100" cy="329.5" rx="47" ry="2.6" fill="#3a2614"
                 opacity={on ? .38 : .28} filter="url(#lampSoftS)"/>

        {/* ===== lamp body: redrawn in the game-console engraving style.
             Two pixel-aligned images (lamp-on = lamp-off + warm lining and a lightened shade,
             composited from the same pixels), cross-faded so the body never shifts.
             Desk-lamp proportions (Jane 12-11: 「台灯高了 桌子上没这么高的」): about 1.4× the
             game console's height. Base bottom sits on the desk line (y=330). ===== */}
        <image className="lamp-img" href="assets/desk/lamp-off.webp"
               x="16" y="20" width="168" height="310" preserveAspectRatio="xMidYMax meet"
               style={{ opacity: on ? 0 : 1 }}/>
        <image className="lamp-img" href="assets/desk/lamp-on.webp"
               x="16" y="20" width="168" height="310" preserveAspectRatio="xMidYMax meet"
               style={{ opacity: on ? 1 : 0 }}/>

        {/* ===== pull cord ===== */}
        {/* the chain leaves the socket switch inside the shade, runs out under the rim and hangs
             beside the column, just clear of the base; the olive bob sits inside the .pull-cord hit area */}
        <line x1="113" y1="142" x2="140" y2="152" stroke="#6b5034" strokeWidth="1.4" strokeLinecap="round"/>
        <g transform={`translate(140, 152)`}>
          {/* no wobble filter here: a perfectly vertical line has a zero-width bbox, so the filter
               region collapses and the line was never painted (only the beads showed) */}
          <line x1="0" y1="0" x2="0" y2={84 + pull} stroke={ink} strokeWidth="1.1"/>
          {/* beads */}
          {Array.from({ length: 8 }).map((_, i) => (
            <circle key={i} cx="0"
                    cy={8 + i * 9.5 + pull * (i / 8)}
                    r="1.35" fill="#6b5034" stroke={ink} strokeWidth=".8"/>
          ))}
          {/* olive-shaped turned bob, like the lamp's own turned parts */}
          <g transform={`translate(0, ${84 + pull})`} filter="url(#wobble)">
            <circle cx="0" cy="1.5" r="2" fill="#ece2c8" stroke={ink} strokeWidth="1"/>
            <ellipse cx="0" cy="13.5" rx="5" ry="10" fill="#ece2c8" stroke={ink} strokeWidth="1.2"/>
            <path d="M -4.2 9 Q 0 10.5 4.2 9" fill="none" stroke={ink} strokeWidth=".8"/>
            <path d="M -4.2 18 Q 0 19.5 4.2 18" fill="none" stroke={ink} strokeWidth=".8"/>
            <path d="M 2.3 6.5 Q 3.6 13.5 2.3 21" fill="none" stroke={ink} strokeWidth=".5" opacity=".6"/>
          </g>
        </g>
      </svg>
      <div className="pull-cord"
           onPointerDown={onDown}
           aria-label={window.T.cordAria[lang]}
           role="button"/>
      {!on && (
        <div className="cord-hint" aria-hidden="true">
          <span className="cord-hint-arrow">←</span>
          <span className="cord-hint-text">{window.T.cordHint[lang]}</span>
        </div>
      )}
    </div>
  );
}

window.Lamp = Lamp;
