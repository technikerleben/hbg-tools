// Kaminfeuer: Flammen-Partikel auf einer kleinen Canvas über der Kaminöffnung
// plus flackernder Lichtschein im Raum. Additives Zeichnen hellt die gemalten Flammen auf,
// statt sie zu verdecken.

// Alle Flammen-Maße beziehen sich auf eine 170 × 190 große Öffnung (Wohnzimmer).
// Kleinere Kamine (Blick durch die Flurtür) nutzen dieselbe Animation, nur kleiner skaliert:
// Die Canvas muss dafür nur dasselbe Seitenverhältnis haben.
export function createFire(canvas, glow, { glowBase = 0.55 } = {}) {
  const W = 170, H = 190;
  const ctx = canvas.getContext('2d');
  let k = 1, running = false, last = 0, flick = 0;
  const parts = [];

  // Größe nach der tatsächlich sichtbaren Fläche (Bühne ist skaliert)
  const resize = () => {
    const r = canvas.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.max(1, Math.round(r.width * dpr));
    canvas.height = Math.max(1, Math.round(r.height * dpr));
    k = canvas.width / W;
  };
  addEventListener('resize', () => setTimeout(resize, 50));

  const spawn = () => {
    const spread = (Math.random() + Math.random() - 1) * 42; // Häufung in der Mitte
    parts.push({
      x: 82 + spread, y: H - 18 - Math.random() * 10,
      vx: (Math.random() - 0.5) * 10, vy: -(70 + Math.random() * 75) * (1 - Math.abs(spread) / 70),
      r: 7 + Math.random() * 7, life: 0, max: 0.6 + Math.random() * 0.7,
    });
  };

  const tick = (now) => {
    if (!running) return;
    const dt = Math.min(0.05, (now - last) / 1000 || 0.016); last = now;
    for (let i = 0; i < 4; i++) spawn();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.setTransform(k, 0, 0, k, 0, 0);
    ctx.globalCompositeOperation = 'lighter';
    for (let i = parts.length - 1; i >= 0; i--) {
      const p = parts[i];
      p.life += dt;
      const t = p.life / p.max;
      if (t >= 1) { parts.splice(i, 1); continue; }
      p.x += (p.vx + Math.sin(now / 180 + p.y / 20) * 10) * dt;
      p.y += p.vy * dt;
      const rad = p.r * (1 - t * 0.7) * (1 + 0.6 * Math.min(1, t * 4));
      const hue = 42 - t * 34, a = (1 - t) * 0.26 * Math.min(1, t / 0.18); // sanft einblenden, kein heller Klumpen unten
      const g = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, rad);
      g.addColorStop(0, `hsla(${hue}, 100%, 60%, ${a})`);
      g.addColorStop(1, `hsla(${hue - 10}, 100%, 45%, 0)`);
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(p.x, p.y, rad, 0, Math.PI * 2); ctx.fill();
    }
    // Lichtschein im Raum flackert mit
    flick += (Math.random() - 0.5) * 0.12; flick *= 0.85;
    if (glow) glow.style.opacity = (glowBase + flick + Math.sin(now / 230) * 0.06).toFixed(3);
    requestAnimationFrame(tick);
  };

  return {
    resume() { resize(); if (!running) { running = true; last = performance.now(); requestAnimationFrame(tick); } },
    pause() { running = false; },
  };
}
