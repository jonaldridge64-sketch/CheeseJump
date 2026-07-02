window.Player = {
  x: 140, y: 0,
  w: 96, h: 96,
  vx: 0, vy: 0,
  charge: 0,
  charging: false,
  onGround: true,

  reset(platform) {
    this.x = platform.x + 140;
    this.y = platform.y - this.h;
    this.vx = 0;
    this.vy = 0;
    this.onGround = true;
    this.charge = 0;
    this.charging = false;
  }
};
