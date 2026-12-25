"use strict";
(() => {
  const canvas = document.getElementById("ambient-rain");
  if (!canvas) return;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
  let width = 0, height = 0, waterline = 0, frame = null, last = 0, sinceDrop = 0;
  let drops = [], rings = [];
  const rnd = (a, b) => a + Math.random() * (b - a);

  function resize() {
    width = canvas.clientWidth; height = canvas.clientHeight;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(width * dpr); canvas.height = Math.round(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    // Background is a still 1672 × 941 photograph; cover and center are fixed.
    const scale = Math.max(width / 1672, height / 941);
    waterline = Math.max(0, (height - 941 * scale) / 2 + 210 * scale);
    drops = []; rings = [];
  }
  function spawn() {
    const bottom = rnd(Math.max(waterline + 24, height * .31), height + 6);
    const depth = Math.max(0, Math.min(1, (bottom - waterline) / Math.max(1, height - waterline)));
    const x = rnd(-10, width + 10);
    const distance = rnd(30, 105) * (.5 + .5 * depth);
    drops.push({x, y:bottom - distance, bottom, depth, speed:rnd(95, 155), length:rnd(3, 9) * (.55 + .45 * depth), alpha:rnd(.07, .15)});
  }
  function animate(stamp) {
    if (motion.matches || document.hidden) { stop(); return; }
    const dt = Math.min(.035, last ? (stamp - last) / 1000 : 0);
    last = stamp;
    ctx.clearRect(0, 0, width, height);
    const rate = Math.min(6, Math.max(2, width * height / 225000));
    sinceDrop += dt * rate;
    if (sinceDrop >= 1) { sinceDrop -= 1; spawn(); }

    for (const d of drops) {
      d.y = Math.min(d.bottom, d.y + d.speed * dt);
      d.x -= 1.5 * dt;
      ctx.strokeStyle = "rgba(198,221,230," + d.alpha + ")";
      ctx.lineWidth = .65;
      ctx.beginPath(); ctx.moveTo(d.x, d.y - d.length); ctx.lineTo(d.x - .12, d.y); ctx.stroke();
      if (d.y >= d.bottom) {
        rings.push({x:d.x, y:d.bottom, depth:d.depth, age:0, life:rnd(.8, 1.4), radius:rnd(3.5, 10) * (.4 + .6 * d.depth)});
      }
    }
    drops = drops.filter(d => d.y < d.bottom);

    for (const r of rings) {
      r.age += dt;
      const t = Math.min(1, r.age / r.life);
      const radius = 1.1 + r.radius * t;
      const a = .14 * Math.sin(Math.PI * t) * (.6 + .4 * r.depth);
      ctx.strokeStyle = "rgba(175,214,220," + a + ")";
      ctx.lineWidth = .65;
      ctx.beginPath(); ctx.ellipse(r.x, r.y, radius, Math.max(.5, radius * .32), 0, 0, Math.PI * 2); ctx.stroke();
    }
    rings = rings.filter(r => r.age < r.life);
    frame = requestAnimationFrame(animate);
  }
  function stop() {
    if (frame !== null) cancelAnimationFrame(frame);
    frame = null; last = 0; sinceDrop = 0;
    if (width && height) ctx.clearRect(0, 0, width, height);
    drops = []; rings = [];
  }
  function sync() {
    stop();
    if (!motion.matches && !document.hidden) { resize(); frame = requestAnimationFrame(animate); }
  }
  window.addEventListener("resize", resize, {passive:true});
  motion.addEventListener("change", sync);
  document.addEventListener("visibilitychange", sync);
  sync();
})();
