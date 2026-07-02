window.render = function render(ctx, w, h, cameraX) {
  ctx.imageSmoothingEnabled = false;

  // Background
  ctx.fillStyle = (window.GAME && window.GAME.bgColor) ? window.GAME.bgColor : '#070b14';
  ctx.fillRect(0, 0, w, h);

  // Platforms
  for (const p of window.World.platforms) {
    const sx = Math.floor(p.x - cameraX);
    if (sx + p.w < -200 || sx > w + 200) continue;

    ctx.fillStyle = 'rgba(0,255,220,0.35)';
    ctx.fillRect(sx, p.y, p.w, 2);

    ctx.fillStyle = '#141c34';
    ctx.fillRect(sx, p.y + 2, p.w, p.h - 2);
  }

  // Player
  const P = window.Player;
  const px = Math.floor(P.x - cameraX);
  const py = Math.floor(P.y);

  const sheet = window.Assets && window.Assets.sheet;
  const anim = window.Anim || { state: 'idle' };

  const FRAME_W = 96;
  const FRAME_H = 96;
  const FRAME_INDEX = { idle: 0, charge: 1, jump: 2, fall: 3, land: 4 };

  if (sheet && sheet.complete) {
    const idx = FRAME_INDEX[anim.state] ?? 0;
    ctx.drawImage(sheet, idx * FRAME_W, 0, FRAME_W, FRAME_H, px, py, P.w, P.h);
  } else {
    ctx.fillStyle = '#f6d86b';
    window.Utils.roundRect(ctx, px, py, P.w, P.h, 10);
  }

  // Charge bar
  if (P.onGround) {
    const MAX_CHARGE = window.GAME?.MAX_CHARGE ?? 1.25;
    const pct = Math.max(0, Math.min(1, P.charge / MAX_CHARGE));

    const barW = Math.min(360, w * 0.66);
    const barH = 14;
    const bx = Math.floor((w - barW) / 2);
    const by = Math.floor(h - 122);

    ctx.fillStyle = 'rgba(255,255,255,0.10)';
    window.Utils.roundRect(ctx, bx, by, barW, barH, 8);

    const hue = 120 - (120 * pct);
    ctx.fillStyle = `hsla(${hue}, 95%, 55%, 0.55)`;
    window.Utils.roundRect(ctx, bx, by, Math.floor(barW * pct), barH, 8);

    if (P.charging) {
      ctx.fillStyle = 'rgba(255,255,255,0.10)';
      window.Utils.roundRect(ctx, bx, by, Math.floor(barW * pct), barH, 8);
    }
  }
};
