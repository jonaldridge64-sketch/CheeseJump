(function () {
  const errorEl = document.getElementById('error');
  function showErr(msg) {
    if (!errorEl) return;
    errorEl.hidden = false;
    errorEl.textContent = msg;
  }
  window.addEventListener('error', (e) => showErr(String(e.message || e.error || e)));

  const canvas = document.getElementById('c');
  const ctx = canvas.getContext('2d');

  // Assets
  window.Assets = {};
  const img = new Image();
  img.src = 'assets/cheez_sheet.png';
  img.onload = () => window.Assets.sheet = img;

  // Animation
  window.Anim = { state: 'idle' };
  let landHoldMs = 0;

  // Game constants
  const GRAVITY = 1800;
  const AIR_DRAG = 0.995;
  const GROUND_FRICTION = 0.80;
  const MAX_CHARGE = 1.25;
  window.GAME = { MAX_CHARGE, bgColor: '#070b14' };

  const TARGET_SCREEN_X = 180;

  let cameraX = 0;
  let score = 0;
  let isDead = false;
  let wasAirborne = false;
  let lastScoredPlatformId = null;

  function bgForScore(s) {
    if (s <= 0) return '#070b14';
    if (s <= 25) return '#042940';
    if (s <= 50) return '#005C53';
    if (s <= 75) return '#9FC131';
    if (s <= 100) return '#DBF227';
    return '#D6D58E';
  }

  function setBgFromScore() {
    window.GAME.bgColor = bgForScore(score);
  }


  let currentTierStart = 0;
  let noteTimer = null;

  function tierForScore(s) {
    // Tier size = 25 XP, first tier is 0–25 inclusive
    // After 25, next tier is 26–50, etc.
    const start = (s <= 25) ? 0 : (Math.floor((s - 1) / 25) * 25);
    const end = start + 25;
    const level = (start / 25) + 1;
    return { start, end, level };
  }

  function setXPUI(s, forceNote=false) {
    const bar = document.getElementById('xpBar');
    const note = document.getElementById('xpNote');
    if (!bar || !note) return;

    const tier = tierForScore(s);
    const progress = Math.max(0, Math.min(1, (s - tier.start) / 25));
    bar.style.width = String(Math.round(progress * 1000) / 10) + '%';

    const tierChanged = tier.start !== currentTierStart;
    if (tierChanged) currentTierStart = tier.start;

    if (tierChanged || forceNote) {
      note.textContent = `Level ${tier.level}: ${tier.start}–${tier.end} XP`;
      note.classList.remove('fade');
      if (noteTimer) window.clearTimeout(noteTimer);
      noteTimer = window.setTimeout(() => note.classList.add('fade'), 5000);
    }
  }


  function setScore(n) {
    score = n;
    const el = document.getElementById('jumpScore');
    if (el) el.textContent = String(score);
    setBgFromScore();
    setXPUI(score);
  }

  function resize() {
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
  }
  resize();
  window.addEventListener('resize', resize);

  window.setupInput();
  const deathModal = document.getElementById('deathModal');
  const restartBtn = document.getElementById('restartBtn');
  function showDeath() { if (deathModal) deathModal.hidden = false; }
  function hideDeath() { if (deathModal) deathModal.hidden = true; }
  if (restartBtn) restartBtn.addEventListener('click', () => { hideDeath(); resetRun(); });


  function resetRun() {
    if (typeof hideDeath === 'function') hideDeath();
    isDead = false;
    window.World.reset(canvas.width, canvas.height);
    window.Player.reset(window.World.platforms[0]);
    cameraX = Math.max(0, window.Player.x - TARGET_SCREEN_X);

    lastScoredPlatformId = window.World.platforms[0].id; // start platform doesn't count
    wasAirborne = false;
    landHoldMs = 0;
    window.Anim.state = 'idle';
    isDead = false;
    if (typeof hideDeath === 'function') hideDeath();
    currentTierStart = 0;
    setScore(0);
    setXPUI(0, true);
  }
  resetRun();

  let last = performance.now();

  function loop(t) {
    if (isDead || (typeof deathModal !== 'undefined' && deathModal && !deathModal.hidden)) {
      window.render(ctx, canvas.width, canvas.height, cameraX);
      requestAnimationFrame(loop);
      return;
    }

    const dt = Math.min(0.033, (t - last) / 1000);
    last = t;

    const P = window.Player;
    const W = window.World;

    // Generate platforms ahead (infinite)
    cameraX = Math.max(0, P.x - TARGET_SCREEN_X);
    W.ensureAhead(canvas.width, canvas.height, cameraX, canvas.width);

    // Charge accumulation
    if (P.charging) P.charge = Math.min(MAX_CHARGE, P.charge + dt);

    // Integrate
    P.vy += GRAVITY * dt;
    P.x += P.vx * dt;
    P.y += P.vy * dt;

    // Drag/friction
    if (P.onGround) {
      if (!P.charging) {
        P.vx *= Math.pow(GROUND_FRICTION, dt * 6);
        if (Math.abs(P.vx) < 5) P.vx = 0;
      }
    } else {
      P.vx *= Math.pow(AIR_DRAG, dt * 60);
    }

    const wasOnGround = P.onGround;
    P.onGround = false;
    if (!wasOnGround) wasAirborne = true;

    let landedId = null;
    let justLanded = false;

    // Collision / landing (from above)
    for (const plat of W.platforms) {
      if (plat.x + plat.w < P.x - 300) continue;
      if (plat.x > P.x + 500) break;

      // Middle 50% landing footprint
      const footLeft = P.x + P.w * 0.25;
      const footRight = P.x + P.w * 0.75;
      if (footRight <= plat.x || footLeft >= (plat.x + plat.w)) continue;

      const prevBottom = (P.y - P.vy * dt) + P.h;
      const nextBottom = P.y + P.h;

      if (P.vy >= 0 && prevBottom <= plat.y && nextBottom >= plat.y) {
        P.y = plat.y - P.h;
        P.vy = 0;
        P.onGround = true;
        P.vx *= 0.4;

        landedId = plat.id;
        justLanded = (!wasOnGround);
        break;
      }
    }

    // Platform score
    if (P.onGround && wasAirborne && landedId !== null) {
      if (landedId !== lastScoredPlatformId) {
        setScore(score + 1);
        lastScoredPlatformId = landedId;
      }
      wasAirborne = false;
    }

    // Animation state machine (landing hold 150ms, charge hold)
    if (justLanded) landHoldMs = 150;

    if (landHoldMs > 0) {
      landHoldMs -= dt * 1000;
      window.Anim.state = 'land';
    } else if (P.onGround && P.charging) {
      window.Anim.state = 'charge';
    } else if (!P.onGround) {
      window.Anim.state = (P.vy < 0) ? 'jump' : 'fall';
    } else {
      window.Anim.state = 'idle';
    isDead = false;
    }

    // Death
    if (!isDead && P.y > canvas.height + 260) {
      isDead = true;
      if (typeof showDeath === 'function') showDeath();
    }

    window.render(ctx, canvas.width, canvas.height, cameraX);
    requestAnimationFrame(loop);
  }

  requestAnimationFrame(loop);
})(); 
