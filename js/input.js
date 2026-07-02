window.setupInput = function setupInput() {
  const btn = document.getElementById('button');

  const MAX_CHARGE = 1.25;
  const MIN_CHARGE = 0.04;

  const JUMPS = {
    1: { vy: -720,  vx: 220 },
    2: { vy: -1040, vx: 420 },
    3: { vy: -1400, vx: 700 },
    4: { vy: -1800, vx: 1050 },
    5: { vy: -2200, vx: 1450 },
    mega: { vy: -2500, vx: 1750 },
    over: { vy: -520, vx: 120 },
  };

  function chargeToJump(pct) {
    if (pct >= 1.0) return JUMPS.over;
    if (pct >= 0.96) return JUMPS.mega;
    if (pct <= 0.20) return JUMPS[1];
    if (pct <= 0.40) return JUMPS[2];
    if (pct <= 0.60) return JUMPS[3];
    if (pct <= 0.80) return JUMPS[4];
    return JUMPS[5];
  }

  const start = () => {
    const P = window.Player;
    if (!P.onGround) return;
    P.charging = true;
  };

  const end = () => {
    const P = window.Player;
    if (!P.charging) return;

    const c = Math.max(MIN_CHARGE, Math.min(MAX_CHARGE, P.charge));
    const pct = c / MAX_CHARGE;
    const j = chargeToJump(pct);

    P.vy = j.vy;
    P.vx = j.vx;

    P.charge = 0;
    P.charging = false;
    P.onGround = false;
  };

  btn.addEventListener('pointerdown', (e) => { e.preventDefault(); start(); }, { passive:false });
  btn.addEventListener('pointerup', (e) => { e.preventDefault(); end(); }, { passive:false });
  btn.addEventListener('pointercancel', (e) => { e.preventDefault(); end(); }, { passive:false });

  window.addEventListener('keydown', (e) => { if (e.code === 'Space') { e.preventDefault(); start(); } }, { passive:false });
  window.addEventListener('keyup', (e) => { if (e.code === 'Space') { e.preventDefault(); end(); } }, { passive:false });
};
