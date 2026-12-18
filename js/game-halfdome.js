/**
 * Half Dome Snowball Toss — Stripped-down road-trip arcade mini-game!
 * Tap or click on the granite wall to lob arcing snowballs at ascending
 * climbers (and festive bonus targets) while adjusting for mountain wind.
 */

export function createHalfDomeGame({ canvas, onGameOver, onScoreUpdate }) {
  const ctx = canvas.getContext('2d');
  const W = 800;
  const H = 500;
  const ROUND_SECONDS = 45;
  const THROW_COOLDOWN_MS = 240;

  // Load Nano Banana stylized Half Dome backdrop
  const bgImg = new Image();
  let bgLoaded = false;
  bgImg.onload = () => { bgLoaded = true; };
  bgImg.src = 'assets/game-halfdome.jpg';

  const ROUTES = [
    { xBase: 255, xTop: 315, sway: 14 },
    { xBase: 410, xTop: 405, sway: 10 },
    { xBase: 555, xTop: 495, sway: 16 }
  ];

  const PARKA_COLORS = ['#E55947', '#E2B362', '#39A79F', '#D96BA0', '#5B9BE6'];
  const QUIPS = ['Whoa!', 'Brrr!', 'Frosty!', 'Hey!', 'Powder!'];

  let running = false;
  let rafId = null;
  let lastTs = 0;
  let timeLeft = ROUND_SECONDS;
  let score = 0;
  let combo = 1;
  let bestCombo = 1;
  let throws = 0;
  let hits = 0;
  let wind = 0;
  let windTarget = 0.6;
  let lastThrowAt = 0;
  let soundEnabled = true;
  let audioCtx = null;

  let climbers = [];
  let bonusTarget = null;
  let snowballs = [];
  let particles = [];
  let popups = [];
  let splats = [];
  let bgSnow = [];

  function initBgSnow() {
    bgSnow = Array.from({ length: 38 }, () => ({
      x: Math.random() * W,
      y: Math.random() * H,
      r: Math.random() * 2 + 0.8,
      vy: 0.4 + Math.random() * 0.7
    }));
  }

  function ensureAudioUnlocked() {
    if (!soundEnabled) return null;
    try {
      const Audio = window.AudioContext || window.webkitAudioContext;
      if (!Audio) return null;
      if (!audioCtx) {
        audioCtx = new Audio();
      }
      if (audioCtx.state === 'suspended') {
        audioCtx.resume().catch(() => {});
      }
      // Play a tiny silent buffer synchronously on gesture to unlock iOS Safari audio
      const buf = audioCtx.createBuffer(1, 1, 22050);
      const src = audioCtx.createBufferSource();
      src.buffer = buf;
      src.connect(audioCtx.destination);
      src.start(0);
      return audioCtx;
    } catch {
      return null;
    }
  }

  function playSound(type) {
    if (!soundEnabled) return;
    try {
      const ctxAudio = ensureAudioUnlocked();
      if (!ctxAudio) return;

      const scheduleTone = () => {
        const now = ctxAudio.currentTime;
        const osc = ctxAudio.createOscillator();
        const gain = ctxAudio.createGain();
        osc.connect(gain);
        gain.connect(ctxAudio.destination);

        if (type === 'throw') {
          osc.type = 'sine';
          osc.frequency.setValueAtTime(300, now);
          osc.frequency.exponentialRampToValueAtTime(560, now + 0.09);
          gain.gain.setValueAtTime(0.14, now);
          gain.gain.exponentialRampToValueAtTime(0.001, now + 0.11);
          osc.start(now);
          osc.stop(now + 0.11);
        } else if (type === 'hit') {
          osc.type = 'triangle';
          osc.frequency.setValueAtTime(440, now);
          osc.frequency.exponentialRampToValueAtTime(820, now + 0.11);
          gain.gain.setValueAtTime(0.22, now);
          gain.gain.exponentialRampToValueAtTime(0.001, now + 0.15);
          osc.start(now);
          osc.stop(now + 0.15);
        } else if (type === 'bonus') {
          osc.type = 'sine';
          osc.frequency.setValueAtTime(587, now);
          osc.frequency.setValueAtTime(880, now + 0.07);
          gain.gain.setValueAtTime(0.24, now);
          gain.gain.exponentialRampToValueAtTime(0.001, now + 0.24);
          osc.start(now);
          osc.stop(now + 0.24);
        }
      };

      if (ctxAudio.state === 'suspended') {
        ctxAudio.resume().then(scheduleTone).catch(() => {});
      } else {
        scheduleTone();
      }
    } catch {
      // Ignore audio errors on restricted devices
    }
  }

  function spawnClimber(startAtBottom = false) {
    const routeIdx = Math.floor(Math.random() * ROUTES.length);
    const speed = 28 + Math.random() * 26 + (ROUND_SECONDS - timeLeft) * 0.45;
    climbers.push({
      routeIdx,
      progress: startAtBottom ? 0.04 : (0.1 + Math.random() * 0.45),
      speed: speed / 340, // normalized progress/sec
      color: PARKA_COLORS[Math.floor(Math.random() * PARKA_COLORS.length)],
      santaHat: Math.random() < 0.72,
      wobble: 0,
      quip: '',
      quipTimer: 0,
      phase: Math.random() * Math.PI * 2
    });
  }

  function getClimberPos(c) {
    const r = ROUTES[c.routeIdx];
    const t = c.progress;
    const y = 415 - t * 295; // ascends from y=415 up to y=120
    const x = r.xBase + (r.xTop - r.xBase) * t + Math.sin(t * 9 + c.phase) * r.sway;
    const scale = 1.05 - t * 0.34;
    return { x, y, scale };
  }

  function spawnBonus() {
    if (bonusTarget || Math.random() > 0.012) return;
    bonusTarget = {
      x: 190 + Math.random() * 420,
      y: 120 + Math.random() * 140,
      vx: (Math.random() < 0.5 ? -1 : 1) * 58,
      ttl: 4.5
    };
  }

  function emitSnowBurst(x, y, count, gold = false) {
    for (let i = 0; i < count; i++) {
      const angle = Math.random() * Math.PI * 2;
      const spd = 40 + Math.random() * 150;
      particles.push({
        x,
        y,
        vx: Math.cos(angle) * spd,
        vy: Math.sin(angle) * spd - 35,
        r: 2 + Math.random() * 3.5,
        life: 0.45 + Math.random() * 0.35,
        maxLife: 0.75,
        gold
      });
    }
  }

  function throwSnowball(targetX, targetY) {
    if (!running) return;
    const now = performance.now();
    if (now - lastThrowAt < THROW_COOLDOWN_MS) return;
    lastThrowAt = now;

    throws += 1;
    const startX = W * 0.5 + (Math.random() - 0.5) * 28;
    const startY = H - 22;

    snowballs.push({
      startX,
      startY,
      targetX,
      targetY,
      t: 0,
      duration: 0.42 + Math.max(0, (H - targetY) / H) * 0.16,
      windOffset: 0
    });
    playSound('throw');
  }

  function resolveLanding(x, y) {
    let hitSomething = false;

    // Check bonus Yeti/Ornament first
    if (bonusTarget) {
      const dx = x - bonusTarget.x;
      const dy = y - bonusTarget.y;
      if (Math.hypot(dx, dy) < 32) {
        hitSomething = true;
        hits += 1;
        combo = Math.min(5, combo + 1);
        bestCombo = Math.max(bestCombo, combo);
        const pts = 250 * combo;
        score += pts;
        emitSnowBurst(bonusTarget.x, bonusTarget.y, 24, true);
        popups.push({ x: bonusTarget.x, y: bonusTarget.y - 16, text: `+${pts} YETI!`, life: 1.0, gold: true });
        bonusTarget = null;
        playSound('bonus');
      }
    }

    if (!hitSomething) {
      for (let i = climbers.length - 1; i >= 0; i--) {
        const c = climbers[i];
        const pos = getClimberPos(c);
        const hitRadius = 28 * pos.scale;
        if (Math.hypot(x - pos.x, y - pos.y) <= hitRadius) {
          hitSomething = true;
          hits += 1;
          combo = Math.min(5, combo + 1);
          bestCombo = Math.max(bestCombo, combo);
          const pts = 100 * combo;
          score += pts;
          c.wobble = 0.55;
          c.progress = Math.max(0.05, c.progress - 0.11);
          c.quip = QUIPS[Math.floor(Math.random() * QUIPS.length)];
          c.quipTimer = 0.85;
          emitSnowBurst(pos.x, pos.y, 18, false);
          popups.push({ x: pos.x, y: pos.y - 24, text: `+${pts}`, life: 0.9, gold: combo >= 3 });
          playSound('hit');
          break;
        }
      }
    }

    if (!hitSomething) {
      combo = 1;
      splats.push({ x, y, r: 10, life: 1.2 });
      emitSnowBurst(x, y, 8, false);
    }

    onScoreUpdate?.({ score, combo, timeLeft: Math.ceil(timeLeft), wind });
  }

  function update(dt) {
    timeLeft = Math.max(0, timeLeft - dt);

    // Smooth shifting mountain wind
    if (Math.random() < 0.015) {
      windTarget = (Math.random() - 0.5) * 2.4;
    }
    wind += (windTarget - wind) * dt * 1.4;

    // Background snowflakes
    for (const f of bgSnow) {
      f.y += f.vy * 40 * dt;
      f.x += wind * 24 * dt;
      if (f.y > H) { f.y = -4; f.x = Math.random() * W; }
      if (f.x > W) f.x = 0;
      if (f.x < 0) f.x = W;
    }

    // Keep 4–5 climbers active
    while (climbers.length < 5) {
      spawnClimber(true);
    }

    for (let i = climbers.length - 1; i >= 0; i--) {
      const c = climbers[i];
      if (c.wobble > 0) c.wobble = Math.max(0, c.wobble - dt);
      if (c.quipTimer > 0) c.quipTimer = Math.max(0, c.quipTimer - dt);
      c.progress += c.speed * dt;
      if (c.progress >= 0.98) {
        climbers.splice(i, 1);
      }
    }

    spawnBonus();
    if (bonusTarget) {
      bonusTarget.x += bonusTarget.vx * dt;
      bonusTarget.ttl -= dt;
      if (bonusTarget.x < 150 || bonusTarget.x > 650) bonusTarget.vx *= -1;
      if (bonusTarget.ttl <= 0) bonusTarget = null;
    }

    // Snowballs in flight
    for (let i = snowballs.length - 1; i >= 0; i--) {
      const b = snowballs[i];
      b.t += dt / b.duration;
      b.windOffset += wind * 28 * dt;
      if (b.t >= 1) {
        const landX = b.targetX + b.windOffset;
        const landY = b.targetY;
        snowballs.splice(i, 1);
        resolveLanding(landX, landY);
      }
    }

    // Particles
    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += 260 * dt;
      p.life -= dt;
      if (p.life <= 0) particles.splice(i, 1);
    }

    // Popups
    for (let i = popups.length - 1; i >= 0; i--) {
      const pop = popups[i];
      pop.y -= 34 * dt;
      pop.life -= dt;
      if (pop.life <= 0) popups.splice(i, 1);
    }

    // Miss splats
    for (let i = splats.length - 1; i >= 0; i--) {
      splats[i].life -= dt;
      if (splats[i].life <= 0) splats.splice(i, 1);
    }

    onScoreUpdate?.({ score, combo, timeLeft: Math.ceil(timeLeft), wind });

    if (timeLeft <= 0) {
      stopRound();
    }
  }

  function drawBackdrop() {
    if (bgLoaded) {
      ctx.drawImage(bgImg, 0, 0, W, H);
      // Slight subtle twilight tint for crisp snowball contrast
      ctx.fillStyle = 'rgba(8, 16, 18, 0.16)';
      ctx.fillRect(0, 0, W, H);
    } else {
      const sky = ctx.createLinearGradient(0, 0, 0, H);
      sky.addColorStop(0, '#10212b');
      sky.addColorStop(0.65, '#1e3842');
      sky.addColorStop(1, '#0c1614');
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, W, H);

      // Stylized Half Dome silhouette fallback
      ctx.fillStyle = '#334852';
      ctx.beginPath();
      ctx.moveTo(140, H);
      ctx.lineTo(220, 170);
      ctx.quadraticCurveTo(360, 72, 540, 120);
      ctx.lineTo(660, H);
      ctx.closePath();
      ctx.fill();
    }

    // Faint dotted climbing routes
    ctx.save();
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.12)';
    ctx.setLineDash([4, 7]);
    ctx.lineWidth = 1.5;
    for (const r of ROUTES) {
      ctx.beginPath();
      ctx.moveTo(r.xBase, 415);
      ctx.lineTo(r.xTop, 120);
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawClimber(c) {
    const { x, y, scale } = getClimberPos(c);
    const wob = c.wobble > 0 ? Math.sin(c.wobble * 40) * 6 : 0;

    ctx.save();
    ctx.translate(x + wob, y);
    ctx.scale(scale, scale);

    // Shadow on granite
    ctx.fillStyle = 'rgba(0,0,0,0.28)';
    ctx.beginPath();
    ctx.ellipse(2, 16, 10, 4, 0, 0, Math.PI * 2);
    ctx.fill();

    // Backpack
    ctx.fillStyle = '#233238';
    ctx.fillRect(-11, -6, 6, 14);

    // Parka body
    ctx.fillStyle = c.color;
    ctx.beginPath();
    ctx.roundRect(-8, -8, 16, 18, 5);
    ctx.fill();

    // Head
    ctx.fillStyle = '#F7D7BE';
    ctx.beginPath();
    ctx.arc(0, -14, 6.5, 0, Math.PI * 2);
    ctx.fill();

    // Santa hat or winter beanie
    ctx.fillStyle = c.santaHat ? '#D9383A' : '#E2B362';
    ctx.beginPath();
    ctx.moveTo(-7, -16);
    ctx.lineTo(0, -27);
    ctx.lineTo(7, -16);
    ctx.closePath();
    ctx.fill();

    if (c.santaHat) {
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(-7, -17, 14, 3);
      ctx.beginPath();
      ctx.arc(0, -27, 2.5, 0, Math.PI * 2);
      ctx.fill();
    }

    // Speech bubble on hit
    if (c.quipTimer > 0) {
      ctx.fillStyle = 'rgba(255, 253, 248, 0.94)';
      ctx.beginPath();
      ctx.roundRect(-24, -48, 48, 18, 8);
      ctx.fill();
      ctx.fillStyle = '#13201D';
      ctx.font = '700 10px Inter, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(c.quip, 0, -35);
    }

    ctx.restore();
  }

  function drawBonusTarget() {
    if (!bonusTarget) return;
    const { x, y } = bonusTarget;
    ctx.save();
    ctx.translate(x, y);

    // Festive golden ornament / cheerful yeti badge
    ctx.fillStyle = 'rgba(226, 179, 98, 0.28)';
    ctx.beginPath();
    ctx.arc(0, 0, 24, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#F6F4EE';
    ctx.beginPath();
    ctx.arc(0, 0, 14, 0, Math.PI * 2);
    ctx.fill();

    // Yeti face & Santa hat
    ctx.fillStyle = '#3B6E8C';
    ctx.beginPath();
    ctx.arc(-4, -1, 2, 0, Math.PI * 2);
    ctx.arc(4, -1, 2, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#D9383A';
    ctx.beginPath();
    ctx.moveTo(-11, -9);
    ctx.lineTo(0, -24);
    ctx.lineTo(11, -9);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.beginPath();
    ctx.arc(0, -24, 3, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  function drawSnowballs() {
    for (const b of snowballs) {
      const p = b.t;
      const arcLift = Math.sin(p * Math.PI) * 95;
      const x = b.startX + (b.targetX - b.startX) * p + b.windOffset;
      const y = b.startY + (b.targetY - b.startY) * p - arcLift;
      const radius = (1 - p * 0.62) * 14;

      // Shadow
      ctx.fillStyle = 'rgba(0,0,0,0.22)';
      ctx.beginPath();
      ctx.ellipse(x, y + arcLift * 0.35 + 6, radius * 0.8, radius * 0.35, 0, 0, Math.PI * 2);
      ctx.fill();

      // Snowball
      const g = ctx.createRadialGradient(x - radius * 0.3, y - radius * 0.3, 1, x, y, radius);
      g.addColorStop(0, '#FFFFFF');
      g.addColorStop(1, '#CFE2EE');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(x, y, radius, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function render() {
    ctx.clearRect(0, 0, W, H);
    drawBackdrop();

    // Ambient snow inside game
    ctx.fillStyle = 'rgba(255, 255, 255, 0.55)';
    for (const f of bgSnow) {
      ctx.beginPath();
      ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
      ctx.fill();
    }

    // Missed snow splats
    for (const s of splats) {
      ctx.fillStyle = `rgba(240, 248, 255, ${Math.min(0.6, s.life * 0.5)})`;
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
      ctx.fill();
    }

    climbers.forEach(drawClimber);
    drawBonusTarget();
    drawSnowballs();

    // Particles
    for (const p of particles) {
      const a = Math.max(0, p.life / p.maxLife);
      ctx.fillStyle = p.gold ? `rgba(242, 202, 128, ${a})` : `rgba(255, 255, 255, ${a})`;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fill();
    }

    // Score popups
    for (const pop of popups) {
      ctx.save();
      ctx.font = '700 18px Inter, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = pop.gold ? `rgba(242, 202, 128, ${pop.life})` : `rgba(255, 255, 255, ${pop.life})`;
      ctx.shadowColor = 'rgba(0,0,0,0.6)';
      ctx.shadowBlur = 6;
      ctx.fillText(pop.text, pop.x, pop.y);
      ctx.restore();
    }

    // Bottom snowbank launcher bar
    const bankGrad = ctx.createLinearGradient(0, H - 34, 0, H);
    bankGrad.addColorStop(0, 'rgba(224, 238, 246, 0.25)');
    bankGrad.addColorStop(1, 'rgba(240, 248, 255, 0.85)');
    ctx.fillStyle = bankGrad;
    ctx.beginPath();
    ctx.moveTo(0, H);
    ctx.quadraticCurveTo(W * 0.5, H - 42, W, H);
    ctx.closePath();
    ctx.fill();
  }

  function loop(ts) {
    if (!running) return;
    const dt = Math.min((ts - lastTs) / 1000, 0.05);
    lastTs = ts;
    update(dt);
    render();
    if (running) {
      rafId = requestAnimationFrame(loop);
    }
  }

  function startRound() {
    ensureAudioUnlocked();
    running = true;
    timeLeft = ROUND_SECONDS;
    score = 0;
    combo = 1;
    bestCombo = 1;
    throws = 0;
    hits = 0;
    wind = 0;
    windTarget = (Math.random() - 0.5) * 1.8;
    climbers = [];
    bonusTarget = null;
    snowballs = [];
    particles = [];
    popups = [];
    splats = [];
    initBgSnow();
    for (let i = 0; i < 4; i++) spawnClimber(false);
    lastTs = performance.now();
    onScoreUpdate?.({ score, combo, timeLeft: ROUND_SECONDS, wind });
    if (rafId) cancelAnimationFrame(rafId);
    rafId = requestAnimationFrame(loop);
  }

  function stopRound(silent = false) {
    running = false;
    if (rafId) {
      cancelAnimationFrame(rafId);
      rafId = null;
    }
    if (!silent) {
      const accuracy = throws > 0 ? Math.round((hits / throws) * 100) : 0;
      onGameOver?.({ score, hits, throws, accuracy, bestCombo });
    }
  }

  function handlePointerDown(e) {
    if (!running) return;
    const rect = canvas.getBoundingClientRect();
    const scaleX = W / rect.width;
    const scaleY = H / rect.height;
    const clientX = e.clientX ?? (e.touches && e.touches[0]?.clientX) ?? 0;
    const clientY = e.clientY ?? (e.touches && e.touches[0]?.clientY) ?? 0;
    const x = (clientX - rect.left) * scaleX;
    const y = Math.min(H - 55, Math.max(40, (clientY - rect.top) * scaleY));
    throwSnowball(x, y);
  }

  canvas.addEventListener('pointerdown', handlePointerDown);
  initBgSnow();
  render();

  return {
    startRound,
    stopRound,
    isRunning: () => running,
    setSoundEnabled: (v) => { soundEnabled = Boolean(v); return soundEnabled; },
    isSoundEnabled: () => soundEnabled,
    renderIdle: () => { initBgSnow(); render(); }
  };
}
