// Chainforge sparks: a full-screen canvas overlay that bursts iron sparks
// when a word is forged and a gold shower for a Grand Forge. Pure canvas 2D,
// no images, no network.
export class Sparks {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.parts = [];
    this.running = false;
    this.resize();
    window.addEventListener('resize', () => this.resize());
  }

  resize() {
    this.canvas.width = window.innerWidth;
    this.canvas.height = window.innerHeight;
  }

  burst(x, y, count, gold) {
    for (let i = 0; i < count; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = 60 + Math.random() * (gold ? 420 : 260);
      this.parts.push({
        x, y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 120,
        life: 0.5 + Math.random() * 0.5,
        age: 0,
        size: 1.5 + Math.random() * (gold ? 3.5 : 2.5),
        gold,
      });
    }
    if (!this.running) this.loop();
  }

  loop() {
    this.running = true;
    let last = performance.now();
    const tick = (now) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const ctx = this.ctx;
      ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
      this.parts = this.parts.filter((p) => p.age < p.life);
      for (const p of this.parts) {
        p.age += dt;
        p.vy += 520 * dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        const fade = 1 - p.age / p.life;
        ctx.globalAlpha = fade;
        ctx.fillStyle = p.gold ? '#ffc233' : (Math.random() < 0.5 ? '#ff7a1a' : '#ffd97a');
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size * fade + 0.5, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
      if (this.parts.length > 0) requestAnimationFrame(tick);
      else {
        this.running = false;
        ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
      }
    };
    requestAnimationFrame(tick);
  }
}
