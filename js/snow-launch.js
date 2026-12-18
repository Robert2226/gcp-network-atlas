/**
 * Two-phase Yosemite Snowfall Canvas Engine:
 *   1) "Snow Launch" — brisk, joyful 4.2-second winter flurry on initial open
 *   2) "Ambient"     — calm, readable mountain snowfall afterward
 */

export function createSnowEngine(canvas) {
  const ctx = canvas.getContext('2d');
  const reducedMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  let width = 0;
  let height = 0;
  let dpr = 1;
  let rafId = null;
  let paused = reducedMotion;
  let launchStart = performance.now();
  const LAUNCH_DURATION_MS = 4200;

  const flakes = [];

  function resize() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    width = window.innerWidth;
    height = window.innerHeight;
    canvas.width = Math.floor(width * dpr);
    canvas.height = Math.floor(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function spawnFlake(isLaunchFlake, randomY = true) {
    const r = isLaunchFlake
      ? Math.random() * 3.1 + 1.1
      : Math.random() * 2.2 + 0.7;

    const isGoldenSparkle = isLaunchFlake && Math.random() < 0.16;

    return {
      x: Math.random() * (width + 80) - 40,
      y: randomY ? Math.random() * height : -12 - Math.random() * 80,
      r,
      baseVy: isLaunchFlake ? (r * 0.52 + 0.95) : (r * 0.24 + 0.18),
      vx: isLaunchFlake ? (Math.random() - 0.25) * 1.1 : (Math.random() - 0.5) * 0.22,
      phase: Math.random() * Math.PI * 2,
      amp: isLaunchFlake ? (0.45 + Math.random() * 0.85) : (0.22 + Math.random() * 0.42),
      alpha: isLaunchFlake ? (0.35 + Math.random() * 0.55) : (0.2 + (r / 3.0) * 0.45),
      golden: isGoldenSparkle,
      launchOnly: isLaunchFlake
    };
  }

  function populate(launchBurst) {
    flakes.length = 0;
    const isMobile = width < 640;
    const ambientCount = isMobile ? 42 : 74;
    const burstCount = isMobile ? 85 : 140;

    for (let i = 0; i < ambientCount; i++) {
      flakes.push(spawnFlake(false, true));
    }
    if (launchBurst && !reducedMotion) {
      for (let i = 0; i < burstCount; i++) {
        flakes.push(spawnFlake(true, Math.random() < 0.65));
      }
    }
  }

  let lastTime = performance.now();

  function tick(now) {
    if (paused) {
      ctx.clearRect(0, 0, width, height);
      rafId = null;
      return;
    }

    const dt = Math.min((now - lastTime) / 16.67, 2.2);
    lastTime = now;

    const elapsed = now - launchStart;
    // Smoothly eases from 1 -> 0 over the launch window
    const launchStrength = Math.max(0, 1 - elapsed / LAUNCH_DURATION_MS);
    const wind = Math.sin(now * 0.00025) * (0.24 + launchStrength * 1.05);

    ctx.clearRect(0, 0, width, height);

    for (let i = flakes.length - 1; i >= 0; i--) {
      const f = flakes[i];
      f.phase += (0.012 + launchStrength * 0.012) * dt;

      const speedBoost = 1 + launchStrength * 0.85;
      f.y += f.baseVy * speedBoost * dt;
      f.x += (f.vx + wind + Math.sin(f.phase) * f.amp * 0.35) * dt;

      if (f.y > height + 12) {
        if (f.launchOnly && launchStrength <= 0.05) {
          // Retire extra launch flakes naturally after the opening flurry
          flakes.splice(i, 1);
          continue;
        }
        f.y = -10;
        f.x = Math.random() * width;
      }

      if (f.x > width + 14) f.x = -10;
      if (f.x < -14) f.x = width + 10;

      const fade = f.launchOnly ? Math.min(1, 0.25 + launchStrength * 0.9) : 1;
      const a = f.alpha * fade;

      const grad = ctx.createRadialGradient(f.x, f.y, 0, f.x, f.y, f.r * 2.2);
      if (f.golden) {
        grad.addColorStop(0, `rgba(255, 232, 178, ${a})`);
        grad.addColorStop(0.5, `rgba(226, 179, 98, ${a * 0.45})`);
        grad.addColorStop(1, 'rgba(226, 179, 98, 0)');
      } else {
        grad.addColorStop(0, `rgba(255, 252, 246, ${a})`);
        grad.addColorStop(0.5, `rgba(236, 244, 252, ${a * 0.42})`);
        grad.addColorStop(1, 'rgba(236, 244, 252, 0)');
      }

      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(f.x, f.y, f.r * 2.2, 0, Math.PI * 2);
      ctx.fill();
    }

    rafId = requestAnimationFrame(tick);
  }

  function startLoop() {
    if (rafId == null && !paused) {
      lastTime = performance.now();
      rafId = requestAnimationFrame(tick);
    }
  }

  function triggerLaunch() {
    paused = false;
    launchStart = performance.now();
    populate(true);
    startLoop();
  }

  function setPaused(nextPaused) {
    paused = Boolean(nextPaused);
    if (paused) {
      if (rafId != null) {
        cancelAnimationFrame(rafId);
        rafId = null;
      }
      ctx.clearRect(0, 0, width, height);
    } else {
      if (!flakes.length) populate(false);
      startLoop();
    }
    return paused;
  }

  window.addEventListener('resize', () => {
    resize();
    populate(performance.now() - launchStart < LAUNCH_DURATION_MS);
  });

  resize();
  populate(!reducedMotion);
  if (!paused) startLoop();

  return {
    triggerLaunch,
    setPaused,
    isPaused: () => paused
  };
}
