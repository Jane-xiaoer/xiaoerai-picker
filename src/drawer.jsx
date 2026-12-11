// drawer.jsx — engraved drawer front (closed) and top-down interior (open)
function DrawerClosed({ onOpen, disabled }) {
  const lang = window.useLang();
  const [waking, setWaking] = React.useState(false);

  // When the lamp turns on (disabled flips false), nudge the drawer 4 times in tight
  // succession — Jane wants the cue to feel *紧凑* and obvious, not casual.
  React.useEffect(() => {
    if (disabled) return;
    let count = 0;
    let nudgeTimer;
    let gapTimer;
    const run = () => {
      if (count >= 4) return;
      setWaking(true);
      nudgeTimer = setTimeout(() => {
        setWaking(false);
        count++;
        gapTimer = setTimeout(run, 350); // short gap → tight rhythm
      }, 720); // matches drawerNudge animation duration below
    };
    const start = setTimeout(run, 600);
    return () => {
      clearTimeout(start); clearTimeout(nudgeTimer); clearTimeout(gapTimer);
      setWaking(false);
    };
  }, [disabled]);

  return (
    <div className={`drawer-closed ${waking ? 'waking' : ''}`}
         onClick={() => !disabled && onOpen()}>
      <svg className="drawer-front" viewBox="0 0 620 140">
        {/* drawer front: redrawn in the game-console engraving style (assets/desk/drawer-front.webp,
            plain grain between the knobs and the plate widened to fit the old 620×140 box) */}
        <image href="assets/desk/drawer-front.webp" x="0" y="0" width="620" height="140"
               preserveAspectRatio="none"/>
        {/* engraved name plate text "CABINET · N° 1", set on the blank brass oval */}
        <g transform="translate(310, 70)" fontFamily="'Special Elite', monospace" fill="#2e1e10"
           textAnchor="middle" opacity=".88">
          <text x="0" y="-2" fontSize="9" letterSpacing="2.2">CABINET</text>
          <text x="0" y="10" fontSize="8" letterSpacing="1.6">· N° 1 ·</text>
        </g>
      </svg>
      {!disabled && (
        <div className="drawer-hint" aria-hidden="true">
          <span className="drawer-hint-text">{window.T.drawerHint[lang]}</span>
          <span className="drawer-hint-arrow">↑</span>
        </div>
      )}
    </div>
  );
}

// Drawer interior (top-down view). Rendered as a single SVG that frames the whole overlay.
function DrawerOverlay({ open, dimmed, children }) {
  return (
    <div className={`drawer-overlay ${open ? 'open' : ''} ${dimmed ? 'dimmed' : ''}`}>
      <div className="drawer-box">
        {/* interior redrawn in the game-console engraving style. The overlay box stretches
            (1100×680 on desktop, ~343×680 on phones), so the art is laid out as stretchable layers:
            a 9-slice frame + lining (border-image), wood-plank dividers, numerals in the lining. */}
        <div className="dw-art" aria-hidden="true"/>
        <div className="dw-weave" aria-hidden="true"/>
        <div className="dw-plank dw-plank-v" aria-hidden="true"/>
        <div className="dw-plank dw-plank-h" aria-hidden="true"/>
        {['I', 'II', 'III', 'IV'].map((n, i) => (
          <span key={n} className={`dw-num dw-num-${i + 1}`} aria-hidden="true">{n}</span>
        ))}
        <svg className="drawer-svg" viewBox="0 0 1100 680" preserveAspectRatio="none">
          {/* warm light spill from above (since lamp is lit) */}
          <ellipse cx="550" cy="120" rx="520" ry="220"
                   fill="hsla(var(--lamp-hue), 60%, 68%, calc(.3 * var(--lamp-intensity)))"
                   opacity=".8"/>
        </svg>
        {children}
      </div>
    </div>
  );
}

window.DrawerClosed = DrawerClosed;
window.DrawerOverlay = DrawerOverlay;
