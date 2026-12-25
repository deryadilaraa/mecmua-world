"use strict";
(() => {
  const $ = id => document.getElementById(id);
  const phases = ["Inhale", "Hold", "Exhale"];
  const phaseSeconds = 9, interval = phaseSeconds * 1000, cycle = interval * phases.length;
  const dial = $("breath-dial"), ring = $("breath-ring"), phase = $("phase"), count = $("count");
  const segments = [...document.querySelectorAll(".breathe-segment")];
  const durationButtons = [...document.querySelectorAll("[data-minutes]")];
  const music = $("music"), rain = $("rain"), video = $("background-video");
  const musicVolume = $("music-volume"), rainVolume = $("rain-volume");
  let mode = "ready", elapsed = 0, offset = 0, startedAt = 0, duration = 3, sound = true, frame = null, playRequest = 0;
  const limit = () => duration ? duration * 60000 : Infinity;
  const formatTime = ms => {
    const seconds = Math.max(0, Math.floor(ms / 1000));
    return Math.floor(seconds / 60) + ":" + String(seconds % 60).padStart(2, "0");
  };
  const updateText = (node, text) => { if (node.textContent !== text) node.textContent = text; };
  for (let i = 0; i < cycle / 1000; i++) {
    const tick = document.createElement("span");
    if (i % phaseSeconds === 0) tick.className = "major";
    tick.style.transform = "rotate(" + i * 360 / (cycle / 1000) + "deg)";
    $("breath-ticks").append(tick);
  }
  function render() {
    const progress = elapsed % cycle / cycle;
    const phaseIndex = Math.min(2, Math.floor(elapsed % cycle / interval));
    const active = mode === "ready" || mode === "complete" ? -1 : phaseIndex;
    const secondsLeft = Math.max(1, Math.ceil((interval - elapsed % interval) / 1000));
    dial.style.setProperty("--angle", progress * 360 + "deg");
    dial.style.setProperty("--progress", progress * 100 + "%");
    if (ring.dataset.phase !== String(active)) ring.dataset.phase = String(active);
    segments.forEach((segment, i) => segment.classList.toggle("current", active === i));
    updateText(phase, mode === "ready" ? "Be still" : mode === "complete" ? "Complete" : mode === "paused" ? "Paused" : phases[phaseIndex]);
    updateText(count, String(mode === "ready" ? phaseSeconds : mode === "complete" ? "✧" : secondsLeft));
    updateText($("cycle-label"), mode === "complete" ? "Practice finished" : "27-second cycle");
    updateText($("begin"), mode === "running" ? "Pause" : mode === "paused" ? "Resume" : mode === "complete" ? "Begin again" : "Begin");
    $("reset").disabled = mode === "ready";
    updateText($("elapsed"), formatTime(elapsed) + (duration ? " / " + formatTime(limit()) : ""));
    const breaths = Math.floor(elapsed / cycle);
    updateText($("breaths"), breaths + (breaths === 1 ? " breath" : " breaths"));
  }
  function applyVolume() {
    music.volume = Number(musicVolume.value) / 100;
    rain.volume = Number(rainVolume.value) / 100;
  }
  function pauseSound() {
    playRequest++;
    music.pause(); rain.pause();
    $("retry").hidden = true;
  }
  function rewindSound() {
    pauseSound();
    music.currentTime = 0; rain.currentTime = 0;
  }
  function playSound() {
    const request = ++playRequest;
    applyVolume();
    Promise.allSettled([music.play(), rain.play()]).then(results => {
      if (request !== playRequest || !sound || mode !== "running") return;
      $("retry").hidden = !results.some(result => result.status === "rejected" && result.reason?.name !== "AbortError");
    });
  }
  function cancelFrame() {
    if (frame !== null) cancelAnimationFrame(frame);
    frame = null;
  }
  function tick(stamp) {
    if (mode !== "running") return;
    elapsed = Math.max(0, Math.min(limit(), offset + stamp - startedAt));
    if (elapsed >= limit()) {
      mode = "complete"; offset = elapsed;
      pauseSound(); frame = null; render(); return;
    }
    render();
    frame = requestAnimationFrame(tick);
  }
  function reset() {
    cancelFrame(); rewindSound(); offset = elapsed = 0; mode = "ready"; render();
  }
  $("begin").addEventListener("click", () => {
    if (mode === "running") {
      offset = elapsed = Math.min(limit(), offset + performance.now() - startedAt);
      mode = "paused"; cancelFrame(); pauseSound(); render(); return;
    }
    if (mode === "complete" || mode === "ready") {
      rewindSound(); offset = elapsed = 0;
    }
    startedAt = performance.now(); mode = "running"; render();
    if (sound) playSound();
    frame = requestAnimationFrame(tick);
  });
  $("reset").addEventListener("click", reset);
  durationButtons.forEach(btn => btn.addEventListener("click", () => {
    duration = Number(btn.dataset.minutes); reset();
    durationButtons.forEach(other => {
      other.classList.toggle("selected", other === btn);
      other.setAttribute("aria-pressed", String(other === btn));
    });
  }));
  $("sound").addEventListener("click", () => {
    sound = !sound;
    $("sound").setAttribute("aria-pressed", String(sound));
    updateText($("sound-state"), sound ? "On" : "Off");
    musicVolume.disabled = rainVolume.disabled = !sound;
    if (!sound) pauseSound();
    else if (mode === "running") playSound();
  });
  $("retry").addEventListener("click", () => { if (sound && mode === "running") playSound(); });
  rainVolume.addEventListener("input", applyVolume);
  musicVolume.addEventListener("input", applyVolume);
  const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
  const syncMotion = () => motion.matches ? video.pause() : video.play().catch(() => {});
  motion.addEventListener("change", syncMotion);
  syncMotion();
  applyVolume(); render();
})();
