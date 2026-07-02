window.World = {
  platforms: [],
  lastX: 0,
  started: false,
  nextId: 0,

  reset(w, h) {
    this.platforms = [];
    this.lastX = 0;
    this.started = true;
    this.nextId = 0;

    const startWidth = 260;
    const startX = 0;
    const startY = Math.floor(h * 0.76);
    this.platforms.push({ id: this.nextId++, x: startX, y: startY, w: startWidth, h: 18 });
    this.lastX = startX + startWidth;
  },

  ensureAhead(w, h, cameraX, screenW) {
    if (!this.started) this.reset(w, h);

    const buffer = screenW * 1.8;
    const targetX = cameraX + screenW + buffer;

    const biasSmall = (p=2.2) => Math.random() ** p;

    while (this.lastX < targetX) {
      const u = biasSmall(2.4);
      const width = Math.floor(90 + u * 260);   // 90..350, mostly short/med

      const g = biasSmall(2.0);
      const gap = Math.floor(40 + g * 120);     // 40..160, mostly tight

      const y = Math.floor(h * 0.75 + (Math.random() - 0.5) * h * 0.26);
      const clampedY = Math.max(90, Math.min(h - 90, y));

      const x = this.lastX + gap;
      this.platforms.push({ id: this.nextId++, x, y: clampedY, w: width, h: 18 });
      this.lastX = x + width;
    }

    const cullX = cameraX - screenW * 2.0;
    while (this.platforms.length > 2 && (this.platforms[0].x + this.platforms[0].w) < cullX) {
      this.platforms.shift();
    }
  }
};
