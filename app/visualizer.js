/*
 * Live Narrative Visualizer & Video Exporter v2.0 for the Moog Three-Tier Practice Rack.
 *
 * Synthesizes:
 *   - All 12 chapters of Daniel Shiffman's "The Nature of Code" (2nd Edition, Ch. 0–11 + Appendix)
 *   - Winamp MilkDrop / AVS / Geiss feedback-warp & diegetic waveform/spectrum craft
 *   - Endless video cinema: OutRun pseudo-3D driving sim, 3D Perlin terrain flyover, 2D parallax expedition
 *
 * Offline-first pure Canvas2D + MediaRecorder (canvas.captureStream + Web Audio MediaStream).
 * Zero external dependencies, zero fetch(), zero setTimeout().
 */
(function initMoogVisualizer() {
  'use strict';

  const TAU = Math.PI * 2;
  const clamp = (v, lo, hi) => (v < lo ? lo : (v > hi ? hi : v));
  const lerp = (a, b, t) => a + (b - a) * t;
  function rhythmDiv(subK, idx, fallback) {
    const entry = subK && Array.isArray(subK.rhythms) ? subK.rhythms[idx] : null;
    if (typeof entry === 'number' && Number.isFinite(entry)) return Math.max(1, Math.round(entry));
    if (entry && typeof entry.divisor === 'number' && Number.isFinite(entry.divisor)) return Math.max(1, Math.round(entry.divisor));
    return fallback;
  }
  const smoothstep = (t) => {
    const x = clamp(t, 0, 1);
    return x * x * (3 - 2 * x);
  };
  const rand = (lo, hi) => lo + Math.random() * (hi - lo);

  // Authentic Ken Perlin 3D gradient noise (Nature of Code Ch. 0 / Coding Train).
  const PERM = new Uint8Array(512);
  (function seedPerlin() {
    const p = new Uint8Array(256);
    for (let i = 0; i < 256; i += 1) p[i] = i;
    let seed = 133791;
    for (let i = 255; i > 0; i -= 1) {
      seed = (seed * 16807) % 2147483647;
      const j = seed % (i + 1);
      const tmp = p[i];
      p[i] = p[j];
      p[j] = tmp;
    }
    for (let i = 0; i < 512; i += 1) PERM[i] = p[i & 255];
  })();

  function fade(t) { return t * t * t * (t * (t * 6 - 15) + 10); }
  function grad(hash, x, y, z) {
    const h = hash & 15;
    const u = h < 8 ? x : y;
    const v = h < 4 ? y : (h === 12 || h === 14 ? x : z);
    return ((h & 1) === 0 ? u : -u) + ((h & 2) === 0 ? v : -v);
  }
  function perlin3(x, y, z) {
    const X = Math.floor(x) & 255;
    const Y = Math.floor(y) & 255;
    const Z = Math.floor(z) & 255;
    const xf = x - Math.floor(x);
    const yf = y - Math.floor(y);
    const zf = z - Math.floor(z);
    const u = fade(xf);
    const v = fade(yf);
    const w = fade(zf);
    const A = PERM[X] + Y;
    const AA = PERM[A] + Z;
    const AB = PERM[A + 1] + Z;
    const B = PERM[X + 1] + Y;
    const BA = PERM[B] + Z;
    const BB = PERM[B + 1] + Z;
    return lerp(
      lerp(
        lerp(grad(PERM[AA], xf, yf, zf), grad(PERM[BA], xf - 1, yf, zf), u),
        lerp(grad(PERM[AB], xf, yf - 1, zf), grad(PERM[BB], xf - 1, yf - 1, zf), u),
        v
      ),
      lerp(
        lerp(grad(PERM[AA + 1], xf, yf, zf - 1), grad(PERM[BA + 1], xf - 1, yf, zf - 1), u),
        lerp(grad(PERM[AB + 1], xf, yf - 1, zf - 1), grad(PERM[BB + 1], xf - 1, yf - 1, zf - 1), u),
        v
      ),
      w
    );
  }

  // Gaussian random (Nature of Code Ch. 0) via Box-Muller.
  function randGaussian() {
    let u = 0;
    let v = 0;
    while (u === 0) u = Math.random();
    while (v === 0) v = Math.random();
    return Math.sqrt(-2.0 * Math.log(u)) * Math.cos(TAU * v);
  }

  // 2D Vector (Nature of Code Ch. 1).
  class Vec2 {
    constructor(x = 0, y = 0) { this.x = x; this.y = y; }
    add(v) { this.x += v.x; this.y += v.y; return this; }
    sub(v) { this.x -= v.x; this.y -= v.y; return this; }
    mult(s) { this.x *= s; this.y *= s; return this; }
    mag() { return Math.hypot(this.x, this.y); }
    limit(max) {
      const m = this.mag();
      if (m > max && m > 0) { this.x = (this.x / m) * max; this.y = (this.y / m) * max; }
      return this;
    }
    heading() { return Math.atan2(this.y, this.x); }
    copy() { return new Vec2(this.x, this.y); }
  }

  // Tiny Feed-Forward Neural Network (Nature of Code 2e Ch. 10 & Ch. 11).
  class MiniBrain {
    constructor(inputs, hidden, outputs, parent = null, mutationRate = 0.14) {
      this.ni = inputs;
      this.nh = hidden;
      this.no = outputs;
      this.wih = new Float32Array(inputs * hidden);
      this.bh = new Float32Array(hidden);
      this.who = new Float32Array(hidden * outputs);
      this.bo = new Float32Array(outputs);
      this.lastH = new Float32Array(hidden);
      this.lastO = new Float32Array(outputs);
      if (parent) {
        for (let i = 0; i < this.wih.length; i += 1) {
          this.wih[i] = parent.wih[i] + (Math.random() < mutationRate ? randGaussian() * 0.35 : 0);
        }
        for (let i = 0; i < this.bh.length; i += 1) {
          this.bh[i] = parent.bh[i] + (Math.random() < mutationRate ? randGaussian() * 0.25 : 0);
        }
        for (let i = 0; i < this.who.length; i += 1) {
          this.who[i] = parent.who[i] + (Math.random() < mutationRate ? randGaussian() * 0.35 : 0);
        }
        for (let i = 0; i < this.bo.length; i += 1) {
          this.bo[i] = parent.bo[i] + (Math.random() < mutationRate ? randGaussian() * 0.25 : 0);
        }
      } else {
        for (let i = 0; i < this.wih.length; i += 1) this.wih[i] = rand(-1, 1);
        for (let i = 0; i < this.bh.length; i += 1) this.bh[i] = rand(-0.4, 0.4);
        for (let i = 0; i < this.who.length; i += 1) this.who[i] = rand(-1, 1);
        for (let i = 0; i < this.bo.length; i += 1) this.bo[i] = rand(-0.3, 0.3);
      }
    }
    predict(inputArr) {
      for (let h = 0; h < this.nh; h += 1) {
        let sum = this.bh[h];
        for (let i = 0; i < this.ni; i += 1) sum += inputArr[i] * this.wih[i * this.nh + h];
        this.lastH[h] = Math.tanh(sum);
      }
      for (let o = 0; o < this.no; o += 1) {
        let sum = this.bo[o];
        for (let h = 0; h < this.nh; h += 1) sum += this.lastH[h] * this.who[h * this.no + o];
        this.lastO[o] = Math.tanh(sum);
      }
      return this.lastO;
    }
  }

  const WORLDS = [
    {
      id: 'journey',
      name: 'Endless Journey (Winamp Auto-Morph)',
      shortName: 'Endless Journey',
      chapters: 'All NoC 2e Ch. 0–11 + Winamp MilkDrop',
      desc: 'Auto-director morphs smoothly across all 6 endless worlds on musical acts — like Winamp MilkDrop with a living story.'
    },
    {
      id: 'highway',
      name: 'Midnight Synth Highway (OutRun Sim)',
      shortName: 'Midnight Synth Highway',
      chapters: 'NoC Ch. 1–4, 7 CA, 11 Neuroevolution',
      desc: 'Pseudo-3D curved highway with Subharmonicon sun, FFT mountains, Wolfram CA towers, patch power-lines & neural cruiser.'
    },
    {
      id: 'terrain3d',
      name: '3D Perlin Terrain Odyssey (Flyover)',
      shortName: '3D Perlin Terrain Odyssey',
      chapters: 'Coding Train #11 · NoC Ch. 0, 2, 5, 8',
      desc: 'Infinite perspective 3D Perlin mountain flyover with live aurora waveform, 3D Boids flock, fractal lightning & ley-lines.'
    },
    {
      id: 'parallax',
      name: 'Endless 2D Parallax Expedition',
      shortName: '2D Parallax Expedition',
      chapters: 'NoC Ch. 0, 2, 3, 6 Springs, 8 L-Systems, 9–11',
      desc: 'Six-layer scrolling landscape with spring-swaying L-system forests, reflective water, weather & evolving neuro-gliders.'
    },
    {
      id: 'milkdrop',
      name: 'MilkDrop Warp Cathedral (Winamp)',
      shortName: 'MilkDrop Warp Cathedral',
      chapters: 'Winamp MilkDrop · NoC Ch. 3, 4, 6, 7 Life',
      desc: 'True feedback-warp tunnel with beat-zoom kicks, kaleidoscopic 3-Moog polar waveforms, Game of Life & cable plasma arcs.'
    },
    {
      id: 'biosphere',
      name: 'Neuroevolution Biosphere (Ch. 5–11)',
      shortName: 'Neuroevolution Biosphere',
      chapters: 'NoC Ch. 5–7 Life, 9 DNA, 10–11 Neuroevolution',
      desc: 'Game of Life reef floor, DNA-mutating Neural Bloops with live raycast whiskers & DFAM Verlet-spine apex leviathan.'
    },
    {
      id: 'citadel',
      name: 'Automata & Pendulum Citadel',
      shortName: 'Automata & Pendulum Citadel',
      chapters: 'NoC Ch. 3 Pendulums, 6 Verlet, 7 CA, 10 Neural',
      desc: 'Scrolling Wolfram 1D Cellular Automata tapestry, chaotic double pendulums & live 3-layer Moog neural cable constellation.'
    }
  ];

  const JOURNEY_ORDER = ['highway', 'terrain3d', 'parallax', 'milkdrop', 'biosphere', 'citadel'];

  const SYNTH_COLORS = {
    dfam: { hex: '#ff6e40', r: 255, g: 110, b: 64, label: 'DFAM' },
    mother32: { hex: '#f2c14e', r: 242, g: 193, b: 78, label: 'M-32' },
    subharmonicon: { hex: '#54d6ff', r: 84, g: 214, b: 255, label: 'SUB' }
  };

  function rgba(r, g, b, a) {
    return `rgba(${Math.round(r)}, ${Math.round(g)}, ${Math.round(b)}, ${clamp(a, 0, 1).toFixed(3)})`;
  }

  function hsl(h, s, l, a = 1) {
    return `hsla(${((h % 360) + 360) % 360}, ${clamp(s, 0, 100)}%, ${clamp(l, 0, 100)}%, ${clamp(a, 0, 1).toFixed(3)})`;
  }

  function mixRgb(a, b, t) {
    const k = clamp(t, 0, 1);
    return [lerp(a[0], b[0], k), lerp(a[1], b[1], k), lerp(a[2], b[2], k)];
  }

  function roundRectPath(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + w - r, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + r);
    ctx.lineTo(x + w, y + h - r);
    ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    ctx.lineTo(x + r, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - r);
    ctx.lineTo(x, y + r);
    ctx.quadraticCurveTo(x, y, x + r, y);
    ctx.closePath();
  }

  function createVisualizer(options) {
    const canvas = options.canvas;
    const ctx = canvas.getContext('2d');
    const getFrameData = options.getFrameData;
    const getAudioStream = options.getAudioStream;
    const onVideoStateChange = options.onVideoStateChange || (() => {});
    const onPopoutStateChange = options.onPopoutStateChange || (() => {});
    const onControlSync = options.onControlSync || (() => {});
    const onRequestRecordToggle = options.onRequestRecordToggle || (() => {});

    // Offscreen compositing buffers for Winamp feedback warp + seamless Journey morphing.
    const sceneCanvas = document.createElement('canvas');
    const sceneCtx = sceneCanvas.getContext('2d');
    const feedbackCanvas = document.createElement('canvas');
    const feedbackCtx = feedbackCanvas.getContext('2d');
    const prevCanvas = document.createElement('canvas');
    const prevCtx = prevCanvas.getContext('2d');

    let width = 1280;
    let height = 720;
    let selectedMode = 'journey';
    let showOverlay = true;
    let trailLevel = 0.72;
    let lastTimestamp = 0;
    let lastRenderWallMs = 0;
    let elapsed = 0;

    // Separate New-Tab Stage Window state (independent Fullscreen & dual-loop 60fps!).
    let popWin = null;
    let popCanvas = null;
    let popCtx = null;
    let popControls = null;
    let popLastPointerMs = 0;
    let popBarHovered = false;
    let popRafId = 0;

    // Journey auto-director + physical Tear-Down -> Build-Up transition state.
    let journeyIndex = 0;
    let journeyTimer = 0;
    let morphProgress = 1; // 1 = settled, 0..0.5 = TEAR DOWN old scene, 0.5..1.0 = BUILD UP new scene
    let prevWorldId = 'highway';
    const JOURNEY_HOLD_SEC = 34;
    const MORPH_DURATION_SEC = 3.2;
    const TRANSITION_STYLES = ['shatter', 'slats', 'vortex', 'columns'];
    let transitionStyleIdx = 0;
    let activeTransitionStyle = 'shatter';
    let transitionReason = '';
    const transitionTiles = [];
    const TILE_COLS = 12;
    const TILE_ROWS = 7;
    function seedTransitionTiles() {
      transitionTiles.length = 0;
      for (let r = 0; r < TILE_ROWS; r += 1) {
        for (let c = 0; c < TILE_COLS; c += 1) {
          const cx = (c + 0.5) / TILE_COLS - 0.5;
          const cy = (r + 0.5) / TILE_ROWS - 0.5;
          const dist = Math.hypot(cx, cy);
          transitionTiles.push({
            c, r,
            delay: clamp(dist * 0.42 + rand(0, 0.14), 0, 0.45),
            vx: cx * rand(420, 880) + rand(-120, 120),
            vy: cy * rand(280, 620) - rand(80, 260),
            rot: rand(-2.8, 2.8),
            inX: cx * rand(520, 960),
            inY: cy * rand(360, 720) - rand(60, 180),
            inRot: rand(-2.2, 2.2)
          });
        }
      }
    }
    seedTransitionTiles();

    function triggerWorldTransition(nextWorldId, reason = '') {
      prevWorldId = currentActiveWorldId();
      prevCtx.clearRect(0, 0, width, height);
      prevCtx.drawImage(sceneCanvas, 0, 0);
      if (selectedMode === 'journey') {
        const idx = JOURNEY_ORDER.indexOf(nextWorldId);
        journeyIndex = idx >= 0 ? idx : ((journeyIndex + 1) % JOURNEY_ORDER.length);
      }
      journeyTimer = 0;
      morphProgress = 0;
      activeTransitionStyle = TRANSITION_STYLES[transitionStyleIdx % TRANSITION_STYLES.length];
      transitionStyleIdx += 1;
      transitionReason = reason;
      seedTransitionTiles();
      if (currentActiveWorldId() === 'milkdrop') {
        feedbackCtx.fillStyle = '#05070d';
        feedbackCtx.fillRect(0, 0, width, height);
      }
    }

    // Smooth atmospheric & kinetic state (Ch. 3 harmonic springs + Winamp beat engine).
    const smooth = {
      dfam: 0, m32: 0, sub: 0, mix: 0,
      bass: 0, mid: 0, treble: 0,
      dfamTransient: 0, subPulse: 0, m32Pulse: 0,
      brightness: 0.42, tension: 0.25,
      kickPos: 0, kickVel: 0, // Ch. 3 spring-damper for beat zoom & road bounce
      windPos: 0, windVel: 0, // Ch. 3 spring-damper for L-system wind sway
      lastDfamStep: -1, lastM32Step: -1, lastSubStep: -1
    };

    const narrative = {
      act: 'Prologue',
      actTag: 'PROLOGUE · STILLNESS',
      caption: 'Engine idling at dusk — start Audio and press Run to begin the journey.',
      totalHits: 0,
      peakEnergy: 0
    };

    // Live Direct-Touch Reactivity + Real Audio-Impact Cueing Engine!
    // Measures actual Web Audio spectral/loudness delta caused by your knob or patch change:
    // bigger audio change -> bigger visual reaction (and cues Tear-Down -> Build-Up scene shifts!).
    const audioBaseline = {
      rms: 0, bass: 0, mid: 0, treble: 0, centroid: 0.35,
      dfam: 0, mother32: 0, subharmonicon: 0
    };
    const gesture = {
      energy: 0,
      direction: 0,
      category: 'none',
      instrumentId: 'mother32',
      baseBadge: '',
      badge: '',
      badgeLife: 0,
      lightShift: 0,   // -1 = thick closing mist/eclipse, +1 = volumetric light/horizon bloom
      cableGlow: 0,    // 0..1.5 = energizes actual in-world power lines / ley lines / axons!
      shake: 0,
      audioImpact: 0,  // 0..1.4 measured real audio change from current knob/patch gesture!
      peakImpact: 0,
      impactWindow: 0,
      impactTriggeredSurge: false,
      impactTriggeredTransition: false,
      snapshot: null
    };

    // Shared Struggling-to-Survive Protagonist telemetry across all 6 worlds!
    const hero = {
      name: 'INTERCEPTOR-01',
      hull: 100,
      closeCalls: 0,
      beacons: 0,
      breaches: 0,
      hurtFlash: 0,
      healFlash: 0,
      invuln: 0,
      state: 'HOLDING',
      callout: '',
      calloutX: 640,
      calloutY: 360,
      calloutLife: 0,
      calloutColor: '#7ce4ff'
    };

    function classifyParam(paramId) {
      const id = String(paramId || '').toLowerCase();
      if (/cutoff/.test(id)) return 'cutoff';
      if (/res|fm|sync|noise/.test(id)) return 'storm';
      if (/lfo|mod|pwm|pulse/.test(id)) return 'wind';
      if (/freq|pitch|sub-1|sub-2|glide|seq1|seq2/.test(id)) return 'steer';
      return 'surge';
    }

    function pushHeroCallout(text, x, y, color = '#7ce4ff') {
      hero.callout = text;
      hero.calloutX = clamp(x, 110, width - 110);
      hero.calloutY = clamp(y, 90, height - 90);
      hero.calloutLife = 1.15;
      hero.calloutColor = color;
    }

    function damageHero(amount, x, y, label = 'HULL HIT!') {
      if (hero.invuln > 0) return;
      hero.hull = Math.max(0, hero.hull - amount);
      hero.hurtFlash = 1.0;
      hero.invuln = 0.72;
      gesture.shake = Math.min(1.4, gesture.shake + 0.75);
      if (hero.hull <= 0) {
        hero.breaches += 1;
        hero.hull = 100;
        hero.invuln = 1.6;
        hero.state = 'RELAUNCHING';
        pushHeroCallout('BREACHED · RELAUNCHING!', x, y - 22, '#ff6e5a');
      } else {
        hero.state = hero.hull < 35 ? 'CRITICAL' : 'STRUGGLING';
        pushHeroCallout(label, x, y - 18, '#ff7d54');
      }
    }

    function healHero(amount, x, y, label = '+LIFELINE') {
      hero.hull = Math.min(100, hero.hull + amount);
      hero.beacons += 1;
      hero.healFlash = 0.9;
      hero.state = 'RECOVERING';
      pushHeroCallout(label, x, y - 18, '#7ce4ff');
    }

    function closeCallHero(x, y, label = 'CLOSE CALL!') {
      hero.closeCalls += 1;
      hero.state = 'CLOSE CALL!';
      pushHeroCallout(label, x, y - 20, '#ffd876');
    }

    // Applies real physical forces directly inside whichever world is currently alive —
    // zero floating overlay circles/arcs! Every knob reshapes the landscape, weather, or physics.
    function applyWorldGestureImpulse(cat, dir, strength) {
      const s = clamp(strength, 0.08, 1.4);
      const activeId = currentActiveWorldId();
      if (cat === 'cutoff') {
        gesture.lightShift = clamp(gesture.lightShift + dir * s * 0.72, -1.0, 1.15);
      } else if (cat === 'storm') {
        if (dir > 0) {
          gesture.shake = Math.min(1.1, gesture.shake + s * 0.38);
          if (activeId === 'terrain3d') {
            t3State.seismicWaves.push({ z: 0.96, amp: 0.45 + s * 0.75 });
            if (t3State.seismicWaves.length > 6) t3State.seismicWaves.shift();
            if (s > 0.35) {
              t3State.bolts.push({ x: rand(width * 0.16, width * 0.84), y: rand(height * 0.02, height * 0.1), tx: rand(width * 0.24, width * 0.76), ty: height * 0.44, life: 1 });
            }
          } else if (activeId === 'citadel') {
            for (const p of citState.pendulums) {
              p.v1 += (Math.random() < 0.5 ? 1 : -1) * s * 0.14;
              p.v2 += dir * s * 0.22;
            }
          } else if (activeId === 'parallax') {
            for (let k = 0; k < Math.ceil(s * 6); k += 1) {
              pxState.particles.push({ x: rand(width * 0.2, width), y: rand(20, height * 0.4), vx: -240 - s * 220, vy: rand(90, 190), life: 1, ember: true });
            }
          } else if (activeId === 'biosphere' && bioState.hazards.length < 6) {
            bioState.hazards.push({ x: rand(140, width - 140), y: rand(110, height - 110), r: 12, maxR: 48 + s * 42, life: 1 });
          } else if (activeId === 'milkdrop' && mdState.irises.length < 5) {
            mdState.irises.push({ r: 26, gapAng: rand(0, TAU), gapWidth: clamp(0.75 - s * 0.25, 0.42, 0.8), speed: 125 + s * 85, passed: false });
          } else if (activeId === 'highway') {
            hwState.speed += s * 8;
            for (let k = 0; k < Math.ceil(s * 8); k += 1) {
              hwState.sparks.push({ x: width * 0.5 + hwState.carX * width * 0.16 + rand(-40, 40), y: height * 0.85, vx: rand(-180, 180), vy: rand(-140, 20), life: 1, color: '#ff6e40' });
            }
          }
        }
      } else if (cat === 'wind') {
        smooth.windVel += dir * s * 7.5;
        if (activeId === 'highway') hwState.carVx += dir * s * 0.75;
        if (activeId === 'terrain3d') t3State.boat.vx += dir * s * 0.45;
      } else if (cat === 'steer') {
        if (activeId === 'highway') hwState.curveCurrent = clamp(hwState.curveCurrent + dir * s * 0.65, -2.5, 2.5);
        if (activeId === 'terrain3d') t3State.bank = clamp(t3State.bank + dir * s * 0.12, -0.24, 0.24);
        if (activeId === 'citadel') stepCitadelCA(citState.caRule);
      } else if (cat === 'surge') {
        smooth.kickVel += dir * s * 0.85;
        if (activeId === 'highway') hwState.speed += dir * s * 10;
        if (activeId === 'terrain3d') t3State.flyZ += Math.max(0, dir) * s * 0.35;
      } else if (cat === 'patch-add') {
        gesture.cableGlow = 1.5;
        gesture.lightShift = clamp(gesture.lightShift + 0.48, -1, 1.15);
      } else if (cat === 'patch-remove') {
        gesture.cableGlow = 0.2;
        gesture.lightShift = clamp(gesture.lightShift - 0.38, -1, 1.15);
        gesture.shake = Math.min(1.0, gesture.shake + 0.35);
      }
    }

    function notifyGesture(ev) {
      if (!ev) return;
      const inst = ev.instrumentId || 'mother32';
      const col = SYNTH_COLORS[inst] || SYNTH_COLORS.mother32;
      const synthTag = col.label;
      gesture.instrumentId = inst;

      // Capture pre-gesture audio baseline when a new gesture starts so drags accumulate full sonic delta!
      if (gesture.impactWindow <= 0.05 || !gesture.snapshot) {
        gesture.snapshot = { ...audioBaseline };
        gesture.peakImpact = 0;
        gesture.impactTriggeredSurge = false;
        gesture.impactTriggeredTransition = false;
      }
      gesture.impactWindow = 0.58;
      gesture.badgeLife = 2.6;

      // Immediate world-native response; scales up dramatically with real measured audioImpact!
      const audioLive = smooth.mix > 0.025;
      const rawKnobScale = clamp(Math.abs(ev.delta || 0.06) * 4.2 + 0.10, 0.12, 0.6);

      if (ev.kind === 'patch-add') {
        gesture.category = 'patch-add';
        gesture.direction = 1;
        gesture.energy = clamp(gesture.energy + (audioLive ? 0.35 : 0.75), 0, 1.6);
        gesture.baseBadge = `⚡ PATCHED ${ev.label}`;
        gesture.badge = `${gesture.baseBadge}  ·  CONDUIT ENERGIZED (+SHIELD)`;
        applyWorldGestureImpulse('patch-add', 1, 0.85);
        healHero(18, width * 0.5, height * 0.58, 'CONDUIT +18%');
        hwState.hazards.forEach(h => { if (h.z < 36) h.z = HIGHWAY_SEGMENTS + rand(15, 40); });
        t3State.reefs.forEach(r => { if (r.z < 0.45) r.z = 1.05 + rand(0.1, 0.4); });
      } else if (ev.kind === 'patch-remove') {
        gesture.category = 'patch-remove';
        gesture.direction = -1;
        gesture.energy = clamp(gesture.energy + (audioLive ? 0.3 : 0.6), 0, 1.6);
        gesture.baseBadge = `✕ SEVERED ${ev.label}`;
        gesture.badge = `${gesture.baseBadge}  ·  CONDUIT CUT`;
        applyWorldGestureImpulse('patch-remove', -1, 0.7);
      } else if (ev.kind === 'random-roll') {
        gesture.category = 'patch-add';
        gesture.direction = 1;
        gesture.energy = 1.35;
        gesture.baseBadge = `🎲 ROLLED ${String(ev.label || 'SMART PATCH').toUpperCase()}`;
        gesture.badge = `${gesture.baseBadge}  ·  SCENE REBUILD`;
        applyWorldGestureImpulse('patch-add', 1, 1.2);
        if (selectedMode === 'journey' && morphProgress >= 1 && journeyTimer > 2.5) {
          triggerWorldTransition(JOURNEY_ORDER[(journeyIndex + 1) % JOURNEY_ORDER.length], 'SMART PATCH SHIFT');
        }
      } else {
        const cat = classifyParam(ev.parameterId);
        gesture.category = cat;
        const dir = (ev.delta || 0) >= 0 ? 1 : -1;
        const dirScale = audioLive ? clamp(0.25 + gesture.audioImpact * 1.4, 0.25, 1.65) : 0.7;
        gesture.direction = lerp(gesture.direction, dir * rawKnobScale * dirScale * 1.6, 0.55);
        gesture.energy = clamp(gesture.energy + (audioLive ? rawKnobScale * 0.3 : rawKnobScale * 0.65), 0, 1.6);
        const arrow = dir > 0 ? '↑' : '↓';
        const effectText = cat === 'cutoff'
          ? (dir > 0 ? 'HORIZON CLEARING' : 'MIST ROLLING IN')
          : cat === 'storm'
            ? (dir > 0 ? 'SWELL & STORM SURGE' : 'STORM SUBSIDING')
            : cat === 'wind'
              ? 'CROSSWIND GALE'
              : cat === 'steer'
                ? 'TERRAIN & COURSE BEND'
                : 'MOMENTUM SURGE';
        gesture.baseBadge = `${arrow} ${synthTag} ${String(ev.label || ev.parameterId).toUpperCase()} · ${effectText}`;
        gesture.badge = gesture.baseBadge;
        applyWorldGestureImpulse(cat, dir, audioLive ? rawKnobScale * 0.45 : rawKnobScale * 0.8);
      }
    }

    // Shared Gaussian starfield (Ch. 0) used across Highway, 3D Terrain, and Parallax.
    const stars = [];
    function initStars() {
      stars.length = 0;
      for (let i = 0; i < 150; i += 1) {
        stars.push({
          x: Math.random(),
          y: clamp(Math.abs(randGaussian()) * 0.22, 0.01, 0.56),
          r: rand(0.6, 2.0),
          phase: rand(0, TAU),
          twinkle: rand(0.8, 3.2)
        });
      }
    }

    // -----------------------------------------------------------------------
    // WORLD 1 STATE: Midnight Synth Highway (OutRun Pseudo-3D + Ch. 7 CA + Ch. 11 Neuro-Cruiser)
    // -----------------------------------------------------------------------
    const HIGHWAY_SEGMENTS = 120;
    const hwState = {
      zPos: 0,
      speed: 14,
      curveTarget: 0,
      curveCurrent: 0,
      hillPhase: 0,
      carX: 0,
      carVx: 0,
      carBank: 0,
      brain: new MiniBrain(5, 6, 1),
      sensorReads: [0, 0, 0, 0, 0],
      rings: [], // Subharmonicon energy rings on the road
      hazards: [], // DFAM oncoming hazard barriers/pylons the car must dodge!
      sparks: [], // DFAM exhaust & speed particles
      thrusterSide: 0, // -1 left jet, +1 right jet when frantically juking
      caRow: new Uint8Array(32),
      caHistory: [],
      caTimer: 0,
      ringsCollected: 0
    };
    function initHighway() {
      hwState.caRow.fill(0);
      hwState.caRow[16] = 1;
      hwState.caHistory = [];
      for (let i = 0; i < 40; i += 1) stepHighwayCA(90);
      hwState.rings = [];
      for (let i = 0; i < 3; i += 1) {
        hwState.rings.push({ z: 28 + i * 32, x: rand(-0.55, 0.55), hue: 195 + i * 14 });
      }
      hwState.hazards = [];
      for (let i = 0; i < 5; i += 1) {
        hwState.hazards.push({ z: 22 + i * 22, x: rand(-0.66, 0.66), width: rand(0.18, 0.26), dodged: false });
      }
      hwState.sparks = [];
    }
    function stepHighwayCA(ruleNum) {
      const next = new Uint8Array(hwState.caRow.length);
      const n = hwState.caRow.length;
      for (let i = 0; i < n; i += 1) {
        const l = hwState.caRow[(i - 1 + n) % n];
        const c = hwState.caRow[i];
        const r = hwState.caRow[(i + 1) % n];
        const idx = (l << 2) | (c << 1) | r;
        next[i] = (ruleNum >> idx) & 1;
      }
      hwState.caRow = next;
      hwState.caHistory.unshift(next);
      if (hwState.caHistory.length > 44) hwState.caHistory.pop();
    }

    // -----------------------------------------------------------------------
    // WORLD 2 STATE: 3D Perlin Terrain Odyssey (Coding Train #11 + Ch. 5 Boids + Ch. 8 Lightning)
    // -----------------------------------------------------------------------
    const t3State = {
      flyZ: 0,
      bank: 0,
      seismicWaves: [], // { z, amp }
      boids3d: [],
      bolts: [], // fractal lightning branches
      // Independent struggling Storm Skiff (boat on the heaving 3D Perlin terrain!)
      boat: { x: 0, vx: 0, roll: 0, pitch: 0, sailBillow: 0, wake: [] },
      reefs: [], // jagged glowing reefs rushing down the 3D mesh
      buoys: [], // Subharmonicon safe-channel buoys
      spray: []  // water/ember spray particles
    };
    function initTerrain3d() {
      t3State.boids3d = [];
      for (let i = 0; i < 20; i += 1) {
        t3State.boids3d.push({
          x: rand(-1.3, 1.3),
          y: rand(0.16, 0.45),
          z: rand(0.22, 0.95),
          vx: rand(-0.22, 0.22),
          vy: rand(-0.08, 0.08),
          vz: rand(-0.1, 0.1),
          wing: rand(0, TAU)
        });
      }
      t3State.boat = { x: 0, vx: 0, roll: 0, pitch: 0, sailBillow: 0, wake: [] };
      t3State.reefs = [];
      for (let i = 0; i < 6; i += 1) {
        t3State.reefs.push({ x: rand(-0.48, 0.48), z: 0.22 + i * 0.16, h: rand(0.45, 0.9), dodged: false });
      }
      t3State.buoys = [];
      for (let i = 0; i < 3; i += 1) {
        t3State.buoys.push({ x: rand(-0.4, 0.4), z: 0.35 + i * 0.28 });
      }
      t3State.spray = [];
      t3State.seismicWaves = [];
      t3State.bolts = [];
    }

    // -----------------------------------------------------------------------
    // WORLD 3 STATE: Endless 2D Parallax Expedition (Ch. 0, 2, 3, 6, 8 L-Systems, 9–11 Gliders)
    // -----------------------------------------------------------------------
    const pxState = {
      scrollX: 0,
      trees: [],
      gliders: [],
      lanterns: [],
      particles: [],
      // Independent struggling Wayfarer on a hover-skiff with Verlet fluttering cloak!
      wayfarer: { x: 320, y: 420, vy: 0, pitch: 0, jet: 0, scarf: [] },
      meteors: [] // falling DFAM storm shards
    };
    function initParallax() {
      pxState.trees = [];
      for (let i = 0; i < 16; i += 1) {
        pxState.trees.push({
          worldX: i * 115 + rand(-25, 25),
          seed: rand(0, 100),
          scale: rand(0.75, 1.35),
          depth: Math.random() < 0.45 ? 4 : 3,
          hueShift: rand(-18, 18)
        });
      }
      pxState.gliders = [];
      for (let i = 0; i < 5; i += 1) {
        pxState.gliders.push({
          x: rand(width * 0.18, width * 0.78),
          y: rand(height * 0.22, height * 0.44),
          vx: rand(0.5, 1.4),
          vy: 0,
          dna: { span: rand(12, 20), hue: rand(36, 56), freq: rand(5, 9), reach: rand(90, 150) },
          brain: new MiniBrain(4, 5, 2),
          wingPhase: rand(0, TAU),
          trail: []
        });
      }
      pxState.lanterns = [];
      for (let i = 0; i < 9; i += 1) {
        pxState.lanterns.push({
          x: rand(0, width),
          y: rand(height * 0.34, height * 0.62),
          r: rand(5, 9),
          phase: rand(0, TAU)
        });
      }
      pxState.wayfarer = {
        x: width * 0.28,
        y: height * 0.54,
        vy: 0,
        pitch: 0,
        jet: 0,
        scarf: Array.from({ length: 7 }, (_, i) => ({ x: width * 0.28 - i * 9, y: height * 0.54 }))
      };
      pxState.meteors = [];
      for (let i = 0; i < 4; i += 1) {
        pxState.meteors.push({ x: rand(width * 0.4, width * 1.2), y: rand(-140, 80), vx: rand(-260, -170), vy: rand(150, 230), dodged: false });
      }
      pxState.particles = [];
    }

    // -----------------------------------------------------------------------
    // WORLD 4 STATE: MilkDrop Warp Cathedral (Winamp Feedback + Ch. 7 Life + Ch. 6 Springs)
    // -----------------------------------------------------------------------
    const LIFE_COLS = 36;
    const LIFE_ROWS = 20;
    const mdState = {
      angle: 0,
      ringSprings: [
        { r: 120, v: 0, target: 120 },
        { r: 210, v: 0, target: 210 },
        { r: 300, v: 0, target: 300 }
      ],
      lifeGrid: new Uint8Array(LIFE_COLS * LIFE_ROWS),
      lifeNext: new Uint8Array(LIFE_COLS * LIFE_ROWS),
      lifeTimer: 0,
      sparks: [],
      // Independent struggling MOTH-09 core pilot fighting expanding iris blades!
      moth: { ang: 0, r: 190, vr: 0, vang: 0, wing: 0, burst: 0 },
      irises: [] // { r, gapAng, gapWidth, speed, passed }
    };
    function seedLife(grid, cols, rows, density = 0.22) {
      for (let i = 0; i < cols * rows; i += 1) {
        grid[i] = Math.random() < density ? 1 : 0;
      }
    }
    function stepLife(grid, next, cols, rows) {
      for (let y = 0; y < rows; y += 1) {
        for (let x = 0; x < cols; x += 1) {
          let neighbors = 0;
          for (let dy = -1; dy <= 1; dy += 1) {
            for (let dx = -1; dx <= 1; dx += 1) {
              if (dx === 0 && dy === 0) continue;
              const nx = (x + dx + cols) % cols;
              const ny = (y + dy + rows) % rows;
              neighbors += grid[ny * cols + nx];
            }
          }
          const idx = y * cols + x;
          const alive = grid[idx];
          next[idx] = alive ? (neighbors === 2 || neighbors === 3 ? 1 : 0) : (neighbors === 3 ? 1 : 0);
        }
      }
      grid.set(next);
    }

    // -----------------------------------------------------------------------
    // WORLD 5 STATE: Neuroevolution Biosphere (NoC 2e Ch. 5–11 Ecosystem + Verlet Spine)
    // -----------------------------------------------------------------------
    const BIO_COLS = 40;
    const BIO_ROWS = 22;
    const bioState = {
      lifeGrid: new Uint8Array(BIO_COLS * BIO_ROWS),
      lifeNext: new Uint8Array(BIO_COLS * BIO_ROWS),
      lifeTimer: 0,
      bloops: [],
      spores: [],
      ripples: [],
      leviathan: [], // Ch. 6 Verlet articulated spine (14 segments)
      levHead: { pos: new Vec2(320, 260), vel: new Vec2(2, 0.5) },
      hazards: [], // Toxic FM/Resonance pressure blooms!
      decoyBurst: 0,
      generation: 1,
      births: 0
    };
    function spawnBloop(x, y, parent = null) {
      const dna = parent ? {
        size: clamp(parent.dna.size + randGaussian() * 1.4, 7, 17),
        hue: (parent.dna.hue + randGaussian() * 14 + 360) % 360,
        speed: clamp(parent.dna.speed + randGaussian() * 0.3, 1.8, 5.2),
        sensor: clamp(parent.dna.sensor + randGaussian() * 12, 75, 190),
        finRate: clamp(parent.dna.finRate + randGaussian() * 0.8, 4, 12)
      } : {
        size: rand(8.5, 14.5),
        hue: rand(34, 62),
        speed: rand(2.3, 4.2),
        sensor: rand(95, 165),
        finRate: rand(5, 10)
      };
      return {
        pos: new Vec2(x, y),
        vel: new Vec2(rand(-1.8, 1.8), rand(-1.8, 1.8)),
        dna,
        brain: new MiniBrain(5, 6, 2, parent ? parent.brain : null, 0.16),
        energy: parent ? 0.82 : rand(0.65, 1.0),
        age: 0,
        gen: parent ? parent.gen + 1 : 1,
        tailPhase: rand(0, TAU),
        sensors: [0, 0, 0, 0, 0]
      };
    }
    function initBiosphere() {
      seedLife(bioState.lifeGrid, BIO_COLS, BIO_ROWS, 0.18);
      bioState.bloops = [];
      for (let i = 0; i < 20; i += 1) {
        bioState.bloops.push(spawnBloop(rand(140, width - 140), rand(110, height - 110)));
      }
      bioState.spores = [];
      for (let i = 0; i < 24; i += 1) {
        bioState.spores.push({
          x: rand(120, width - 120),
          y: rand(90, height - 90),
          r: rand(4, 9),
          energy: 1,
          phase: rand(0, TAU)
        });
      }
      bioState.leviathan = [];
      for (let i = 0; i < 14; i += 1) {
        bioState.leviathan.push({ x: 300 - i * 16, y: 260, px: 300 - i * 16, py: 260 });
      }
      bioState.levHead.pos = new Vec2(300, 260);
      bioState.levHead.vel = new Vec2(2.2, 0.6);
      bioState.generation = 1;
      bioState.births = 0;
      bioState.ripples = [];
    }

    // -----------------------------------------------------------------------
    // WORLD 6 STATE: Automata & Pendulum Citadel (Ch. 3 Double Pendulum, Ch. 6 Verlet, Ch. 7 CA, Ch. 10 NN)
    // -----------------------------------------------------------------------
    const CIT_CA_COLS = 96;
    const CIT_CA_ROWS = 54;
    const citState = {
      caRows: [],
      caRule: 90,
      caTimer: 0,
      pendulums: [],
      chains: [], // Verlet hanging chains (Ch. 6)
      traces: [[], [], []],
      // Independent struggling Spark-Walker dodging chaotic double pendulums!
      walker: { x: 640, y: 540, vx: 110, vy: 0, onGround: true, jumpCool: 0, trail: [] },
      sanctuary: { x: 900, y: 460 }
    };
    function stepCitadelCA(ruleNum) {
      const prev = citState.caRows[0] || new Uint8Array(CIT_CA_COLS);
      const next = new Uint8Array(CIT_CA_COLS);
      let activeCount = 0;
      for (let i = 0; i < CIT_CA_COLS; i += 1) {
        const l = prev[(i - 1 + CIT_CA_COLS) % CIT_CA_COLS];
        const c = prev[i];
        const r = prev[(i + 1) % CIT_CA_COLS];
        const bit = (ruleNum >> ((l << 2) | (c << 1) | r)) & 1;
        next[i] = bit;
        activeCount += bit;
      }
      if (activeCount < 3 || activeCount > CIT_CA_COLS - 3) {
        next[Math.floor(CIT_CA_COLS * 0.5)] = 1;
        next[Math.floor(CIT_CA_COLS * 0.25)] = 1;
        next[Math.floor(CIT_CA_COLS * 0.75)] = 1;
      }
      citState.caRows.unshift(next);
      if (citState.caRows.length > CIT_CA_ROWS) citState.caRows.pop();
    }
    function initCitadel() {
      citState.caRows = [];
      const seed = new Uint8Array(CIT_CA_COLS);
      seed[Math.floor(CIT_CA_COLS / 2)] = 1;
      citState.caRows.push(seed);
      for (let i = 0; i < CIT_CA_ROWS - 1; i += 1) stepCitadelCA(90);
      citState.pendulums = [
        { id: 'dfam', xRatio: 0.25, a1: 1.9, a2: 2.3, v1: 0, v2: 0, l1: 112, l2: 105, m1: 14, m2: 12, color: SYNTH_COLORS.dfam },
        { id: 'mother32', xRatio: 0.50, a1: -1.6, a2: 1.4, v1: 0, v2: 0, l1: 128, l2: 118, m1: 14, m2: 11, color: SYNTH_COLORS.mother32 },
        { id: 'subharmonicon', xRatio: 0.75, a1: 2.1, a2: -1.8, v1: 0, v2: 0, l1: 112, l2: 105, m1: 14, m2: 12, color: SYNTH_COLORS.subharmonicon }
      ];
      citState.traces = [[], [], []];
      citState.chains = [];
      for (let c = 0; c < 2; c += 1) {
        const pts = [];
        for (let i = 0; i < 14; i += 1) {
          const t = i / 13;
          const x = lerp(width * (0.25 + c * 0.25), width * (0.50 + c * 0.25), t);
          const y = height * 0.26 + Math.sin(t * Math.PI) * 55;
          pts.push({ x, y, px: x, py: y });
        }
        citState.chains.push(pts);
      }
      citState.walker = { x: width * 0.5, y: height * 0.72, vx: 115, vy: 0, onGround: true, jumpCool: 0, trail: [] };
      citState.sanctuary = { x: width * 0.76, y: height * 0.62 };
    }

    function initAllWorlds() {
      initStars();
      initHighway();
      initTerrain3d();
      initParallax();
      seedLife(mdState.lifeGrid, LIFE_COLS, LIFE_ROWS, 0.24);
      mdState.moth = { ang: 0, r: 195, vr: 0, vang: 0, wing: 0, burst: 0 };
      mdState.irises = [
        { r: 55, gapAng: rand(0, TAU), gapWidth: 0.72, speed: 120, passed: false },
        { r: 190, gapAng: rand(0, TAU), gapWidth: 0.68, speed: 120, passed: false }
      ];
      initBiosphere();
      bioState.hazards = [];
      initCitadel();
    }

    function resize(w, h) {
      width = Math.max(320, Math.round(w));
      height = Math.max(180, Math.round(h));
      canvas.width = width;
      canvas.height = height;
      sceneCanvas.width = width;
      sceneCanvas.height = height;
      feedbackCanvas.width = width;
      feedbackCanvas.height = height;
      prevCanvas.width = width;
      prevCanvas.height = height;
      feedbackCtx.fillStyle = '#070a10';
      feedbackCtx.fillRect(0, 0, width, height);
      initAllWorlds();
    }

    // -----------------------------------------------------------------------
    // UNIFIED ATMOSPHERIC PALETTE ENGINE (breathes smoothly with Moog knobs)
    // -----------------------------------------------------------------------
    function getAtmosphere(t) {
      const b = smooth.brightness; // 0 dark midnight -> 0.5 dusk -> 1 solar aurora
      const ten = smooth.tension;  // 0 calm -> 1 electric crimson/magenta
      const kick = Math.max(0, smooth.kickPos);

      const midnightTop = [6, 9, 20];
      const duskTop = [14, 11, 34];
      const dawnTop = [11, 22, 46];

      const midnightHor = [20, 32, 62];
      const duskHor = [112, 36, 78];
      const dawnHor = [235, 134, 72];

      let skyTop;
      let skyHor;
      if (b < 0.5) {
        const k = b * 2;
        skyTop = mixRgb(midnightTop, duskTop, k);
        skyHor = mixRgb(midnightHor, duskHor, k);
      } else {
        const k = (b - 0.5) * 2;
        skyTop = mixRgb(duskTop, dawnTop, k);
        skyHor = mixRgb(duskHor, dawnHor, k);
      }
      // High resonance/FM warms the horizon into electric magenta/amber.
      skyHor = mixRgb(skyHor, [215, 58, 92], ten * 0.45);

      const sunCore = mixRgb([125, 226, 255], [255, 212, 112], clamp(b * 1.15, 0, 1));
      const sunRim = mixRgb([255, 98, 132], [255, 118, 58], clamp(ten * 0.7 + kick * 0.5, 0, 1));
      const gridHue = lerp(196, 328, clamp(ten * 0.75 + 0.15 * Math.sin(t * 0.12), 0, 1));

      return { skyTop, skyHor, sunCore, sunRim, gridHue, kick };
    }

    // Diegetic sky aurora driven by live waveform (shared across Highway, 3D Terrain, Parallax).
    function drawDiegeticAurora(g, wf, yBase, amp, colorA, colorB, t) {
      g.save();
      g.globalCompositeOperation = 'screen';
      const grad = g.createLinearGradient(0, yBase - amp * 1.8, 0, yBase + amp * 1.2);
      grad.addColorStop(0, 'rgba(0,0,0,0)');
      grad.addColorStop(0.45, colorA);
      grad.addColorStop(1, 'rgba(0,0,0,0)');

      const samples = 64;
      g.beginPath();
      g.moveTo(0, yBase + amp * 1.1);
      for (let i = 0; i <= samples; i += 1) {
        const u = i / samples;
        const x = u * width;
        let wave = 0;
        if (wf && wf.length) {
          const idx = Math.min(wf.length - 1, Math.floor(u * wf.length));
          wave = wf[idx];
        }
        const drift = perlin3(u * 2.4, t * 0.16, 1.3) * amp * 0.75;
        const y = yBase + drift - wave * amp * 2.4;
        g.lineTo(x, y);
      }
      g.lineTo(width, yBase + amp * 1.1);
      g.closePath();
      g.fillStyle = grad;
      g.fill();

      g.beginPath();
      for (let i = 0; i <= samples; i += 1) {
        const u = i / samples;
        const x = u * width;
        let wave = 0;
        if (wf && wf.length) {
          const idx = Math.min(wf.length - 1, Math.floor(u * wf.length));
          wave = wf[idx];
        }
        const drift = perlin3(u * 2.4, t * 0.16, 1.3) * amp * 0.75;
        const y = yBase + drift - wave * amp * 2.4;
        if (i === 0) g.moveTo(x, y);
        else g.lineTo(x, y);
      }
      g.strokeStyle = colorB;
      g.lineWidth = 1.8;
      g.stroke();
      g.restore();
    }

    // -----------------------------------------------------------------------
    // NARRATIVE ENGINE (cohesive story across all worlds & Journey morphs)
    // -----------------------------------------------------------------------
    function updateTelemetryAndNarrative(data, dt) {
      const lv = data.levels || { dfam: 0, mother32: 0, subharmonicon: 0, mix: 0 };
      const bands = data.bands || { bass: 0, mid: 0, treble: 0 };
      const prevDfam = smooth.dfam;
      const prevSub = smooth.sub;
      const prevM32 = smooth.m32;

      smooth.dfam = lerp(smooth.dfam, lv.dfam, 0.28);
      smooth.m32 = lerp(smooth.m32, lv.mother32, 0.20);
      smooth.sub = lerp(smooth.sub, lv.subharmonicon, 0.18);
      smooth.mix = lerp(smooth.mix, lv.mix, 0.22);
      smooth.bass = lerp(smooth.bass, bands.bass || lv.dfam * 0.8, 0.26);
      smooth.mid = lerp(smooth.mid, bands.mid || lv.mother32 * 0.75, 0.22);
      smooth.treble = lerp(smooth.treble, bands.treble || lv.subharmonicon * 0.6, 0.22);

      // Compute real-time FFT Spectral Centroid (0 = sub-bass dark, 1 = bright harmonic sheen).
      let centroid = 0.35;
      const spec = data.spectrum;
      if (spec && spec.length > 120) {
        let num = 0;
        let den = 0.0001;
        for (let i = 1; i <= 170; i += 2) {
          const mag = clamp((spec[i] + 92) / 68, 0, 1);
          const w = mag * mag;
          num += i * w;
          den += w;
        }
        centroid = clamp(num / (den * 170), 0, 1);
      }

      // Measure real Audio Impact caused by an active knob or patch gesture!
      if (gesture.impactWindow > 0 && gesture.snapshot) {
        gesture.impactWindow = Math.max(0, gesture.impactWindow - dt);
        const snap = gesture.snapshot;
        const stemNow = gesture.instrumentId === 'dfam'
          ? smooth.dfam
          : (gesture.instrumentId === 'subharmonicon' ? smooth.sub : smooth.m32);
        const stemWas = snap[gesture.instrumentId] ?? 0;
        const deltaAudio = clamp(
          1.9 * Math.abs(smooth.mix - snap.rms)
          + 1.45 * Math.abs(smooth.bass - snap.bass)
          + 1.55 * Math.abs(smooth.mid - snap.mid)
          + 1.85 * Math.abs(smooth.treble - snap.treble)
          + 1.8 * Math.abs(centroid - snap.centroid)
          + 1.5 * Math.abs(stemNow - stemWas),
          0,
          1.45
        );
        gesture.audioImpact = lerp(gesture.audioImpact, deltaAudio, 0.34);
        if (deltaAudio > gesture.peakImpact) gesture.peakImpact = deltaAudio;

        // Scale world-native physical transformation directly with real audio change magnitude!
        if (gesture.audioImpact > 0.14) {
          const pct = Math.min(100, Math.round(gesture.peakImpact * 95));
          gesture.energy = Math.max(gesture.energy, clamp(gesture.audioImpact * 1.25, 0, 1.6));
          if (gesture.baseBadge) {
            gesture.badge = gesture.peakImpact >= 0.46
              ? `⚡ ${gesture.baseBadge}  ·  MAJOR AUDIO SHIFT (+${pct}%)`
              : `${gesture.baseBadge}  ·  AUDIO SHIFT +${pct}%`;
          }
          // Drive real diegetic world physics (waves, lightning, winds, fog/sun, pendulums) proportional to audio delta!
          const dirSign = gesture.direction >= 0 ? 1 : -1;
          if (gesture.audioImpact > 0.24 && Math.random() < dt * (3 + gesture.audioImpact * 6)) {
            applyWorldGestureImpulse(gesture.category, dirSign, gesture.audioImpact * 0.9);
          }
          // Major Audio Surge (>= 0.46): big world-native physical climax (seismic swell / storm / light burst)!
          if (gesture.peakImpact >= 0.46 && !gesture.impactTriggeredSurge) {
            gesture.impactTriggeredSurge = true;
            applyWorldGestureImpulse(gesture.category, dirSign, 1.25);
            gesture.cableGlow = Math.max(gesture.cableGlow, 1.1);
            smooth.kickVel += 0.85;
          }
          // Massive Audio Transformation (>= 0.58) in Endless Journey cues a Tear-Down -> Build-Up transition!
          if (
            selectedMode === 'journey'
            && morphProgress >= 1
            && journeyTimer >= 9
            && gesture.peakImpact >= 0.58
            && !gesture.impactTriggeredTransition
          ) {
            gesture.impactTriggeredTransition = true;
            triggerWorldTransition(
              JOURNEY_ORDER[(journeyIndex + 1) % JOURNEY_ORDER.length],
              `CUED BY AUDIO SURGE (+${pct}%)`
            );
          }
        }
      } else {
        gesture.audioImpact *= Math.pow(0.12, dt);
        // Track smooth rolling baseline when not inside a gesture measurement window.
        audioBaseline.rms = lerp(audioBaseline.rms, smooth.mix, 0.08);
        audioBaseline.bass = lerp(audioBaseline.bass, smooth.bass, 0.08);
        audioBaseline.mid = lerp(audioBaseline.mid, smooth.mid, 0.08);
        audioBaseline.treble = lerp(audioBaseline.treble, smooth.treble, 0.08);
        audioBaseline.centroid = lerp(audioBaseline.centroid, centroid, 0.08);
        audioBaseline.dfam = lerp(audioBaseline.dfam, smooth.dfam, 0.08);
        audioBaseline.mother32 = lerp(audioBaseline.mother32, smooth.m32, 0.08);
        audioBaseline.subharmonicon = lerp(audioBaseline.subharmonicon, smooth.sub, 0.08);
      }

      const dfamStepChanged = data.steps?.dfam !== undefined && data.steps.dfam !== smooth.lastDfamStep && data.steps.dfam >= 0;
      const m32StepChanged = data.steps?.mother32 !== undefined && data.steps.mother32 !== smooth.lastM32Step && data.steps.mother32 >= 0;
      const subStepChanged = data.steps?.subharmonicon !== undefined && data.steps.subharmonicon !== smooth.lastSubStep && data.steps.subharmonicon >= 0;
      smooth.lastDfamStep = data.steps?.dfam ?? -1;
      smooth.lastM32Step = data.steps?.mother32 ?? -1;
      smooth.lastSubStep = data.steps?.subharmonicon ?? -1;

      const hit = Math.max(0, lv.dfam - prevDfam) * 2.6 + (dfamStepChanged && lv.dfam > 0.08 ? 0.52 : 0);
      smooth.dfamTransient = Math.max(smooth.dfamTransient * Math.pow(0.05, dt), clamp(hit, 0, 1.35));
      if (hit > 0.24) {
        narrative.totalHits += 1;
        smooth.kickVel += Math.min(1.6, hit * 1.45);
      }

      const subHit = Math.max(0, lv.subharmonicon - prevSub) * 2.1 + (subStepChanged && lv.subharmonicon > 0.06 ? 0.48 : 0);
      smooth.subPulse = Math.max(smooth.subPulse * Math.pow(0.11, dt), clamp(subHit, 0, 1.2));

      const m32Hit = Math.max(0, lv.mother32 - prevM32) * 2.1 + (m32StepChanged && lv.mother32 > 0.06 ? 0.42 : 0);
      smooth.m32Pulse = Math.max(smooth.m32Pulse * Math.pow(0.13, dt), clamp(m32Hit, 0, 1.2));

      // Ch. 3 Harmonic Spring-Damper for beat-reactive camera/suspension bounce!
      const kSpring = 140;
      const damping = 14;
      const kickAcc = -kSpring * smooth.kickPos - damping * smooth.kickVel;
      smooth.kickVel += kickAcc * dt;
      smooth.kickPos = clamp(smooth.kickPos + smooth.kickVel * dt, -0.35, 0.85);

      const m32K = data.knobs?.mother32 || {};
      const dfamK = data.knobs?.dfam || {};
      const subK = data.knobs?.subharmonicon || {};

      const targetWind = Math.sin(elapsed * (0.8 + (m32K.lfoRate ?? 0.4) * 5.2)) * (0.4 + (m32K.vcfMod ?? 0.3) * 1.4) + smooth.dfamTransient * 1.2;
      const windAcc = -38 * (smooth.windPos - targetWind) - 8 * smooth.windVel;
      smooth.windVel += windAcc * dt;
      smooth.windPos += smooth.windVel * dt;

      const avgCutoff = ((dfamK.cutoff ?? 0.5) + (m32K.cutoff ?? 0.5) + (subK.cutoff ?? 0.5)) / 3;
      const tension = ((dfamK.resonance ?? 0) + (m32K.resonance ?? 0) + (subK.resonance ?? 0) + Math.abs((dfamK.fm ?? 0.5) - 0.5) * 1.8) / 3.4;
      smooth.brightness = lerp(smooth.brightness, clamp(avgCutoff, 0, 1), 0.06);
      smooth.tension = lerp(smooth.tension, clamp(tension, 0, 1), 0.06);

      // Compute Narrative Act + World-Specific Story Caption.
      const activeSynths = [smooth.dfam > 0.05, smooth.m32 > 0.05, smooth.sub > 0.05].filter(Boolean).length;
      const cables = data.patches || [];
      const crossCables = cables.filter(p => p.from?.instrumentId !== p.to?.instrumentId);
      const energy = clamp((smooth.dfam + smooth.m32 + smooth.sub) / 2.2, 0, 1);
      narrative.peakEnergy = Math.max(narrative.peakEnergy * 0.996, energy);

      if (activeSynths === 0) {
        narrative.act = 'Prologue';
        narrative.actTag = 'PROLOGUE · HORIZON IDLE';
      } else if (activeSynths === 1) {
        narrative.act = 'Act I';
        narrative.actTag = 'ACT I · FIRST SIGNAL';
      } else if (energy > 0.58 || smooth.tension > 0.52) {
        narrative.act = 'Act III';
        narrative.actTag = 'ACT III · OVERDRIVE SURGE';
      } else if (crossCables.length >= 2) {
        narrative.act = 'Act II';
        narrative.actTag = 'ACT II · SYMBIOSIS';
      } else if (smooth.brightness < 0.34) {
        narrative.act = 'Act II';
        narrative.actTag = 'ACT II · NIGHTFALL VALLEY';
      } else {
        narrative.act = 'Act II';
        narrative.actTag = 'ACT II · CONVERGENCE';
      }

      const activeWorld = currentActiveWorldId();
      const heroNames = {
        highway: 'INTERCEPTOR-01',
        terrain3d: 'STORM SKIFF',
        parallax: 'THE WAYFARER',
        milkdrop: 'MOTH-09',
        biosphere: 'THE MATRIARCH',
        citadel: 'SPARK-WALKER'
      };
      hero.name = heroNames[activeWorld] || 'SURVIVOR';

      // Decay live direct-touch gesture & hero combat timers smoothly.
      gesture.energy *= Math.pow(0.24, dt);
      gesture.direction *= Math.pow(0.18, dt);
      gesture.lightShift *= Math.pow(0.32, dt);
      gesture.cableGlow *= Math.pow(0.22, dt);
      gesture.shake *= Math.pow(0.05, dt);
      gesture.badgeLife = Math.max(0, gesture.badgeLife - dt);
      hero.hurtFlash *= Math.pow(0.06, dt);
      hero.healFlash *= Math.pow(0.12, dt);
      hero.invuln = Math.max(0, hero.invuln - dt);
      hero.calloutLife = Math.max(0, hero.calloutLife - dt);
      if (hero.calloutLife <= 0 && hero.invuln <= 0) {
        hero.state = hero.hull < 35 ? 'CRITICAL' : (hero.hull < 70 ? 'STRUGGLING' : 'HOLDING');
      }

      const r1 = rhythmDiv(subK, 0, 4);
      const r2 = rhythmDiv(subK, 1, 5);
      const subSummary = `÷${r1}/÷${r2}`;
      const cableSummary = crossCables.length
        ? `${crossCables.length} cross-synth cable${crossCables.length === 1 ? '' : 's'}`
        : `${cables.length} local cable${cables.length === 1 ? '' : 's'}`;

      if (activeSynths === 0) {
        narrative.caption = 'Start Audio and press Run — turn any knob or plug a cable to test the survivor.';
      } else if (activeWorld === 'highway') {
        narrative.caption = hero.hull < 55
          ? `INTERCEPTOR-01 damaged (${Math.round(hero.hull)}%)! Weaving DFAM pylons under M-32 gales, hunting cyan repair gates.`
          : `INTERCEPTOR-01 battles DFAM hazard pylons & M-32 crosswinds (${hero.closeCalls} close calls) under ${cableSummary}.`;
      } else if (activeWorld === 'terrain3d') {
        narrative.caption = hero.hull < 55
          ? `STORM SKIFF taking water (${Math.round(hero.hull)}%)! Fighting 3D Perlin rogue crests & glowing reefs toward cyan buoys.`
          : `STORM SKIFF rides the heaving 3D Perlin swell shaped by ${subSummary} — dodging reefs (${hero.closeCalls} close calls).`;
      } else if (activeWorld === 'parallax') {
        narrative.caption = `THE WAYFARER skims jagged Perlin cliffs & DFAM storm shards in M-32 gales, chasing ${subSummary} refuge lanterns.`;
      } else if (activeWorld === 'milkdrop') {
        narrative.caption = `MOTH-09 fights the ${Math.max(3, Math.min(8, r1))}× MilkDrop vortex — threading rotating crimson iris blades (${hero.closeCalls} dodged).`;
      } else if (activeWorld === 'biosphere') {
        narrative.caption = `THE MATRIARCH (Gen ${bioState.generation}) evades the DFAM Verlet leviathan & FM blooms on a Game of Life reef.`;
      } else {
        narrative.caption = `SPARK-WALKER leaps across Wolfram Rule ${citState.caRule} ledges, dodging chaotic double-pendulum scythes (${hero.closeCalls} dodged).`;
      }

      // Advance Endless Journey auto-director with physical Tear-Down -> Build-Up transitions!
      if (morphProgress < 1) {
        morphProgress = Math.min(1, morphProgress + dt / MORPH_DURATION_SEC);
      }
      if (selectedMode === 'journey') {
        journeyTimer += dt;
        const holdDuration = activeSynths > 0 ? JOURNEY_HOLD_SEC : JOURNEY_HOLD_SEC * 1.3;
        if (morphProgress >= 1 && journeyTimer >= holdDuration && (smooth.subPulse > 0.25 || smooth.dfamTransient > 0.25 || journeyTimer >= holdDuration + 5)) {
          triggerWorldTransition(
            JOURNEY_ORDER[(journeyIndex + 1) % JOURNEY_ORDER.length],
            'JOURNEY CHAPTER SHIFT'
          );
        }
      }
    }

    function currentActiveWorldId() {
      return selectedMode === 'journey' ? JOURNEY_ORDER[journeyIndex] : selectedMode;
    }

    // =========================================================================
    // WORLD 1: MIDNIGHT SYNTH HIGHWAY (OutRun Pseudo-3D + Ch. 7 CA + Ch. 11)
    // =========================================================================
    function renderHighway(g, data, dt) {
      const atm = getAtmosphere(elapsed);
      const m32K = data.knobs?.mother32 || {};
      const dfamK = data.knobs?.dfam || {};
      const subK = data.knobs?.subharmonicon || {};
      const cables = data.patches || [];
      const crossCables = cables.filter(p => p.from?.instrumentId !== p.to?.instrumentId);

      // Speed driven by master BPM + DFAM energy + live knob surge!
      const baseSpeed = (data.masterBpm || 110) * 0.14;
      const boost = smooth.dfam * 16 + Math.max(0, smooth.kickPos) * 20 + (gesture.category === 'surge' ? gesture.energy * 14 : 0);
      hwState.speed = lerp(hwState.speed, baseSpeed + boost, 0.14);
      hwState.zPos += hwState.speed * dt;
      hwState.hillPhase += hwState.speed * 0.032 * dt;

      // Sweeping curves whipped immediately when you twist Pitch/LFO/Cutoff knobs!
      const lfoWave = Math.sin(elapsed * (0.35 + (m32K.lfoRate ?? 0.35) * 1.4));
      const pitchBias = ((m32K.frequency ?? 0.5) - 0.5) * 1.8;
      const touchWhip = (gesture.category === 'steer' || gesture.category === 'wind') ? gesture.direction * 1.35 : 0;
      hwState.curveTarget = (lfoWave * 1.15 + pitchBias) * (0.55 + smooth.m32 * 0.75) + touchWhip;
      hwState.curveCurrent = lerp(hwState.curveCurrent, hwState.curveTarget, 0.08);

      // Step Wolfram CA roadside towers on Subharmonicon pulses!
      const caRules = [90, 30, 110, 73, 150];
      const ruleIdx = (rhythmDiv(subK, 0, 4) + rhythmDiv(subK, 1, 5)) % caRules.length;
      hwState.caTimer += dt * (1.2 + smooth.sub * 3.5);
      if (hwState.caTimer > 0.35 || smooth.subPulse > 0.55) {
        hwState.caTimer = 0;
        stepHighwayCA(caRules[ruleIdx]);
      }

      // Horizon line bounces subtly with spring suspension + hill crest.
      const horizonY = height * (0.455 + Math.sin(hwState.hillPhase) * 0.035 - smooth.kickPos * 0.018);

      // 1. Sky gradient + Gaussian stars.
      const skyGrad = g.createLinearGradient(0, 0, 0, horizonY + 12);
      skyGrad.addColorStop(0, rgba(atm.skyTop[0], atm.skyTop[1], atm.skyTop[2], 1));
      skyGrad.addColorStop(0.68, rgba(lerp(atm.skyTop[0], atm.skyHor[0], 0.5), lerp(atm.skyTop[1], atm.skyHor[1], 0.5), lerp(atm.skyTop[2], atm.skyHor[2], 0.5), 1));
      skyGrad.addColorStop(1, rgba(atm.skyHor[0], atm.skyHor[1], atm.skyHor[2], 1));
      g.fillStyle = skyGrad;
      g.fillRect(0, 0, width, horizonY + 14);

      for (const s of stars) {
        const sy = s.y * height;
        if (sy > horizonY - 8) continue;
        const tw = 0.35 + 0.65 * (0.5 + 0.5 * Math.sin(elapsed * s.twinkle + s.phase));
        g.fillStyle = `rgba(226, 238, 255, ${(tw * (0.85 - smooth.brightness * 0.35)).toFixed(3)})`;
        g.fillRect(s.x * width, sy, s.r, s.r);
      }

      // 2. Giant Subharmonicon Sliced Synthwave Sun + Polyrhythm Orbital Rings!
      const sunX = width * 0.5 - hwState.curveCurrent * 68;
      const sunY = horizonY - height * (0.11 + smooth.brightness * 0.06);
      const sunR = 78 + smooth.sub * 28 + Math.max(0, smooth.kickPos) * 14;

      // Halo glow.
      const halo = g.createRadialGradient(sunX, sunY, sunR * 0.3, sunX, sunY, sunR * 2.5);
      halo.addColorStop(0, rgba(atm.sunCore[0], atm.sunCore[1], atm.sunCore[2], 0.42));
      halo.addColorStop(0.45, rgba(atm.sunRim[0], atm.sunRim[1], atm.sunRim[2], 0.16));
      halo.addColorStop(1, 'rgba(0,0,0,0)');
      g.fillStyle = halo;
      g.beginPath();
      g.arc(sunX, sunY, sunR * 2.5, 0, TAU);
      g.fill();

      // Sliced sun disc (clipped above horizon).
      g.save();
      g.beginPath();
      g.rect(0, 0, width, horizonY);
      g.clip();
      const sunGrad = g.createLinearGradient(sunX, sunY - sunR, sunX, sunY + sunR);
      sunGrad.addColorStop(0, rgba(atm.sunCore[0], atm.sunCore[1], atm.sunCore[2], 0.98));
      sunGrad.addColorStop(0.55, rgba(atm.sunRim[0], atm.sunRim[1], atm.sunRim[2], 0.96));
      sunGrad.addColorStop(1, 'rgba(130, 26, 98, 0.92)');
      g.fillStyle = sunGrad;
      g.beginPath();
      g.arc(sunX, sunY, sunR, 0, TAU);
      g.fill();

      // Classic OutRun sun scanline slices (count shifts with Subharmonicon sub-divisor).
      g.fillStyle = rgba(atm.skyHor[0] * 0.7, atm.skyHor[1] * 0.55, atm.skyHor[2] * 0.8, 0.92);
      for (let i = 0; i < 6; i += 1) {
        const sy = sunY + sunR * (0.12 + i * 0.15) + ((elapsed * 10) % (sunR * 0.15)) * 0.4;
        const sh = 2 + i * 1.9;
        g.fillRect(sunX - sunR - 4, sy, sunR * 2 + 8, sh);
      }

      // Subharmonicon polyrhythm rings orbiting the sun.
      const subDiv1 = Math.max(1, subK.sub1Div ?? 4);
      const subDiv2 = Math.max(1, subK.sub2Div ?? 3);
      for (let k = 0; k < 2; k += 1) {
        const rr = sunR * (1.28 + k * 0.24 + smooth.subPulse * 0.1);
        g.strokeStyle = k === 0 ? 'rgba(84, 214, 255, 0.32)' : 'rgba(242, 193, 78, 0.24)';
        g.lineWidth = 1.4;
        g.beginPath();
        g.ellipse(sunX, sunY, rr, rr * 0.34, (k === 0 ? 0.18 : -0.14) + Math.sin(elapsed * 0.3) * 0.06, 0, TAU);
        g.stroke();
        const nodes = Math.min(8, k === 0 ? subDiv1 : subDiv2);
        for (let n = 0; n < nodes; n += 1) {
          const ang = (n / nodes) * TAU + elapsed * (k === 0 ? 0.5 : -0.35);
          const nx = sunX + Math.cos(ang) * rr;
          const ny = sunY + Math.sin(ang) * rr * 0.34;
          g.fillStyle = k === 0 ? '#7ce4ff' : '#ffd876';
          g.beginPath();
          g.arc(nx, ny, 2.6 + smooth.sub * 2.2, 0, TAU);
          g.fill();
        }
      }
      g.restore();

      // 3. Diegetic Live Aurora Waveform + Live FFT Spectrum Mountain Range!
      drawDiegeticAurora(
        g,
        data.waveforms?.mother32 || data.waveforms?.mix,
        horizonY - 92,
        24 + smooth.m32 * 26,
        'rgba(242, 193, 78, 0.24)',
        'rgba(255, 224, 138, 0.58)',
        elapsed
      );

      // FFT Spectrum mountain silhouettes along the horizon!
      const spec = data.spectrum;
      g.beginPath();
      g.moveTo(0, horizonY + 2);
      const mtnSteps = 80;
      for (let i = 0; i <= mtnSteps; i += 1) {
        const u = i / mtnSteps;
        const x = u * width;
        const distFromSun = Math.abs(x - sunX) / (width * 0.5);
        const valleyDip = clamp((distFromSun - 0.14) * 1.4, 0.12, 1.0);
        const ridge = (perlin3(u * 6.5 - hwState.curveCurrent * 0.25, 2.1, elapsed * 0.04) * 0.5 + 0.5);
        let fftBoost = 0;
        if (spec && spec.length) {
          const bin = Math.min(160, Math.floor(Math.abs(u - 0.5) * 2 * 110) + 2);
          fftBoost = clamp((spec[bin] + 92) / 68, 0, 1);
        }
        const mtnH = (18 + ridge * 78 + fftBoost * 54) * valleyDip;
        g.lineTo(x, horizonY - mtnH);
      }
      g.lineTo(width, horizonY + 2);
      g.closePath();
      const mtnGrad = g.createLinearGradient(0, horizonY - 120, 0, horizonY);
      mtnGrad.addColorStop(0, 'rgba(30, 18, 52, 0.96)');
      mtnGrad.addColorStop(1, 'rgba(10, 11, 24, 0.99)');
      g.fillStyle = mtnGrad;
      g.fill();
      g.strokeStyle = hsl(atm.gridHue, 88, 62, 0.45 + smooth.treble * 0.4);
      g.lineWidth = 1.5;
      g.stroke();

      // 4. OutRun Pseudo-3D Projected Curved & Hilly Highway!
      const groundGrad = g.createLinearGradient(0, horizonY, 0, height);
      groundGrad.addColorStop(0, '#0f0b22');
      groundGrad.addColorStop(0.35, '#0b0e1d');
      groundGrad.addColorStop(1, '#070912');
      g.fillStyle = groundGrad;
      g.fillRect(0, horizonY, width, height - horizonY);

      const segCount = HIGHWAY_SEGMENTS;
      const baseSeg = Math.floor(hwState.zPos);
      const subOffset = hwState.zPos - baseSeg;
      const roadScreen = new Array(segCount + 1);

      // Project each z slice from near (i=0) to horizon (i=segCount).
      let curveAcc = 0;
      let curveDx = 0;
      const camHeight = 1.05 + smooth.kickPos * 0.08;
      const playerOffset = hwState.carX * 0.82;

      for (let i = 0; i <= segCount; i += 1) {
        const z = Math.max(0.45, i + (1 - subOffset));
        const depth = 1 / (z * 0.095 + 0.14);
        const worldIdx = baseSeg + i;
        const segCurve = hwState.curveCurrent * 0.00052 + Math.sin(worldIdx * 0.045) * 0.00022;
        curveDx += segCurve;
        curveAcc += curveDx;

        const hillY = Math.sin(worldIdx * 0.085) * 0.22 + perlin3(worldIdx * 0.04, 0.8, 0.2) * 0.28;
        const screenY = horizonY + (height - horizonY) * depth * (camHeight - hillY * 0.28 * (1 - depth));
        const screenX = width * 0.5 + (curveAcc * width * 0.48) - playerOffset * width * 0.36 * depth;
        const roadHalfW = width * 0.42 * depth;
        roadScreen[i] = { x: screenX, y: screenY, w: roadHalfW, depth, worldIdx };
      }

      // Draw back-to-front (painter's algorithm) so closer segments & hills overlap cleanly.
      let minDrawY = height + 40;
      const renderedSlices = [];
      for (let i = segCount - 1; i >= 0; i -= 1) {
        const far = roadScreen[i + 1];
        const near = roadScreen[i];
        if (far.y < horizonY - 2 && near.y < horizonY) continue;
        const yFar = Math.max(horizonY, far.y);
        const yNear = Math.min(height + 2, near.y);
        if (yNear <= yFar) continue;
        if (yFar < minDrawY) minDrawY = yFar;

        const stripe = Math.floor(near.worldIdx / 3) % 2 === 0;
        const fog = clamp(near.depth * 1.65, 0.08, 1);

        // Synthwave terrain horizontal grid glow line on outer desert floor.
        if (near.worldIdx % 3 === 0) {
          g.strokeStyle = hsl(atm.gridHue, 85, 58, fog * (0.28 + smooth.bass * 0.35));
          g.lineWidth = Math.max(0.7, near.depth * 2.2);
          g.beginPath();
          g.moveTo(0, yNear);
          g.lineTo(near.x - near.w * 1.12, yNear);
          g.moveTo(near.x + near.w * 1.12, yNear);
          g.lineTo(width, yNear);
          g.stroke();
        }

        // Rumble shoulders.
        g.fillStyle = stripe
          ? rgba(255, 110, 64, fog * (0.55 + smooth.dfam * 0.4))
          : rgba(84, 214, 255, fog * 0.42);
        g.beginPath();
        g.moveTo(far.x - far.w * 1.12, yFar);
        g.lineTo(far.x + far.w * 1.12, yFar);
        g.lineTo(near.x + near.w * 1.12, yNear);
        g.lineTo(near.x - near.w * 1.12, yNear);
        g.closePath();
        g.fill();

        // Reflective dark asphalt road deck.
        const asphL = stripe ? 10 : 8;
        g.fillStyle = hsl(234, 28, asphL + smooth.kickPos * 3, 0.98);
        g.beginPath();
        g.moveTo(far.x - far.w, yFar);
        g.lineTo(far.x + far.w, yFar);
        g.lineTo(near.x + near.w, yNear);
        g.lineTo(near.x - near.w, yNear);
        g.closePath();
        g.fill();

        // Neon road edges.
        g.strokeStyle = hsl(194, 95, 65, fog * (0.65 + smooth.sub * 0.35));
        g.lineWidth = Math.max(1, near.depth * 3.4);
        g.beginPath();
        g.moveTo(far.x - far.w, yFar);
        g.lineTo(near.x - near.w, yNear);
        g.moveTo(far.x + far.w, yFar);
        g.lineTo(near.x + near.w, yNear);
        g.stroke();

        // Glowing center & 3-lane dashes.
        if (stripe) {
          g.fillStyle = rgba(242, 193, 78, fog * (0.5 + smooth.m32 * 0.45));
          const dwFar = Math.max(0.8, far.w * 0.022);
          const dwNear = Math.max(1.2, near.w * 0.022);
          for (const lane of [-0.33, 0.33]) {
            g.beginPath();
            g.moveTo(far.x + far.w * lane - dwFar, yFar);
            g.lineTo(far.x + far.w * lane + dwFar, yFar);
            g.lineTo(near.x + near.w * lane + dwNear, yNear);
            g.lineTo(near.x + near.w * lane - dwNear, yNear);
            g.closePath();
            g.fill();
          }
        }

        // Collect slices for roadside Wolfram CA towers & overhead patch-cable power lines.
        if (near.worldIdx % 9 === 0 && i > 2 && i < segCount - 6) {
          renderedSlices.push({ i, seg: near, y: yNear, fog });
        }
      }

      // 5. Roadside Wolfram 1D Cellular Automata Towers & Overhead Patch Cable Transmission Lines!
      for (const item of renderedSlices) {
        const { seg, y, fog } = item;
        const caRowIdx = Math.abs(Math.floor(seg.worldIdx / 9)) % Math.max(1, hwState.caHistory.length);
        const row = hwState.caHistory[caRowIdx] || hwState.caRow;
        const pylonH = (95 + (row[Math.abs(seg.worldIdx) % row.length] ? 68 : 0) + smooth.sub * 45) * seg.depth;
        const pylonW = Math.max(4, 24 * seg.depth);

        for (const side of [-1, 1]) {
          const px = seg.x + side * seg.w * 1.48;
          // Tower silhouette.
          g.fillStyle = rgba(16, 18, 36, fog * 0.92);
          g.fillRect(px - pylonW * 0.5, y - pylonH, pylonW, pylonH);
          g.strokeStyle = hsl(side < 0 ? 196 : 32, 92, 62, fog * (0.45 + smooth.sub * 0.45));
          g.lineWidth = Math.max(0.8, seg.depth * 2);
          g.strokeRect(px - pylonW * 0.5, y - pylonH, pylonW, pylonH);

          // Wolfram CA glowing windows inside each tower!
          const cells = 5;
          const cellH = pylonH / (cells + 1);
          for (let c = 0; c < cells; c += 1) {
            const bit = row[(Math.abs(seg.worldIdx) + c * 3 + (side > 0 ? 7 : 0)) % row.length];
            if (!bit) continue;
            g.fillStyle = side < 0
              ? rgba(84, 214, 255, fog * (0.65 + smooth.sub * 0.35))
              : rgba(242, 193, 78, fog * (0.65 + smooth.m32 * 0.35));
            g.fillRect(px - pylonW * 0.32, y - pylonH + (c + 0.5) * cellH, pylonW * 0.64, Math.max(1.5, cellH * 0.48));
          }
        }

        // Overhead Patch Cable Arcs spanning left-to-right across the highway!
        if (cables.length > 0 && (Math.abs(seg.worldIdx) / 9) % 2 === 0) {
          const cable = cables[Math.abs(seg.worldIdx) % cables.length];
          const srcCol = SYNTH_COLORS[cable.from?.instrumentId] || SYNTH_COLORS.mother32;
          const lx = seg.x - seg.w * 1.48;
          const rx = seg.x + seg.w * 1.48;
          const topY = y - pylonH;
          const sag = 28 * seg.depth;
          const glowBoost = gesture.cableGlow;
          g.strokeStyle = glowBoost > 0.3
            ? rgba(lerp(srcCol.r, 255, glowBoost * 0.55), lerp(srcCol.g, 255, glowBoost * 0.55), lerp(srcCol.b, 255, glowBoost * 0.55), clamp(fog * (0.65 + glowBoost * 0.4), 0, 1))
            : rgba(srcCol.r, srcCol.g, srcCol.b, fog * (0.55 + (crossCables.length ? 0.3 : 0.1)));
          g.lineWidth = Math.max(1, seg.depth * (2.8 + glowBoost * 2.8));
          g.beginPath();
          g.moveTo(lx, topY);
          g.quadraticCurveTo(seg.x, topY + sag, rx, topY);
          g.stroke();

          // Traveling CV pulse along overhead cable.
          const u = (elapsed * 1.4 + seg.worldIdx * 0.13) % 1;
          const px = (1 - u) * (1 - u) * lx + 2 * (1 - u) * u * seg.x + u * u * rx;
          const py = (1 - u) * (1 - u) * topY + 2 * (1 - u) * u * (topY + sag) + u * u * topY;
          g.fillStyle = '#ffffff';
          g.beginPath();
          g.arc(px, py, Math.max(1.5, 4.2 * seg.depth), 0, TAU);
          g.fill();
        }
      }

      // 6. Subharmonicon Repair Gates & Oncoming DFAM Hazard Pylons!
      const carScreenXPre = width * 0.5 + hwState.carX * width * 0.14;
      const carScreenYPre = height * 0.855 - Math.abs(smooth.kickPos) * 10;

      let nearestRing = null;
      for (const ring of hwState.rings) {
        ring.z -= hwState.speed * dt;
        if (ring.z < 1.3) {
          if (Math.abs(ring.x - hwState.carX) < 0.30) {
            hwState.ringsCollected += 1;
            healHero(14, carScreenXPre, carScreenYPre, '+14% GATE');
            for (let k = 0; k < 12; k += 1) {
              hwState.sparks.push({
                x: carScreenXPre, y: carScreenYPre - 6,
                vx: rand(-240, 240), vy: rand(-220, -40), life: 1, color: '#7ce4ff'
              });
            }
          }
          ring.z = segCount - 8 + rand(0, 24);
          ring.x = clamp(Math.sin(elapsed * 0.9 + ring.z) * 0.58, -0.62, 0.62);
        }
        if (!nearestRing || ring.z < nearestRing.z) nearestRing = ring;

        const idx = clamp(Math.floor(ring.z), 0, segCount - 1);
        const seg = roadScreen[idx];
        if (!seg || seg.y < horizonY) continue;
        const rx = seg.x + ring.x * seg.w * 0.72;
        const rSize = Math.max(4, 34 * seg.depth);
        const ry = seg.y - rSize * 1.05;
        g.save();
        g.strokeStyle = hsl(ring.hue, 95, 68, clamp(seg.depth * 1.8, 0.14, 0.95));
        g.lineWidth = Math.max(1.2, 4.2 * seg.depth);
        g.beginPath();
        g.arc(rx, ry, rSize, 0, TAU);
        g.stroke();
        g.restore();
      }

      // Oncoming DFAM Hazard Pylons (faster & tighter when Resonance/FM/Storm rises!).
      const hazardSpeed = hwState.speed * (1.06 + smooth.tension * 0.38 + (gesture.category === 'storm' ? gesture.energy * 0.4 : 0));
      let threatHazard = null;
      for (const haz of hwState.hazards) {
        haz.z -= hazardSpeed * dt;
        if (haz.z < 1.4) {
          const dist = Math.abs(haz.x - hwState.carX);
          if (dist < haz.width * 0.92) {
            damageHero(18, carScreenXPre, carScreenYPre, 'BARRIER IMPACT!');
            hwState.carVx += (hwState.carX >= haz.x ? 1.9 : -1.9);
            for (let k = 0; k < 18; k += 1) {
              hwState.sparks.push({
                x: carScreenXPre, y: carScreenYPre,
                vx: rand(-300, 300), vy: rand(-240, 60), life: 1, color: '#ff5238'
              });
            }
          } else if (dist < haz.width * 1.9 && !haz.dodged) {
            haz.dodged = true;
            closeCallHero(carScreenXPre, carScreenYPre, 'CLOSE CALL!');
          }
          haz.z = segCount - 4 + rand(0, 32);
          // Aim slightly toward car's current lane on high DFAM/storm tension to create real drama!
          haz.x = clamp(lerp(rand(-0.68, 0.68), hwState.carX + rand(-0.22, 0.22), 0.35 + smooth.tension * 0.45), -0.68, 0.68);
          haz.dodged = false;
        }
        if (haz.z < 36 && (!threatHazard || haz.z < threatHazard.z)) threatHazard = haz;

        const idx = clamp(Math.floor(haz.z), 0, segCount - 1);
        const seg = roadScreen[idx];
        if (!seg || seg.y < horizonY) continue;
        const hx = seg.x + haz.x * seg.w * 0.72;
        const hw = Math.max(5, haz.width * seg.w * 1.15);
        const hh = Math.max(8, 56 * seg.depth * (1 + smooth.dfam * 0.35));
        const fog = clamp(seg.depth * 2.1, 0.14, 1);

        // Glowing crimson hazard barrier pylon!
        g.fillStyle = rgba(46, 12, 18, fog * 0.94);
        g.strokeStyle = rgba(255, 76, 54, fog);
        g.lineWidth = Math.max(1.2, 3.2 * seg.depth);
        g.beginPath();
        g.moveTo(hx - hw * 0.75, seg.y);
        g.lineTo(hx - hw * 0.5, seg.y - hh);
        g.lineTo(hx + hw * 0.5, seg.y - hh);
        g.lineTo(hx + hw * 0.75, seg.y);
        g.closePath();
        g.fill();
        g.stroke();

        // Flashing warning chevron bar.
        g.fillStyle = rgba(255, 168, 54, fog * (0.65 + 0.35 * Math.sin(elapsed * 18 + haz.z)));
        g.fillRect(hx - hw * 0.38, seg.y - hh * 0.65, hw * 0.76, Math.max(2, hh * 0.16));
      }

      // 7. Struggling Independent Survival AI: INTERCEPTOR-01!
      // External crosswind force (Mother-32 LFO + curves + live knob twists) shoves the car off-line!
      const crosswind = (hwState.curveCurrent * -0.52 + smooth.windPos * 0.34 + (gesture.category === 'wind' ? gesture.direction * 0.95 : 0));
      let evadeForce = 0;
      let dangerLocked = false;
      if (threatHazard && threatHazard.z < 30) {
        const dx = hwState.carX - threatHazard.x;
        if (Math.abs(dx) < threatHazard.width * 2.2) {
          dangerLocked = true;
          const urgency = clamp((30 - threatHazard.z) / 24, 0.2, 1.5);
          // Pick whichever escape side has more road room!
          const escapeDir = (Math.abs(dx) > 0.06)
            ? (dx > 0 ? 1 : -1)
            : (hwState.carX > 0 ? -1 : 1);
          evadeForce = escapeDir * 3.8 * urgency;
        }
      }
      const ringPull = (nearestRing && !dangerLocked) ? clamp(nearestRing.x - hwState.carX, -0.7, 0.7) * 2.4 : 0;
      hwState.sensorReads = [
        clamp(hwState.curveCurrent * 0.5, -1, 1),
        clamp(dangerLocked ? (threatHazard.x - hwState.carX) : 0, -1, 1),
        clamp((hwState.carX + 0.85) / 1.7, 0, 1),
        clamp(nearestRing ? (nearestRing.x - hwState.carX) : 0, -1, 1),
        clamp(hwState.carVx, -1, 1)
      ];
      const nnOut = hwState.brain.predict(hwState.sensorReads);
      const steerForce = evadeForce + ringPull + nnOut[0] * 0.55 - hwState.carX * 0.45;
      hwState.carVx = lerp(hwState.carVx, steerForce + crosswind, 0.14);
      hwState.carX = clamp(hwState.carX + hwState.carVx * dt, -0.76, 0.76);
      hwState.carBank = lerp(hwState.carBank, hwState.carVx * 0.13 + hwState.curveCurrent * 0.06, 0.18);
      hwState.thrusterSide = dangerLocked ? (evadeForce > 0 ? -1 : 1) : 0;

      const carScreenX = width * 0.5 + hwState.carX * width * 0.16;
      const carScreenY = height * 0.855 - Math.abs(smooth.kickPos) * 11;

      // 5-ray neuroevolution road sensor beams — turn CRIMSON when locked onto an oncoming hazard!
      g.save();
      for (let r = -2; r <= 2; r += 1) {
        const rayAngle = -Math.PI * 0.5 + r * 0.24 + hwState.carBank * 1.4;
        const rayLen = 125 + smooth.m32 * 45;
        const ex = carScreenX + Math.cos(rayAngle) * rayLen;
        const ey = carScreenY - 14 + Math.sin(rayAngle) * rayLen * 0.55;
        const rayGrad = g.createLinearGradient(carScreenX, carScreenY - 14, ex, ey);
        rayGrad.addColorStop(0, dangerLocked ? 'rgba(255, 86, 62, 0.58)' : 'rgba(84, 214, 255, 0.34)');
        rayGrad.addColorStop(1, 'rgba(84, 214, 255, 0)');
        g.strokeStyle = rayGrad;
        g.lineWidth = dangerLocked ? 2.0 : 1.4;
        g.beginPath();
        g.moveTo(carScreenX, carScreenY - 14);
        g.lineTo(ex, ey);
        g.stroke();
      }

      // Draw sleek retrowave Interceptor silhouette + emergency evasion thrusters + shield ring!
      g.translate(carScreenX, carScreenY);
      g.rotate(hwState.carBank);

      if (hero.hurtFlash > 0.08 || hero.healFlash > 0.08) {
        g.strokeStyle = hero.hurtFlash > hero.healFlash
          ? rgba(255, 72, 54, hero.hurtFlash * 0.9)
          : rgba(102, 232, 255, hero.healFlash * 0.9);
        g.lineWidth = 3.2;
        g.beginPath();
        g.ellipse(0, -6, 78, 34, 0, 0, TAU);
        g.stroke();
      }

      // Emergency lateral counter-thruster jet when frantically dodging a barrier!
      if (hwState.thrusterSide !== 0) {
        const sx = hwState.thrusterSide * 62;
        g.fillStyle = 'rgba(255, 224, 128, 0.85)';
        g.beginPath();
        g.moveTo(sx, -4);
        g.lineTo(sx + hwState.thrusterSide * (28 + Math.random() * 18), 1);
        g.lineTo(sx, 6);
        g.closePath();
        g.fill();
      }

      const underGlow = g.createRadialGradient(0, 12, 8, 0, 12, 96);
      underGlow.addColorStop(0, rgba(255, 110, 64, 0.4 + smooth.dfam * 0.35));
      underGlow.addColorStop(1, 'rgba(0,0,0,0)');
      g.fillStyle = underGlow;
      g.fillRect(-95, -6, 190, 36);

      g.fillStyle = '#141726';
      g.strokeStyle = hero.hull < 40 ? '#ff6e54' : '#7ce4ff';
      g.lineWidth = 2.2;
      g.beginPath();
      g.moveTo(-66, 12);
      g.lineTo(-56, -12);
      g.lineTo(56, -12);
      g.lineTo(66, 12);
      g.closePath();
      g.fill();
      g.stroke();

      g.fillStyle = '#0d1324';
      g.strokeStyle = '#f2c14e';
      g.lineWidth = 1.6;
      g.beginPath();
      g.moveTo(-40, -12);
      g.lineTo(-27, -34);
      g.lineTo(27, -34);
      g.lineTo(40, -12);
      g.closePath();
      g.fill();
      g.stroke();

      const tailGlow = 0.72 + smooth.dfam * 0.28 + Math.max(0, smooth.kickPos) * 0.3;
      g.fillStyle = rgba(255, 86, 56, tailGlow);
      g.fillRect(-52, -6, 32, 7);
      g.fillRect(20, -6, 32, 7);
      for (let h = 0; h < 6; h += 1) {
        const act = Math.abs(hwState.brain.lastH[h] || 0);
        g.fillStyle = dangerLocked ? rgba(255, 110, 74, 0.5 + act * 0.5) : rgba(84, 214, 255, 0.35 + act * 0.65);
        g.beginPath();
        g.arc(-12.5 + h * 5, -2.5, 1.8, 0, TAU);
        g.fill();
      }
      g.restore();

      // Exhaust spark particles on DFAM hits (Ch. 4).
      if (smooth.dfamTransient > 0.22) {
        for (let k = 0; k < 5; k += 1) {
          hwState.sparks.push({
            x: carScreenX + (Math.random() < 0.5 ? -28 : 28) + rand(-6, 6),
            y: carScreenY + 8,
            vx: rand(-90, 90),
            vy: rand(20, 110),
            life: 1,
            color: k % 2 === 0 ? '#ff6e40' : '#f2c14e'
          });
        }
      }
      for (let i = hwState.sparks.length - 1; i >= 0; i -= 1) {
        const p = hwState.sparks[i];
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.life -= dt * 2.1;
        if (p.life <= 0) { hwState.sparks.splice(i, 1); continue; }
        g.fillStyle = p.color;
        g.globalAlpha = clamp(p.life, 0, 1);
        g.fillRect(p.x, p.y, 3.2, 3.2);
      }
      g.globalAlpha = 1;
    }

    // =========================================================================
    // WORLD 2: 3D PERLIN TERRAIN ODYSSEY (Coding Train #11 + Ch. 0, 2, 5, 8)
    // =========================================================================
    function drawFractalLightning(g, x1, y1, x2, y2, displace, depth, alpha) {
      if (depth <= 0) {
        g.strokeStyle = `rgba(215, 240, 255, ${alpha.toFixed(3)})`;
        g.lineWidth = Math.max(0.8, alpha * 2.6);
        g.beginPath();
        g.moveTo(x1, y1);
        g.lineTo(x2, y2);
        g.stroke();
        return;
      }
      const mx = (x1 + x2) * 0.5 + rand(-displace, displace);
      const my = (y1 + y2) * 0.5 + rand(-displace * 0.35, displace * 0.35);
      drawFractalLightning(g, x1, y1, mx, my, displace * 0.52, depth - 1, alpha);
      drawFractalLightning(g, mx, my, x2, y2, displace * 0.52, depth - 1, alpha);
      if (depth >= 2 && Math.random() < 0.38) {
        drawFractalLightning(g, mx, my, mx + rand(-80, 80), my + rand(40, 110), displace * 0.4, depth - 2, alpha * 0.65);
      }
    }

    function renderTerrain3d(g, data, dt) {
      const atm = getAtmosphere(elapsed);
      const m32K = data.knobs?.mother32 || {};
      const subK = data.knobs?.subharmonicon || {};
      const cables = data.patches || [];

      const speed = 1.8 + smooth.dfam * 2.4 + smooth.sub * 1.1;
      t3State.flyZ += speed * dt;
      t3State.bank = lerp(t3State.bank, Math.sin(elapsed * (0.35 + (m32K.lfoRate ?? 0.35))) * 0.08, 0.06);

      if (smooth.dfamTransient > 0.34) {
        t3State.seismicWaves.push({ z: 1.0, amp: 0.45 + smooth.dfamTransient * 0.55 });
        if (t3State.seismicWaves.length > 5) t3State.seismicWaves.shift();
        if (smooth.dfamTransient > 0.46) {
          t3State.bolts.push({
            x: rand(width * 0.16, width * 0.84),
            y: rand(height * 0.02, height * 0.12),
            tx: rand(width * 0.22, width * 0.78),
            ty: height * 0.44,
            life: 1
          });
        }
      }
      for (let i = t3State.seismicWaves.length - 1; i >= 0; i -= 1) {
        t3State.seismicWaves[i].z -= dt * 0.85;
        t3State.seismicWaves[i].amp *= Math.pow(0.42, dt);
        if (t3State.seismicWaves[i].z < -0.1) t3State.seismicWaves.splice(i, 1);
      }

      const horizonY = height * (0.38 - smooth.kickPos * 0.015);

      // 1. Atmospheric dusk sky + deep canyon floor + stars + live aurora waveform.
      const skyGrad = g.createLinearGradient(0, 0, 0, horizonY + 30);
      skyGrad.addColorStop(0, rgba(atm.skyTop[0], atm.skyTop[1], atm.skyTop[2], 1));
      skyGrad.addColorStop(1, rgba(atm.skyHor[0], atm.skyHor[1], atm.skyHor[2], 1));
      g.fillStyle = skyGrad;
      g.fillRect(0, 0, width, horizonY + 32);
      g.fillStyle = '#091021';
      g.fillRect(0, horizonY + 30, width, height - horizonY);

      for (const s of stars) {
        const sy = s.y * height;
        if (sy > horizonY) continue;
        const tw = 0.4 + 0.6 * Math.sin(elapsed * s.twinkle + s.phase);
        g.fillStyle = `rgba(225, 240, 255, ${(tw * 0.75).toFixed(3)})`;
        g.fillRect(s.x * width, sy, s.r, s.r);
      }

      // Live aurora oscilloscope ribbon above the mountains.
      drawDiegeticAurora(
        g,
        data.waveforms?.mix || data.waveforms?.mother32,
        horizonY - 56,
        28 + smooth.m32 * 34,
        'rgba(84, 214, 255, 0.26)',
        'rgba(164, 242, 255, 0.66)',
        elapsed
      );

      // Recursive Fractal Lightning Bolts (Ch. 8) on DFAM surges.
      for (let i = t3State.bolts.length - 1; i >= 0; i -= 1) {
        const b = t3State.bolts[i];
        drawFractalLightning(g, b.x, b.y, b.tx, b.ty, 42, 4, b.life);
        b.life -= dt * 3.4;
        if (b.life <= 0) t3State.bolts.splice(i, 1);
      }

      // 2. Infinite 3D Perspective-Projected Perlin Noise Terrain Mesh!
      const COLS = 34;
      const ROWS = 24;
      const grid = [];
      const peakScale = 1.05 + smooth.sub * 0.95 + (subK.cutoff ?? 0.5) * 0.55;
      const valleyWidth = 0.36;

      for (let r = 0; r < ROWS; r += 1) {
        const rowArr = [];
        // zNorm: 1 = far horizon, 0 = near foreground (extends cleanly past bottom edge)
        const zNorm = 1 - r / (ROWS - 1);
        const zWorld = 1.18 + zNorm * 14.8;
        const persp = 2.45 / zWorld;
        const rowWorldZ = t3State.flyZ + zNorm * 12.0;

        let seismic = 0;
        for (const w of t3State.seismicWaves) {
          const d = Math.abs(zNorm - w.z);
          if (d < 0.14) seismic += Math.cos((d / 0.14) * Math.PI * 0.5) * w.amp * 0.65;
        }

        for (let c = 0; c < COLS; c += 1) {
          const xNorm = (c / (COLS - 1)) * 2 - 1; // -1..1
          const canyonMask = smoothstep((Math.abs(xNorm) - 0.12) / valleyWidth);
          const n1 = perlin3(xNorm * 2.6 + 5.2, rowWorldZ * 0.24, 0.7);
          const n2 = perlin3(xNorm * 5.8 + 11.4, rowWorldZ * 0.48, 2.3) * 0.35;
          const elev = ((n1 + n2) * 0.5 + 0.52) * peakScale * (0.28 + canyonMask * 1.15) + seismic;

          const worldX = xNorm * 9.5;
          const worldY = 2.35 - elev * 1.85;
          const sx = width * 0.5 + (worldX * persp * width * 0.19) + Math.sin(t3State.bank) * (zNorm - 0.5) * 90;
          const sy = horizonY + worldY * persp * height * 0.22;
          rowArr.push({ sx, sy, elev, zNorm, fog: clamp(1 - zNorm * 0.92, 0.08, 1) });
        }
        grid.push(rowArr);
      }

      // Draw back-to-front shaded quads + luminous ridge wireframes.
      for (let r = 0; r < ROWS - 1; r += 1) {
        for (let c = 0; c < COLS - 1; c += 1) {
          const p00 = grid[r][c];
          const p10 = grid[r][c + 1];
          const p11 = grid[r + 1][c + 1];
          const p01 = grid[r + 1][c];
          const avgElev = (p00.elev + p10.elev + p11.elev + p01.elev) * 0.25;
          const fog = p01.fog;

          const facetHue = lerp(222, atm.gridHue, clamp(avgElev * 0.55, 0, 1));
          const facetLight = clamp(8 + avgElev * 16 * fog + smooth.kickPos * 4, 6, 38);
          g.fillStyle = hsl(facetHue, 48 + smooth.tension * 28, facetLight, 0.96);
          g.beginPath();
          g.moveTo(p00.sx, p00.sy);
          g.lineTo(p10.sx, p10.sy);
          g.lineTo(p11.sx, p11.sy);
          g.lineTo(p01.sx, p01.sy);
          g.closePath();
          g.fill();

          // Glowing contour wireframe along ridges.
          const wireAlpha = fog * (0.18 + clamp(avgElev * 0.35, 0, 0.55) + smooth.sub * 0.22);
          g.strokeStyle = avgElev > 1.15
            ? rgba(255, 198, 108, wireAlpha)
            : rgba(84, 214, 255, wireAlpha);
          g.lineWidth = 0.75 + fog * 0.75;
          g.stroke();
        }
      }

      // 3. Patch Cable Luminous Ley-Line Bridges Arching Across 3D Mountain Peaks!
      for (let i = 0; i < Math.min(cables.length, 6); i += 1) {
        const cable = cables[i];
        const col = SYNTH_COLORS[cable.from?.instrumentId] || SYNTH_COLORS.subharmonicon;
        const rowIdx = clamp(4 + i * 3, 2, ROWS - 4);
        const leftPt = grid[rowIdx][4 + (i % 4)];
        const rightPt = grid[rowIdx][COLS - 5 - (i % 4)];
        const midX = (leftPt.sx + rightPt.sx) * 0.5;
        const midY = Math.min(leftPt.sy, rightPt.sy) - 70 - smooth.mix * 45;

        g.save();
        g.strokeStyle = rgba(
          lerp(col.r, 255, gesture.cableGlow * 0.45),
          lerp(col.g, 255, gesture.cableGlow * 0.45),
          lerp(col.b, 255, gesture.cableGlow * 0.45),
          clamp((0.55 + gesture.cableGlow * 0.35) * leftPt.fog, 0, 1)
        );
        g.lineWidth = 1.8 + smooth.mix * 1.4 + gesture.cableGlow * 2.2;
        g.beginPath();
        g.moveTo(leftPt.sx, leftPt.sy);
        g.quadraticCurveTo(midX, midY, rightPt.sx, rightPt.sy);
        g.stroke();

        const u = (elapsed * 0.9 + i * 0.23) % 1;
        const px = (1 - u) * (1 - u) * leftPt.sx + 2 * (1 - u) * u * midX + u * u * rightPt.sx;
        const py = (1 - u) * (1 - u) * leftPt.sy + 2 * (1 - u) * u * midY + u * u * rightPt.sy;
        g.fillStyle = '#ffffff';
        g.beginPath();
        g.arc(px, py, 3.2, 0, TAU);
        g.fill();
        g.restore();
      }

      // 4. 3D Flocking Squadron of Mother-32 Reynolds Boids (Ch. 5) gliding through the canyons!
      const boidSpeed = 0.45 + smooth.m32 * 0.75 + (m32K.cutoff ?? 0.5) * 0.4;
      for (const b of t3State.boids3d) {
        const targetX = Math.sin(elapsed * 0.75 + b.wing) * 0.48;
        const targetY = 0.26 + Math.cos(elapsed * 0.55) * 0.08 - smooth.m32 * 0.06;
        b.vx += (targetX - b.x) * 0.65 * dt;
        b.vy += (targetY - b.y) * 0.9 * dt;
        b.vx = clamp(b.vx, -0.8, 0.8);
        b.vy = clamp(b.vy, -0.4, 0.4);
        b.x += b.vx * boidSpeed * dt;
        b.y += b.vy * boidSpeed * dt;
        b.wing += (7 + smooth.m32 * 8) * dt;

        const sx = width * (0.5 + b.x * 0.45);
        const sy = height * (0.22 + b.y * 0.45);
        const sz = (5 + (1 - b.z) * 10);
        const flap = Math.sin(b.wing) * sz * 0.65;

        g.strokeStyle = rgba(242, 193, 78, 0.55 + (1 - b.z) * 0.45);
        g.lineWidth = 1.6;
        g.beginPath();
        g.moveTo(sx - sz, sy + flap);
        g.lineTo(sx, sy);
        g.lineTo(sx + sz, sy + flap);
        g.stroke();
      }

      // 5. HERO SPRITE: THE STORM SKIFF (boat struggling across the heaving 3D Perlin terrain!)
      function project3dPoint(xNorm, zNorm, extraY = 0) {
        const zWorld = 1.18 + zNorm * 14.8;
        const persp = 2.45 / zWorld;
        const rowWorldZ = t3State.flyZ + zNorm * 12.0;
        const canyonMask = smoothstep((Math.abs(xNorm) - 0.12) / valleyWidth);
        const n1 = perlin3(xNorm * 2.6 + 5.2, rowWorldZ * 0.24, 0.7);
        const n2 = perlin3(xNorm * 5.8 + 11.4, rowWorldZ * 0.48, 2.3) * 0.35;
        let seis = 0;
        for (const w of t3State.seismicWaves) {
          const d = Math.abs(zNorm - w.z);
          if (d < 0.14) seis += Math.cos((d / 0.14) * Math.PI * 0.5) * w.amp * 0.65;
        }
        const elev = ((n1 + n2) * 0.5 + 0.52) * peakScale * (0.28 + canyonMask * 1.15) + seis;
        const worldX = xNorm * 9.5;
        const worldY = 2.35 - (elev + extraY) * 1.85;
        const sx = width * 0.5 + (worldX * persp * width * 0.19) + Math.sin(t3State.bank) * (zNorm - 0.5) * 90;
        const sy = horizonY + worldY * persp * height * 0.22;
        return { sx, sy, elev, persp, fog: clamp(1 - zNorm * 0.92, 0.08, 1) };
      }

      const boatZ = 0.14;
      const boatSurfC = project3dPoint(t3State.boat.x, boatZ);
      const boatSurfL = project3dPoint(t3State.boat.x - 0.08, boatZ);
      const boatSurfR = project3dPoint(t3State.boat.x + 0.08, boatZ);
      const boatSurfAhead = project3dPoint(t3State.boat.x, boatZ + 0.06);

      // Move & draw Subharmonicon Safe-Channel Buoys!
      const flowSpeed = (0.32 + smooth.dfam * 0.28 + (gesture.category === 'surge' ? gesture.energy * 0.25 : 0));
      let nearBuoy = null;
      for (const buoy of t3State.buoys) {
        buoy.z -= flowSpeed * dt;
        if (buoy.z < 0.06) {
          if (Math.abs(buoy.x - t3State.boat.x) < 0.14) {
            healHero(15, boatSurfC.sx, boatSurfC.sy, '+15% BUOY');
            for (let k = 0; k < 12; k += 1) {
              t3State.spray.push({ x: boatSurfC.sx, y: boatSurfC.sy, vx: rand(-160, 160), vy: rand(-180, -30), life: 1, col: '#7ce4ff' });
            }
          }
          buoy.z = 0.94 + rand(0, 0.18);
          buoy.x = rand(-0.42, 0.42);
        }
        if (buoy.z > boatZ && (!nearBuoy || buoy.z < nearBuoy.z)) nearBuoy = buoy;
        const p = project3dPoint(buoy.x, buoy.z, 0.12);
        const br = Math.max(4, 15 * p.persp);
        g.strokeStyle = rgba(84, 214, 255, p.fog * 0.9);
        g.lineWidth = Math.max(1.2, 2.4 * p.persp);
        g.beginPath();
        g.arc(p.sx, p.sy - br, br, 0, TAU);
        g.stroke();
        g.fillStyle = rgba(160, 245, 255, p.fog);
        g.beginPath();
        g.arc(p.sx, p.sy - br, br * 0.38, 0, TAU);
        g.fill();
      }

      // Move & draw Jagged Glowing Volcanic Reef Spires rushing straight at the Storm Skiff!
      const reefSpeed = flowSpeed * (1.1 + smooth.tension * 0.42 + (gesture.category === 'storm' ? gesture.energy * 0.45 : 0));
      let nearReef = null;
      for (const reef of t3State.reefs) {
        reef.z -= reefSpeed * dt;
        if (reef.z < 0.06) {
          const d = Math.abs(reef.x - t3State.boat.x);
          if (d < 0.11) {
            damageHero(19, boatSurfC.sx, boatSurfC.sy, 'REEF IMPACT!');
            t3State.boat.vx += (t3State.boat.x >= reef.x ? 1.1 : -1.1);
            for (let k = 0; k < 18; k += 1) {
              t3State.spray.push({ x: boatSurfC.sx, y: boatSurfC.sy, vx: rand(-240, 240), vy: rand(-220, -40), life: 1, col: '#ff6e40' });
            }
          } else if (d < 0.21 && !reef.dodged) {
            reef.dodged = true;
            closeCallHero(boatSurfC.sx, boatSurfC.sy, 'REEF DODGED!');
          }
          reef.z = 0.96 + rand(0, 0.22);
          reef.x = clamp(lerp(rand(-0.46, 0.46), t3State.boat.x + rand(-0.14, 0.14), 0.38 + smooth.tension * 0.4), -0.46, 0.46);
          reef.dodged = false;
        }
        if (reef.z > boatZ - 0.02 && reef.z < 0.56 && (!nearReef || reef.z < nearReef.z)) nearReef = reef;

        const base = project3dPoint(reef.x, reef.z, 0);
        const top = project3dPoint(reef.x, reef.z, reef.h * (0.8 + smooth.dfam * 0.4));
        const rw = Math.max(5, 28 * base.persp);
        g.fillStyle = rgba(46, 14, 24, base.fog * 0.94);
        g.strokeStyle = rgba(255, 86, 56, base.fog);
        g.lineWidth = Math.max(1.2, 2.4 * base.persp);
        g.beginPath();
        g.moveTo(base.sx - rw, base.sy + 4);
        g.lineTo(top.sx - rw * 0.25, top.sy + 8);
        g.lineTo(top.sx, top.sy);
        g.lineTo(top.sx + rw * 0.35, top.sy + 12);
        g.lineTo(base.sx + rw, base.sy + 4);
        g.closePath();
        g.fill();
        g.stroke();
      }

      // Storm Skiff independent survival physics: terrain slope push + M-32 crosswind + desperate reef evasion!
      const slopePush = (boatSurfL.elev - boatSurfR.elev) * 1.15;
      const windPush = smooth.windPos * 0.28 + ((gesture.category === 'wind' || gesture.category === 'steer') ? gesture.direction * 0.65 : 0);
      let rudder = -t3State.boat.x * 0.9;
      let dodgingReef = false;
      if (nearReef && Math.abs(nearReef.x - t3State.boat.x) < 0.24) {
        dodgingReef = true;
        const esc = (t3State.boat.x >= nearReef.x) ? 1 : -1;
        rudder = (Math.abs(t3State.boat.x) > 0.38 ? -Math.sign(t3State.boat.x) : esc) * 2.4;
      } else if (nearBuoy) {
        rudder += clamp(nearBuoy.x - t3State.boat.x, -0.4, 0.4) * 2.2;
      }
      t3State.boat.vx = lerp(t3State.boat.vx, rudder + slopePush + windPush, 0.1);
      t3State.boat.x = clamp(t3State.boat.x + t3State.boat.vx * dt, -0.48, 0.48);

      const targetRoll = clamp((boatSurfR.elev - boatSurfL.elev) * 0.85 + t3State.boat.vx * 0.42 + smooth.windPos * 0.14, -0.52, 0.52);
      const targetPitch = clamp((boatSurfAhead.elev - boatSurfC.elev) * 0.6, -0.3, 0.3);
      t3State.boat.roll = lerp(t3State.boat.roll, targetRoll, 0.18);
      t3State.boat.pitch = lerp(t3State.boat.pitch, targetPitch, 0.18);
      t3State.boat.sailBillow = lerp(t3State.boat.sailBillow, 14 + smooth.m32 * 22 + Math.abs(smooth.windPos) * 16 + gesture.energy * 18, 0.15);

      // Foaming wake trail behind the skiff!
      t3State.boat.wake.unshift({ x: boatSurfC.sx, y: boatSurfC.sy + 8 });
      if (t3State.boat.wake.length > 18) t3State.boat.wake.pop();
      for (let i = 1; i < t3State.boat.wake.length; i += 1) {
        const w0 = t3State.boat.wake[i - 1];
        const w1 = t3State.boat.wake[i];
        const frac = 1 - i / t3State.boat.wake.length;
        const spread = i * 2.8;
        g.strokeStyle = rgba(130, 232, 255, frac * 0.48);
        g.lineWidth = Math.max(1, frac * 3.5);
        g.beginPath();
        g.moveTo(w0.x - spread * 0.7, w0.y + i * 2.6);
        g.lineTo(w1.x - spread, w1.y + (i + 1) * 2.8);
        g.moveTo(w0.x + spread * 0.7, w0.y + i * 2.6);
        g.lineTo(w1.x + spread, w1.y + (i + 1) * 2.8);
        g.stroke();
      }

      // Continuous sea spray when cresting a big DFAM swell!
      if (smooth.dfamTransient > 0.25 || Math.abs(t3State.boat.roll) > 0.26) {
        t3State.spray.push({
          x: boatSurfC.sx + rand(-28, 28),
          y: boatSurfC.sy + 4,
          vx: rand(-120, 120) + t3State.boat.vx * -90,
          vy: rand(-130, -35),
          life: 0.9,
          col: '#9cebff'
        });
      }
      for (let i = t3State.spray.length - 1; i >= 0; i -= 1) {
        const sp = t3State.spray[i];
        sp.x += sp.vx * dt;
        sp.y += sp.vy * dt;
        sp.vy += 320 * dt;
        sp.life -= dt * 1.8;
        if (sp.life <= 0) { t3State.spray.splice(i, 1); continue; }
        g.fillStyle = sp.col;
        g.globalAlpha = clamp(sp.life, 0, 1);
        g.beginPath();
        g.arc(sp.x, sp.y, 2.4, 0, TAU);
        g.fill();
      }
      g.globalAlpha = 1;

      // Render the Storm Skiff (hull, glowing ribs, straining billowing sail, warm bow lantern)!
      g.save();
      g.translate(boatSurfC.sx, boatSurfC.sy - 4 - t3State.boat.pitch * 18);
      g.rotate(t3State.boat.roll);

      if (hero.hurtFlash > 0.08 || hero.healFlash > 0.08) {
        g.strokeStyle = hero.hurtFlash > hero.healFlash
          ? rgba(255, 76, 54, hero.hurtFlash * 0.9)
          : rgba(110, 236, 255, hero.healFlash * 0.9);
        g.lineWidth = 3;
        g.beginPath();
        g.ellipse(0, -18, 62, 54, 0, 0, TAU);
        g.stroke();
      }

      // Mast & straining luminous billowing sail!
      const billow = t3State.boat.sailBillow * (smooth.windPos >= 0 ? 1 : -1);
      g.strokeStyle = '#f2ede2';
      g.lineWidth = 2.6;
      g.beginPath();
      g.moveTo(0, -4);
      g.lineTo(0, -76);
      g.stroke();

      const sailGrad = g.createLinearGradient(0, -72, billow, -14);
      sailGrad.addColorStop(0, dodgingReef ? 'rgba(255, 168, 92, 0.88)' : 'rgba(246, 224, 178, 0.84)');
      sailGrad.addColorStop(1, 'rgba(84, 214, 255, 0.35)');
      g.fillStyle = sailGrad;
      g.strokeStyle = '#ffe59c';
      g.lineWidth = 1.6;
      g.beginPath();
      g.moveTo(0, -72);
      g.quadraticCurveTo(billow * 1.15, -44, billow * 0.45, -14);
      g.lineTo(0, -14);
      g.closePath();
      g.fill();
      g.stroke();

      // Ribbed dark hull with glowing rim!
      g.fillStyle = '#181c2b';
      g.strokeStyle = hero.hull < 40 ? '#ff6e54' : '#7ce4ff';
      g.lineWidth = 2.2;
      g.beginPath();
      g.moveTo(-44, -8);
      g.lineTo(-30, 12);
      g.lineTo(30, 12);
      g.lineTo(44, -8);
      g.lineTo(0, -18);
      g.closePath();
      g.fill();
      g.stroke();

      // Warm glowing bow lantern cutting through the storm!
      const lanGlow = g.createRadialGradient(0, -16, 2, 0, -16, 46 + smooth.brightness * 30);
      lanGlow.addColorStop(0, 'rgba(255, 226, 134, 0.95)');
      lanGlow.addColorStop(0.35, 'rgba(255, 172, 72, 0.35)');
      lanGlow.addColorStop(1, 'rgba(0,0,0,0)');
      g.fillStyle = lanGlow;
      g.beginPath();
      g.arc(0, -16, 46 + smooth.brightness * 30, 0, TAU);
      g.fill();
      g.fillStyle = '#fff5cc';
      g.beginPath();
      g.arc(0, -16, 4, 0, TAU);
      g.fill();
      g.restore();
    }

    // =========================================================================
    // WORLD 3: ENDLESS 2D PARALLAX EXPEDITION (Ch. 0, 2, 3, 6, 8, 9–11)
    // =========================================================================
    function drawLSystemTree(g, x, y, len, angle, depth, windAngle, color) {
      if (depth <= 0 || len < 4) return;
      const nx = x + Math.cos(angle) * len;
      const ny = y + Math.sin(angle) * len;
      g.strokeStyle = color;
      g.lineWidth = Math.max(0.8, depth * 1.15);
      g.beginPath();
      g.moveTo(x, y);
      g.lineTo(nx, ny);
      g.stroke();

      const spread = 0.42 + smooth.brightness * 0.16;
      drawLSystemTree(g, nx, ny, len * 0.69, angle - spread + windAngle * 0.28, depth - 1, windAngle, color);
      drawLSystemTree(g, nx, ny, len * 0.69, angle + spread + windAngle * 0.28, depth - 1, windAngle, color);
    }

    function renderParallax(g, data, dt) {
      const atm = getAtmosphere(elapsed);
      const subK = data.knobs?.subharmonicon || {};
      const m32K = data.knobs?.mother32 || {};
      const cables = data.patches || [];

      const travelSpeed = 64 + smooth.dfam * 95 + smooth.m32 * 52;
      pxState.scrollX += travelSpeed * dt;
      const waterY = height * 0.80;

      // 1. Atmospheric Sky + Gaussian Stars + Subharmonicon Eclipse Moon.
      const skyGrad = g.createLinearGradient(0, 0, 0, waterY);
      skyGrad.addColorStop(0, rgba(atm.skyTop[0], atm.skyTop[1], atm.skyTop[2], 1));
      skyGrad.addColorStop(0.75, rgba(atm.skyHor[0], atm.skyHor[1], atm.skyHor[2], 0.95));
      skyGrad.addColorStop(1, rgba(atm.sunRim[0] * 0.6, atm.sunRim[1] * 0.45, atm.sunRim[2] * 0.55, 1));
      g.fillStyle = skyGrad;
      g.fillRect(0, 0, width, waterY);

      for (const s of stars) {
        const sx = ((s.x * width - pxState.scrollX * 0.03) % width + width) % width;
        const sy = s.y * height;
        if (sy > waterY - 40) continue;
        const tw = 0.35 + 0.65 * Math.sin(elapsed * s.twinkle + s.phase);
        g.fillStyle = `rgba(232, 244, 255, ${(tw * 0.72).toFixed(3)})`;
        g.fillRect(sx, sy, s.r, s.r);
      }

      // Celestial Subharmonicon Moon & Polyrhythm Rings.
      const moonX = width * 0.76;
      const moonY = height * 0.22;
      const moonR = 44 + smooth.sub * 14;
      const mGlow = g.createRadialGradient(moonX, moonY, moonR * 0.4, moonX, moonY, moonR * 3.1);
      mGlow.addColorStop(0, rgba(atm.sunCore[0], atm.sunCore[1], atm.sunCore[2], 0.45));
      mGlow.addColorStop(1, 'rgba(0,0,0,0)');
      g.fillStyle = mGlow;
      g.beginPath();
      g.arc(moonX, moonY, moonR * 3.1, 0, TAU);
      g.fill();
      g.fillStyle = rgba(atm.sunCore[0], atm.sunCore[1], atm.sunCore[2], 0.94);
      g.beginPath();
      g.arc(moonX, moonY, moonR, 0, TAU);
      g.fill();
      g.strokeStyle = 'rgba(84, 214, 255, 0.45)';
      g.lineWidth = 1.5;
      g.beginPath();
      g.arc(moonX, moonY, moonR * (1.35 + smooth.subPulse * 0.2), 0, TAU);
      g.stroke();

      // 2. Live Oscilloscope Aurora Curtain.
      drawDiegeticAurora(
        g,
        data.waveforms?.subharmonicon || data.waveforms?.mix,
        height * 0.25,
        28 + smooth.sub * 32,
        'rgba(84, 214, 255, 0.24)',
        'rgba(148, 240, 255, 0.56)',
        elapsed
      );

      // 3. Three Parallax Mountain Layers (Ch. 0 Perlin + Fractal Ridges).
      const layers = [
        { speed: 0.12, baseY: height * 0.58, amp: 135, freq: 0.0022, color: 'rgba(26, 22, 52, 0.85)', rim: 'rgba(130, 175, 255, 0.16)' },
        { speed: 0.30, baseY: height * 0.67, amp: 95, freq: 0.0036, color: 'rgba(18, 22, 42, 0.94)', rim: 'rgba(242, 193, 78, 0.18)' },
        { speed: 0.65, baseY: height * 0.75, amp: 56, freq: 0.0052, color: '#0d1420', rim: 'rgba(84, 214, 255, 0.26)' }
      ];

      function hillHeightAt(worldX) {
        const n = perlin3(worldX * 0.0042, 1.7, 0.4) * 0.65 + perlin3(worldX * 0.011, 3.1, 0.9) * 0.35;
        return height * 0.74 - n * 58;
      }

      for (const layer of layers) {
        g.beginPath();
        g.moveTo(0, waterY);
        for (let x = 0; x <= width; x += 16) {
          const wx = x + pxState.scrollX * layer.speed;
          const n = perlin3(wx * layer.freq, layer.speed * 7, 0.5) * 0.7 + perlin3(wx * layer.freq * 2.4, 2.2, 0.5) * 0.3;
          const y = layer.baseY - (n * 0.5 + 0.5) * layer.amp;
          g.lineTo(x, y);
        }
        g.lineTo(width, waterY);
        g.closePath();
        g.fillStyle = layer.color;
        g.fill();
        g.strokeStyle = layer.rim;
        g.lineWidth = 1.2;
        g.stroke();
      }

      // 4. Foreground Perlin Ground + Recursive L-System Trees swaying via Spring Physics (Ch. 6 & 8)!
      g.beginPath();
      g.moveTo(0, waterY);
      for (let x = 0; x <= width; x += 12) {
        g.lineTo(x, hillHeightAt(x + pxState.scrollX));
      }
      g.lineTo(width, waterY);
      g.closePath();
      g.fillStyle = '#090e16';
      g.fill();

      const windAngle = smooth.windPos * 0.26;
      const treeColor = hsl(192 - smooth.brightness * 28, 42, 34 + smooth.brightness * 18, 0.92);
      for (const tree of pxState.trees) {
        let sx = tree.worldX - pxState.scrollX;
        if (sx < -120) {
          tree.worldX += width + 240 + rand(0, 80);
          sx = tree.worldX - pxState.scrollX;
        }
        if (sx > width + 120) continue;
        const groundY = hillHeightAt(tree.worldX);
        const trunkLen = (26 + smooth.brightness * 18) * tree.scale;
        drawLSystemTree(g, sx, groundY + 4, trunkLen, -Math.PI * 0.5 + windAngle * 0.35, tree.depth, windAngle, treeColor);
      }

      // 5. Patch Cables as Luminous Sky Constellation Ribbons!
      if (cables.length > 0) {
        for (let i = 0; i < Math.min(cables.length, 6); i += 1) {
          const c = cables[i];
          const col = SYNTH_COLORS[c.from?.instrumentId] || SYNTH_COLORS.mother32;
          const y0 = height * (0.14 + i * 0.045);
          g.strokeStyle = rgba(col.r, col.g, col.b, 0.36 + smooth.mix * 0.3);
          g.lineWidth = 1.6;
          g.beginPath();
          for (let x = 0; x <= width; x += 32) {
            const wy = y0 + Math.sin(x * 0.008 + elapsed * (1.2 + i * 0.25)) * (14 + smooth.m32 * 18);
            if (x === 0) g.moveTo(x, wy);
            else g.lineTo(x, wy);
          }
          g.stroke();
        }
      }

      // 6. Subharmonicon Floating Pollen Lanterns + Evolving Neuro-Gliders (Ch. 9 & 11)!
      for (const lan of pxState.lanterns) {
        lan.x -= (travelSpeed * 0.55) * dt;
        lan.y += Math.sin(elapsed * 2 + lan.phase) * 14 * dt;
        if (lan.x < -30) {
          lan.x = width + rand(20, 120);
          lan.y = rand(height * 0.24, height * 0.62);
        }
        const glow = g.createRadialGradient(lan.x, lan.y, 1, lan.x, lan.y, lan.r * 3.4);
        glow.addColorStop(0, 'rgba(130, 232, 255, 0.9)');
        glow.addColorStop(1, 'rgba(84, 214, 255, 0)');
        g.fillStyle = glow;
        g.beginPath();
        g.arc(lan.x, lan.y, lan.r * 3.4, 0, TAU);
        g.fill();
      }

      for (const gl of pxState.gliders) {
        // Nearest lantern sensor.
        let nearL = pxState.lanterns[0];
        let bestD = 9999;
        for (const lan of pxState.lanterns) {
          const d = Math.hypot(lan.x - gl.x, lan.y - gl.y);
          if (d < bestD) { bestD = d; nearL = lan; }
        }
        const groundClearance = hillHeightAt(gl.x + pxState.scrollX) - gl.y;
        const inputs = [
          clamp((nearL.y - gl.y) / 180, -1, 1),
          clamp((groundClearance - 85) / 150, -1, 1),
          clamp(smooth.windPos, -1, 1),
          clamp(gl.vy / 120, -1, 1)
        ];
        const out = gl.brain.predict(inputs);
        // Combine neural vertical lift with gentle terrain clearance + lantern pursuit.
        const targetVy = (nearL.y - gl.y) * 0.85 + out[0] * 45 - (groundClearance < 65 ? 95 : 0);
        gl.vy = lerp(gl.vy, clamp(targetVy, -130, 130), 0.08);
        gl.y = clamp(gl.y + gl.vy * dt, height * 0.12, waterY - 48);
        gl.x += Math.sin(elapsed * 0.6 + gl.dna.freq) * 18 * dt;
        gl.x = clamp(gl.x, width * 0.12, width * 0.82);
        gl.wingPhase += (gl.dna.freq + smooth.m32 * 5) * dt;

        // Glowing sensor whisker toward nearest lantern.
        if (bestD < gl.dna.reach) {
          g.strokeStyle = 'rgba(130, 232, 255, 0.28)';
          g.lineWidth = 1;
          g.beginPath();
          g.moveTo(gl.x, gl.y);
          g.lineTo(nearL.x, nearL.y);
          g.stroke();
        }

        // Glider wing silhouette (DNA hue & wingspan!).
        const flap = Math.sin(gl.wingPhase) * gl.dna.span * 0.55;
        g.strokeStyle = hsl(gl.dna.hue, 92, 68, 0.94);
        g.lineWidth = 2.4;
        g.beginPath();
        g.moveTo(gl.x - gl.dna.span, gl.y - flap);
        g.quadraticCurveTo(gl.x - gl.dna.span * 0.3, gl.y - 4, gl.x + 6, gl.y);
        g.quadraticCurveTo(gl.x - gl.dna.span * 0.3, gl.y + 4, gl.x - gl.dna.span * 0.7, gl.y + flap * 0.7);
        g.stroke();
      }

      // 6b. HERO SPRITE: THE WAYFARER (cloaked hover-skiff + Verlet scarf fighting cliffs & DFAM meteors!)
      const wfHero = pxState.wayfarer;
      const groundAtHero = hillHeightAt(wfHero.x + pxState.scrollX);
      const groundAhead = hillHeightAt(wfHero.x + pxState.scrollX + 95);
      const meteorSpeedScale = 1 + smooth.tension * 0.45 + (gesture.category === 'storm' ? gesture.energy * 0.5 : 0);

      let nearMet = null;
      for (const m of pxState.meteors) {
        m.x += m.vx * meteorSpeedScale * dt;
        m.y += m.vy * meteorSpeedScale * dt;
        const dHero = Math.hypot(m.x - wfHero.x, m.y - wfHero.y);
        if (dHero < 28) {
          damageHero(17, wfHero.x, wfHero.y, 'METEOR STRIKE!');
          m.x = rand(width * 0.45, width * 1.25);
          m.y = rand(-120, -20);
          m.dodged = false;
        } else if (dHero < 64 && !m.dodged && m.x < wfHero.x) {
          m.dodged = true;
          closeCallHero(wfHero.x, wfHero.y, 'CLOSE CALL!');
        }
        if (m.y > waterY || m.x < -60) {
          m.x = rand(width * 0.35, width * 1.2);
          m.y = rand(-120, -10);
          m.dodged = false;
        }
        if (m.x > wfHero.x - 20 && m.x < wfHero.x + 240 && (!nearMet || dHero < Math.hypot(nearMet.x - wfHero.x, nearMet.y - wfHero.y))) {
          nearMet = m;
        }
        // Draw fiery falling DFAM storm shard!
        g.strokeStyle = 'rgba(255, 108, 64, 0.88)';
        g.lineWidth = 3;
        g.beginPath();
        g.moveTo(m.x, m.y);
        g.lineTo(m.x - m.vx * 0.08, m.y - m.vy * 0.08);
        g.stroke();
        g.fillStyle = '#ffd296';
        g.beginPath();
        g.arc(m.x, m.y, 4.5, 0, TAU);
        g.fill();
      }

      // Check cyan refuge lantern pickups for Wayfarer!
      let nearLan = null;
      let bestLanD = 9999;
      for (const lan of pxState.lanterns) {
        const dl = Math.hypot(lan.x - wfHero.x, lan.y - wfHero.y);
        if (dl < 32) {
          healHero(14, wfHero.x, wfHero.y, '+14% REFUGE');
          lan.x = width + rand(60, 180);
          lan.y = rand(height * 0.32, height * 0.60);
        } else if (lan.x > wfHero.x - 10 && dl < bestLanD) {
          bestLanD = dl;
          nearLan = lan;
        }
      }

      // Independent survival physics: gravity + downdrafts vs desperate hover-jet climbing!
      const downdraft = 180 + smooth.dfam * 90 + (gesture.category === 'wind' ? gesture.direction * 110 : 0);
      const safeCeiling = Math.min(groundAtHero, groundAhead) - 48;
      let wantY = nearLan ? clamp(nearLan.y, height * 0.25, safeCeiling) : safeCeiling - 35;
      if (nearMet && Math.abs(nearMet.y - wfHero.y) < 90) {
        // Duck or jump sharply away from falling meteor!
        wantY = nearMet.y < wfHero.y ? Math.min(safeCeiling, wfHero.y + 75) : Math.max(height * 0.18, wfHero.y - 95);
      }
      const thrust = wfHero.y > wantY ? -380 : -110;
      wfHero.jet = wfHero.y > wantY ? 1 : 0.2;
      wfHero.vy = clamp(wfHero.vy + (downdraft + thrust) * dt, -260, 240);
      wfHero.y = clamp(wfHero.y + wfHero.vy * dt, height * 0.16, groundAtHero - 18);
      if (wfHero.y >= groundAtHero - 20) {
        wfHero.vy = -140;
        damageHero(10, wfHero.x, wfHero.y, 'CLIFF SCRAPE!');
      }
      wfHero.pitch = lerp(wfHero.pitch, clamp(wfHero.vy * 0.0022, -0.42, 0.42), 0.16);

      // Update 7-node Verlet fluttering cloak/scarf whipping behind the Wayfarer!
      wfHero.scarf[0].x = wfHero.x - 6;
      wfHero.scarf[0].y = wfHero.y - 10;
      for (let i = 1; i < wfHero.scarf.length; i += 1) {
        const prev = wfHero.scarf[i - 1];
        const cur = wfHero.scarf[i];
        cur.x -= (155 + Math.abs(smooth.windPos) * 110) * dt;
        cur.y += Math.sin(elapsed * 14 + i * 0.8) * 32 * dt;
        const dx = cur.x - prev.x;
        const dy = cur.y - prev.y;
        const d = Math.hypot(dx, dy) || 1;
        cur.x = prev.x + (dx / d) * 9;
        cur.y = prev.y + (dy / d) * 9;
      }

      // Draw Verlet fluttering scarf!
      g.strokeStyle = hero.hull < 40 ? '#ff6e54' : '#f2c14e';
      g.lineWidth = 3.2;
      g.beginPath();
      wfHero.scarf.forEach((pt, idx) => (idx === 0 ? g.moveTo(pt.x, pt.y) : g.lineTo(pt.x, pt.y)));
      g.stroke();

      // Draw Wayfarer hover-skiff, cloaked rider, lantern & jump-jet flame!
      g.save();
      g.translate(wfHero.x, wfHero.y);
      g.rotate(wfHero.pitch);
      if (wfHero.jet > 0.5) {
        g.fillStyle = 'rgba(255, 168, 72, 0.85)';
        g.beginPath();
        g.moveTo(-12, 8);
        g.lineTo(-4, 24 + Math.random() * 14);
        g.lineTo(8, 8);
        g.closePath();
        g.fill();
      }
      g.fillStyle = '#141a29';
      g.strokeStyle = '#7ce4ff';
      g.lineWidth = 2;
      g.beginPath();
      g.moveTo(-22, 6);
      g.lineTo(24, 2);
      g.lineTo(14, 10);
      g.lineTo(-18, 10);
      g.closePath();
      g.fill();
      g.stroke();
      // Cloaked figure + glowing lantern prow.
      g.fillStyle = '#ece6d8';
      g.beginPath();
      g.moveTo(-8, 4);
      g.lineTo(-1, -16);
      g.lineTo(7, 4);
      g.closePath();
      g.fill();
      g.fillStyle = '#fff0b3';
      g.beginPath();
      g.arc(20, -2, 3.6, 0, TAU);
      g.fill();
      g.restore();

      // 7. DFAM Weather Particles (rain/embers/fireflies — Ch. 2 Gravity + Wind & Ch. 4 Particles).
      if (smooth.dfamTransient > 0.18 || smooth.dfam > 0.2) {
        const spawnCount = smooth.dfamTransient > 0.3 ? 7 : 2;
        for (let k = 0; k < spawnCount; k += 1) {
          pxState.particles.push({
            x: rand(0, width),
            y: rand(height * 0.15, waterY - 40),
            vx: -110 - smooth.dfam * 140 + windAngle * 90,
            vy: rand(35, 110),
            life: 1,
            ember: Math.random() < 0.55
          });
        }
      }
      for (let i = pxState.particles.length - 1; i >= 0; i -= 1) {
        const p = pxState.particles[i];
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.life -= dt * 1.1;
        if (p.life <= 0 || p.y > waterY) { pxState.particles.splice(i, 1); continue; }
        g.strokeStyle = p.ember ? rgba(255, 138, 76, p.life * 0.85) : rgba(164, 224, 255, p.life * 0.6);
        g.lineWidth = p.ember ? 2 : 1.1;
        g.beginPath();
        g.moveTo(p.x, p.y);
        g.lineTo(p.x - p.vx * 0.035, p.y - p.vy * 0.035);
        g.stroke();
      }

      // 8. Shimmering Reflective Nocturnal Lake Floor (live waveform ripples!).
      const lakeGrad = g.createLinearGradient(0, waterY, 0, height);
      lakeGrad.addColorStop(0, rgba(atm.skyHor[0] * 0.38, atm.skyHor[1] * 0.38, atm.skyHor[2] * 0.55, 1));
      lakeGrad.addColorStop(1, '#050810');
      g.fillStyle = lakeGrad;
      g.fillRect(0, waterY, width, height - waterY);

      const wf = data.waveforms?.mix;
      for (let r = 0; r < 14; r += 1) {
        const ry = lerp(waterY + 4, height - 6, r / 13);
        const amp = 2 + r * 0.45 + smooth.mix * 5;
        g.strokeStyle = r % 2 === 0 ? 'rgba(130, 226, 255, 0.22)' : 'rgba(242, 193, 78, 0.16)';
        g.lineWidth = 1.2;
        g.beginPath();
        for (let x = 0; x <= width; x += 28) {
          const sample = wf ? wf[Math.min(wf.length - 1, Math.floor((x / width) * wf.length))] : 0;
          const wy = ry + Math.sin(x * 0.025 + elapsed * 2.5 + r) * 1.5 + sample * amp * 4;
          if (x === 0) g.moveTo(x, wy);
          else g.lineTo(x, wy);
        }
        g.stroke();
      }
    }

    // =========================================================================
    // WORLD 4: MILKDROP WARP CATHEDRAL (Winamp Feedback Warp + Ch. 3, 4, 6, 7)
    // =========================================================================
    function renderMilkdrop(g, data, dt) {
      const m32K = data.knobs?.mother32 || {};
      const subK = data.knobs?.subharmonicon || {};
      const cables = data.patches || [];
      const cx = width * 0.5;
      const cy = height * 0.5;

      // 1. Authentic Winamp MilkDrop Previous-Frame Feedback Warp!
      g.fillStyle = '#05070d';
      g.fillRect(0, 0, width, height);

      const warpZoom = 1.012 + trailLevel * 0.016 + smooth.bass * 0.028 + Math.max(0, smooth.kickPos) * 0.042;
      const warpRot = (Math.sin(elapsed * 0.42) * 0.008 + ((m32K.lfoRate ?? 0.4) - 0.4) * 0.014) * (1 + smooth.m32);
      const decayAlpha = clamp(0.72 + trailLevel * 0.24, 0.55, 0.96);

      g.save();
      g.globalAlpha = decayAlpha;
      g.translate(cx, cy);
      g.rotate(warpRot);
      g.scale(warpZoom, warpZoom);
      g.drawImage(feedbackCanvas, -cx, -cy);
      g.restore();

      // Subtle vignette to keep center crisp and outer tunnel velvety.
      const vig = g.createRadialGradient(cx, cy, height * 0.14, cx, cy, width * 0.62);
      vig.addColorStop(0, 'rgba(5, 8, 16, 0.04)');
      vig.addColorStop(1, 'rgba(4, 6, 12, 0.34)');
      g.fillStyle = vig;
      g.fillRect(0, 0, width, height);

      // 2. Step Conway's Game of Life (Ch. 7) Mandala Ring on Subharmonicon pulses!
      mdState.lifeTimer += dt;
      if (mdState.lifeTimer > 0.28 || smooth.subPulse > 0.52) {
        mdState.lifeTimer = 0;
        stepLife(mdState.lifeGrid, mdState.lifeNext, LIFE_COLS, LIFE_ROWS);
        if (smooth.subPulse > 0.48) {
          const rx = Math.floor(Math.random() * LIFE_COLS);
          const ry = Math.floor(Math.random() * LIFE_ROWS);
          for (let d = -1; d <= 1; d += 1) {
            mdState.lifeGrid[((ry + d + LIFE_ROWS) % LIFE_ROWS) * LIFE_COLS + rx] = 1;
            mdState.lifeGrid[ry * LIFE_COLS + ((rx + d + LIFE_COLS) % LIFE_COLS)] = 1;
          }
        }
      }

      g.save();
      g.globalCompositeOperation = 'lighter';
      for (let y = 0; y < LIFE_ROWS; y += 1) {
        const ringR = 54 + (y / LIFE_ROWS) * 230;
        for (let x = 0; x < LIFE_COLS; x += 1) {
          if (!mdState.lifeGrid[y * LIFE_COLS + x]) continue;
          const ang = (x / LIFE_COLS) * TAU + elapsed * 0.18;
          const px = cx + Math.cos(ang) * ringR;
          const py = cy + Math.sin(ang) * ringR;
          g.fillStyle = rgba(84, 214, 255, 0.14 + smooth.sub * 0.22);
          g.fillRect(px - 2.2, py - 2.2, 4.4, 4.4);
        }
      }

      // 3. Spring-Coupled Harmonic Rings (Ch. 3 & 6) driven by DFAM kicks!
      mdState.angle += (0.35 + smooth.m32 * 0.9) * dt;
      const targets = [
        95 + smooth.dfam * 70,
        185 + smooth.m32 * 65,
        275 + smooth.sub * 75
      ];
      const ringCols = [SYNTH_COLORS.dfam, SYNTH_COLORS.mother32, SYNTH_COLORS.subharmonicon];
      for (let i = 0; i < 3; i += 1) {
        const sp = mdState.ringSprings[i];
        const kickBump = i === 0 ? smooth.dfamTransient * 90 : (i === 2 ? smooth.subPulse * 55 : smooth.m32Pulse * 55);
        const acc = -95 * (sp.r - (targets[i] + kickBump)) - 10 * sp.v;
        sp.v += acc * dt;
        sp.r = clamp(sp.r + sp.v * dt, 40, 350);

        const col = ringCols[i];
        g.strokeStyle = rgba(col.r, col.g, col.b, 0.42 + smooth.mix * 0.35);
        g.lineWidth = 1.6 + (i === 0 ? smooth.dfam * 2.5 : 1);
        g.beginPath();
        const segs = 90;
        for (let s = 0; s <= segs; s += 1) {
          const u = s / segs;
          const a = u * TAU + mdState.angle * (i % 2 === 0 ? 1 : -0.7);
          const harmonic = Math.sin(a * (3 + i * 2) + elapsed * 2.2) * (8 + smooth.tension * 22);
          const rr = sp.r + harmonic;
          const px = cx + Math.cos(a) * rr;
          const py = cy + Math.sin(a) * rr;
          if (s === 0) g.moveTo(px, py);
          else g.lineTo(px, py);
        }
        g.stroke();
      }

      // 4. Kaleidoscopic 3-Moog Live Polar Oscilloscope Ribbons!
      const folds = clamp(rhythmDiv(subK, 0, 5), 3, 8);
      const voices = [
        { wf: data.waveforms?.subharmonicon, rBase: 225, amp: 85, col: SYNTH_COLORS.subharmonicon, lvl: smooth.sub },
        { wf: data.waveforms?.mother32, rBase: 155, amp: 78, col: SYNTH_COLORS.mother32, lvl: smooth.m32 },
        { wf: data.waveforms?.dfam, rBase: 92, amp: 72, col: SYNTH_COLORS.dfam, lvl: smooth.dfam }
      ];
      for (const v of voices) {
        const wf = v.wf || data.waveforms?.mix;
        g.strokeStyle = rgba(v.col.r, v.col.g, v.col.b, 0.55 + v.lvl * 0.45);
        g.lineWidth = 1.8 + v.lvl * 2.4;
        g.beginPath();
        const pts = 128;
        for (let i = 0; i <= pts; i += 1) {
          const u = i / pts;
          const ang = u * TAU + elapsed * 0.35;
          let sample = Math.sin(ang * folds + elapsed * 3) * 0.14;
          if (wf && wf.length) {
            const foldedU = (u * folds) % 1;
            const idx = Math.min(wf.length - 1, Math.floor(foldedU * wf.length));
            sample = wf[idx];
          }
          const r = v.rBase + sample * v.amp * (0.7 + v.lvl * 1.4);
          const px = cx + Math.cos(ang) * r;
          const py = cy + Math.sin(ang) * r;
          if (i === 0) g.moveTo(px, py);
          else g.lineTo(px, py);
        }
        g.closePath();
        g.stroke();
      }

      // 5. Patch Cable Plasma Chords crisscrossing the cathedral!
      for (let i = 0; i < Math.min(cables.length, 8); i += 1) {
        const cable = cables[i];
        const col = SYNTH_COLORS[cable.from?.instrumentId] || SYNTH_COLORS.mother32;
        const a1 = (i / Math.max(1, cables.length)) * TAU + elapsed * 0.45;
        const a2 = a1 + Math.PI * 0.72 + Math.sin(elapsed + i) * 0.35;
        const r1 = mdState.ringSprings[0].r;
        const r2 = mdState.ringSprings[2].r;
        const x1 = cx + Math.cos(a1) * r1;
        const y1 = cy + Math.sin(a1) * r1;
        const x2 = cx + Math.cos(a2) * r2;
        const y2 = cy + Math.sin(a2) * r2;
        g.strokeStyle = rgba(col.r, col.g, col.b, 0.65);
        g.lineWidth = 2.2;
        g.beginPath();
        g.moveTo(x1, y1);
        g.quadraticCurveTo(cx + Math.cos((a1 + a2) * 0.5) * 90, cy + Math.sin((a1 + a2) * 0.5) * 90, x2, y2);
        g.stroke();
      }
      // 5b. HERO SPRITE: MOTH-09 fighting rotating crimson Iris-Blade shockwaves inside the MilkDrop vortex!
      const moth = mdState.moth;
      moth.wing += (14 + smooth.m32 * 10) * dt;
      if (smooth.dfamTransient > 0.38 && mdState.irises.length < 4) {
        mdState.irises.push({
          r: 28,
          gapAng: rand(0, TAU),
          gapWidth: clamp(0.84 - smooth.tension * 0.28, 0.44, 0.9),
          speed: 115 + smooth.dfam * 95 + (gesture.category === 'storm' ? gesture.energy * 90 : 0),
          passed: false
        });
      }
      if (mdState.irises.length === 0) {
        mdState.irises.push({ r: 30, gapAng: rand(0, TAU), gapWidth: 0.78, speed: 120, passed: false });
      }

      let threatIris = null;
      for (let i = mdState.irises.length - 1; i >= 0; i -= 1) {
        const ir = mdState.irises[i];
        ir.r += ir.speed * dt;
        ir.gapAng += (0.55 + ((m32K.lfoRate ?? 0.4) - 0.3) * 1.1 + (gesture.category === 'steer' ? gesture.direction * 1.4 : 0)) * dt;

        // Draw crimson iris blade arc leaving the glowing cyan safe gap!
        const gapHalf = ir.gapWidth * 0.5;
        g.strokeStyle = 'rgba(255, 76, 60, 0.85)';
        g.lineWidth = 4.2;
        g.beginPath();
        g.arc(cx, cy, ir.r, ir.gapAng + gapHalf, ir.gapAng + TAU - gapHalf);
        g.stroke();

        // Highlight the narrow safe window in cyan!
        g.strokeStyle = 'rgba(116, 238, 255, 0.9)';
        g.lineWidth = 2.6;
        g.beginPath();
        g.arc(cx, cy, ir.r, ir.gapAng - gapHalf, ir.gapAng + gapHalf);
        g.stroke();

        // Collision / Threading check as iris sweeps past MOTH-09's orbital radius!
        if (!ir.passed && ir.r >= moth.r - 8) {
          ir.passed = true;
          const diff = Math.abs(Math.atan2(Math.sin(moth.ang - ir.gapAng), Math.cos(moth.ang - ir.gapAng)));
          const mx = cx + Math.cos(moth.ang) * moth.r;
          const my = cy + Math.sin(moth.ang) * moth.r;
          if (diff <= gapHalf + 0.12) {
            closeCallHero(mx, my, 'GAP THREADED!');
            healHero(8, mx, my, '+8% THREAD');
          } else {
            damageHero(16, mx, my, 'IRIS SLASH!');
            moth.vr += 130;
          }
        }
        if (!ir.passed && (!threatIris || ir.r > threatIris.r)) threatIris = ir;
        if (ir.r > Math.max(width, height) * 0.65) mdState.irises.splice(i, 1);
      }

      // MOTH-09 independent frantic steering toward the approaching iris gap!
      if (threatIris) {
        const diff = Math.atan2(Math.sin(threatIris.gapAng - moth.ang), Math.cos(threatIris.gapAng - moth.ang));
        moth.vang = lerp(moth.vang, clamp(diff * 4.5, -4.2, 4.2), 0.16);
      } else {
        moth.vang = lerp(moth.vang, 1.1, 0.08);
      }
      // Vortex shear tries to drag MOTH-09 off-axis!
      moth.ang += (moth.vang + warpRot * 24) * dt;
      moth.vr = lerp(moth.vr, (195 - moth.r) * 2.2, 0.1);
      moth.r = clamp(moth.r + moth.vr * dt, 120, 290);

      const mx = cx + Math.cos(moth.ang) * moth.r;
      const my = cy + Math.sin(moth.ang) * moth.r;
      g.save();
      g.translate(mx, my);
      g.rotate(moth.ang + Math.PI * 0.5);
      const wingFlap = 12 + Math.sin(moth.wing) * 8;
      g.fillStyle = hero.hull < 40 ? '#ff6e54' : '#ffffff';
      g.strokeStyle = '#7ce4ff';
      g.lineWidth = 2.2;
      g.beginPath();
      g.moveTo(0, -14);
      g.lineTo(wingFlap, 6);
      g.lineTo(0, 12);
      g.lineTo(-wingFlap, 6);
      g.closePath();
      g.fill();
      g.stroke();
      g.restore();

      g.restore();

      // Store this frame into feedbackCanvas for next frame's MilkDrop warp!
      feedbackCtx.clearRect(0, 0, width, height);
      feedbackCtx.drawImage(sceneCanvas, 0, 0);
    }

    // =========================================================================
    // WORLD 5: NEUROEVOLUTION BIOSPHERE (NoC 2e Ch. 5–11 Ecosystem + Verlet Spine)
    // =========================================================================
    function renderBiosphere(g, data, dt) {
      const m32K = data.knobs?.mother32 || {};
      const cables = data.patches || [];
      const m32TamesDfam = cables.some(p => p.from?.instrumentId === 'mother32' && p.to?.instrumentId === 'dfam');

      // Deep bioluminescent ocean backdrop with gentle trail persistence.
      const bg = g.createRadialGradient(width * 0.5, height * 0.5, 60, width * 0.5, height * 0.5, width * 0.68);
      bg.addColorStop(0, `rgba(11, 24, 38, ${(1 - trailLevel * 0.55).toFixed(3)})`);
      bg.addColorStop(1, `rgba(5, 9, 16, ${(1 - trailLevel * 0.45).toFixed(3)})`);
      g.fillStyle = bg;
      g.fillRect(0, 0, width, height);

      // 1. Conway's Game of Life (Ch. 7) Glowing Nutrient Reef Floor!
      bioState.lifeTimer += dt;
      if (bioState.lifeTimer > 0.32 || smooth.subPulse > 0.52) {
        bioState.lifeTimer = 0;
        stepLife(bioState.lifeGrid, bioState.lifeNext, BIO_COLS, BIO_ROWS);
        if (smooth.subPulse > 0.45) {
          const rx = Math.floor(Math.random() * BIO_COLS);
          const ry = Math.floor(Math.random() * BIO_ROWS);
          bioState.lifeGrid[ry * BIO_COLS + rx] = 1;
          bioState.lifeGrid[ry * BIO_COLS + ((rx + 1) % BIO_COLS)] = 1;
          bioState.lifeGrid[((ry + 1) % BIO_ROWS) * BIO_COLS + rx] = 1;
        }
      }
      const cellW = width / BIO_COLS;
      const cellH = height / BIO_ROWS;
      for (let y = 0; y < BIO_ROWS; y += 1) {
        for (let x = 0; x < BIO_COLS; x += 1) {
          if (!bioState.lifeGrid[y * BIO_COLS + x]) continue;
          g.fillStyle = rgba(64, 198, 236, 0.075 + smooth.sub * 0.08);
          g.fillRect(x * cellW + 3, y * cellH + 3, cellW - 6, cellH - 6);
        }
      }

      // 2. Subharmonicon Bioluminescent Spore Reefs!
      if (smooth.subPulse > 0.36 && bioState.spores.length < 40) {
        bioState.spores.push({
          x: rand(120, width - 120),
          y: rand(95, height - 95),
          r: rand(5, 10) + smooth.sub * 4,
          energy: 1,
          phase: rand(0, TAU)
        });
      }
      for (const sp of bioState.spores) {
        sp.x += Math.sin(elapsed * 0.7 + sp.phase) * 9 * dt;
        sp.y += Math.cos(elapsed * 0.6 + sp.phase) * 9 * dt;
        const glow = g.createRadialGradient(sp.x, sp.y, 1, sp.x, sp.y, sp.r * 3.2);
        glow.addColorStop(0, 'rgba(130, 234, 255, 0.92)');
        glow.addColorStop(0.45, 'rgba(54, 196, 245, 0.35)');
        glow.addColorStop(1, 'rgba(54, 196, 245, 0)');
        g.fillStyle = glow;
        g.beginPath();
        g.arc(sp.x, sp.y, sp.r * 3.2, 0, TAU);
        g.fill();
      }

      // 3. DFAM Articulated Verlet-Spine Apex Leviathan (Ch. 6 Physics Constraints)!
      const head = bioState.levHead;
      let flockCx = width * 0.5;
      let flockCy = height * 0.5;
      if (bioState.bloops.length) {
        flockCx = bioState.bloops.reduce((s, b) => s + b.pos.x, 0) / bioState.bloops.length;
        flockCy = bioState.bloops.reduce((s, b) => s + b.pos.y, 0) / bioState.bloops.length;
      }
      if (m32TamesDfam) {
        // Mother-32 -> DFAM cable tames the leviathan into a protective guardian orbit!
        const orbitAng = elapsed * 0.85;
        const tx = flockCx + Math.cos(orbitAng) * 210;
        const ty = flockCy + Math.sin(orbitAng) * 145;
        head.vel.x = lerp(head.vel.x, (tx - head.pos.x) * 0.05, 0.1);
        head.vel.y = lerp(head.vel.y, (ty - head.pos.y) * 0.05, 0.1);
      } else {
        const dx = flockCx - head.pos.x;
        const dy = flockCy - head.pos.y;
        const d = Math.hypot(dx, dy) || 1;
        const lunge = 1.6 + smooth.dfam * 4.5 + smooth.dfamTransient * 7.5;
        head.vel.x = lerp(head.vel.x, (dx / d) * lunge + Math.cos(elapsed * 2.1) * 1.4, 0.08);
        head.vel.y = lerp(head.vel.y, (dy / d) * lunge + Math.sin(elapsed * 1.9) * 1.4, 0.08);
      }
      head.pos.x = clamp(head.pos.x + head.vel.x * dt * 60, 50, width - 50);
      head.pos.y = clamp(head.pos.y + head.vel.y * dt * 60, 50, height - 50);

      if (smooth.dfamTransient > 0.32) {
        bioState.ripples.push({ x: head.pos.x, y: head.pos.y, r: 16, life: 1 });
      }
      for (let i = bioState.ripples.length - 1; i >= 0; i -= 1) {
        const rp = bioState.ripples[i];
        rp.r += 240 * dt;
        rp.life -= dt * 1.25;
        if (rp.life <= 0) { bioState.ripples.splice(i, 1); continue; }
        g.strokeStyle = rgba(255, 118, 64, rp.life * 0.55);
        g.lineWidth = 2;
        g.beginPath();
        g.arc(rp.x, rp.y, rp.r, 0, TAU);
        g.stroke();
      }

      // Solve 14-segment Verlet spine chain!
      const spine = bioState.leviathan;
      spine[0].x = head.pos.x;
      spine[0].y = head.pos.y;
      const segLen = 15;
      for (let i = 1; i < spine.length; i += 1) {
        const prev = spine[i - 1];
        const cur = spine[i];
        const dx = cur.x - prev.x;
        const dy = cur.y - prev.y;
        const dist = Math.hypot(dx, dy) || 1;
        cur.x = prev.x + (dx / dist) * segLen;
        cur.y = prev.y + (dy / dist) * segLen;
      }
      // Draw glowing articulated leviathan body.
      for (let i = spine.length - 1; i >= 0; i -= 1) {
        const seg = spine[i];
        const t = 1 - i / spine.length;
        const r = 4 + t * (12 + smooth.dfam * 6);
        g.fillStyle = m32TamesDfam
          ? rgba(242, 193, 78, 0.35 + t * 0.55)
          : rgba(255, 104, 58, 0.32 + t * 0.65);
        g.beginPath();
        g.arc(seg.x, seg.y, r, 0, TAU);
        g.fill();
        if (i > 0 && i < spine.length - 2 && i % 2 === 0) {
          const prev = spine[i - 1];
          const ang = Math.atan2(prev.y - seg.y, prev.x - seg.x) + Math.PI * 0.5;
          const fin = (10 + t * 14) * (0.7 + 0.3 * Math.sin(elapsed * 8 - i));
          g.strokeStyle = rgba(255, 168, 96, 0.55 * t);
          g.lineWidth = 1.6;
          g.beginPath();
          g.moveTo(seg.x - Math.cos(ang) * fin, seg.y - Math.sin(ang) * fin);
          g.lineTo(seg.x + Math.cos(ang) * fin, seg.y + Math.sin(ang) * fin);
          g.stroke();
        }
      }

      // 4. Mother-32 Neuroevolution Bloops (Ch. 9 DNA + Ch. 10 Mini-Brain + Ch. 11 Raycast Sensors)!
      const speedMul = 0.75 + smooth.m32 * 0.95 + (m32K.cutoff ?? 0.5) * 0.4;
      for (let i = bioState.bloops.length - 1; i >= 0; i -= 1) {
        const b = bioState.bloops[i];
        b.age += dt;
        b.tailPhase += (b.dna.finRate + smooth.m32 * 6) * dt;

        // Sense nearest spore & DFAM leviathan!
        let nearSp = null;
        let spDist = 9999;
        let spIdx = -1;
        for (let j = 0; j < bioState.spores.length; j += 1) {
          const sp = bioState.spores[j];
          const d = Math.hypot(sp.x - b.pos.x, sp.y - b.pos.y);
          if (d < spDist) { spDist = d; nearSp = sp; spIdx = j; }
        }
        const levDist = Math.hypot(head.pos.x - b.pos.x, head.pos.y - b.pos.y);
        const heading = b.vel.heading();

        const spAngDiff = nearSp ? Math.atan2(nearSp.y - b.pos.y, nearSp.x - b.pos.x) - heading : 0;
        const levAngDiff = Math.atan2(head.pos.y - b.pos.y, head.pos.x - b.pos.x) - heading;
        const inputs = [
          Math.sin(spAngDiff),
          clamp(1 - spDist / b.dna.sensor, 0, 1),
          Math.sin(levAngDiff),
          clamp(1 - levDist / 220, 0, 1),
          clamp(b.energy, 0, 1)
        ];
        const out = b.brain.predict(inputs);

        // Combine evolved neural decision with natural foraging/evasion instinct.
        let desiredAng = heading + out[0] * 1.4 * dt * 3.5;
        if (nearSp && spDist < b.dna.sensor * 1.6) {
          desiredAng = lerp(desiredAng, Math.atan2(nearSp.y - b.pos.y, nearSp.x - b.pos.x), 0.14);
        }
        if (!m32TamesDfam && levDist < 175) {
          desiredAng = lerp(desiredAng, Math.atan2(b.pos.y - head.pos.y, b.pos.x - head.pos.x), 0.22);
        }
        const spd = b.dna.speed * speedMul * (0.75 + Math.abs(out[1]) * 0.45);
        b.vel.x = lerp(b.vel.x, Math.cos(desiredAng) * spd, 0.15);
        b.vel.y = lerp(b.vel.y, Math.sin(desiredAng) * spd, 0.15);
        b.pos.x += b.vel.x * dt * 42;
        b.pos.y += b.vel.y * dt * 42;

        // Soft arena walls.
        if (b.pos.x < 55) b.vel.x += 0.6;
        if (b.pos.x > width - 55) b.vel.x -= 0.6;
        if (b.pos.y < 55) b.vel.y += 0.6;
        if (b.pos.y > height - 55) b.vel.y -= 0.6;

        // Eat spore -> gain energy -> reproduce mutated offspring!
        if (nearSp && spDist < b.dna.size + nearSp.r + 5) {
          b.energy = Math.min(1.5, b.energy + 0.45);
          bioState.spores.splice(spIdx, 1);
          if (bioState.spores.length < 18) {
            bioState.spores.push({ x: rand(120, width - 120), y: rand(95, height - 95), r: rand(4, 9), energy: 1, phase: rand(0, TAU) });
          }
          if (b.energy > 1.28 && bioState.bloops.length < 30) {
            b.energy = 0.72;
            const child = spawnBloop(b.pos.x + rand(-18, 18), b.pos.y + rand(-18, 18), b);
            bioState.bloops.push(child);
            bioState.births += 1;
            bioState.generation = Math.max(bioState.generation, child.gen);
          }
        }
        b.energy -= dt * 0.018;
        if (b.energy <= 0.1 && bioState.bloops.length > 10) {
          bioState.bloops.splice(i, 1);
          continue;
        }

        // Draw Neuro-Bloop: sensor whiskers + translucent body + live firing synapses inside!
        const ang = b.vel.heading();
        if (nearSp && spDist < b.dna.sensor) {
          g.strokeStyle = 'rgba(116, 224, 255, 0.24)';
          g.lineWidth = 1;
          g.beginPath();
          g.moveTo(b.pos.x, b.pos.y);
          g.lineTo(nearSp.x, nearSp.y);
          g.stroke();
        }

        g.save();
        g.translate(b.pos.x, b.pos.y);
        g.rotate(ang);
        // Oscillating tail ribbon.
        const wag = Math.sin(b.tailPhase) * b.dna.size * 0.55;
        g.strokeStyle = hsl(b.dna.hue, 92, 66, 0.78);
        g.lineWidth = 2;
        g.beginPath();
        g.moveTo(-b.dna.size * 0.7, 0);
        g.quadraticCurveTo(-b.dna.size * 1.4, wag, -b.dna.size * 2.1, -wag * 0.6);
        g.stroke();

        // Translucent cell membrane.
        g.fillStyle = hsl(b.dna.hue, 88, 58, 0.28 + b.energy * 0.22);
        g.strokeStyle = hsl(b.dna.hue, 96, 72, 0.9);
        g.lineWidth = 1.6;
        g.beginPath();
        g.ellipse(0, 0, b.dna.size * 1.18, b.dna.size * 0.82, 0, 0, TAU);
        g.fill();
        g.stroke();

        // Live firing mini-brain hidden neuron dots inside the creature!
        for (let h = 0; h < 4; h += 1) {
          const act = Math.abs(b.brain.lastH[h] || 0);
          g.fillStyle = rgba(255, 255, 255, 0.25 + act * 0.75);
          g.beginPath();
          g.arc(-3 + h * 2.6, (h % 2 === 0 ? -2.2 : 2.2), 1.4, 0, TAU);
          g.fill();
        }
        g.restore();
      }

      // 4b. Toxic FM/Resonance Pressure Blooms + Crowned Alpha MATRIARCH Survival Struggle!
      if ((smooth.tension > 0.42 && Math.random() < dt * 0.9) || (gesture.category === 'storm' && gesture.energy > 0.45 && bioState.hazards.length < 5)) {
        bioState.hazards.push({ x: rand(130, width - 130), y: rand(100, height - 100), r: 10, maxR: rand(44, 78), life: 1 });
      }
      for (let i = bioState.hazards.length - 1; i >= 0; i -= 1) {
        const hz = bioState.hazards[i];
        hz.r = lerp(hz.r, hz.maxR, dt * 1.8);
        hz.life -= dt * 0.24;
        if (hz.life <= 0) { bioState.hazards.splice(i, 1); continue; }
        const hGrad = g.createRadialGradient(hz.x, hz.y, 4, hz.x, hz.y, hz.r);
        hGrad.addColorStop(0, rgba(255, 52, 74, hz.life * 0.55));
        hGrad.addColorStop(1, 'rgba(255, 42, 64, 0)');
        g.fillStyle = hGrad;
        g.beginPath();
        g.arc(hz.x, hz.y, hz.r, 0, TAU);
        g.fill();
        g.strokeStyle = rgba(255, 96, 84, hz.life * 0.72);
        g.lineWidth = 1.4;
        g.beginPath();
        g.arc(hz.x, hz.y, hz.r * 0.85, 0, TAU);
        g.stroke();
      }

      // Designate bioState.bloops[0] as THE MATRIARCH — larger golden crowned survivor!
      const matriarch = bioState.bloops[0];
      if (matriarch) {
        const dLev = Math.hypot(head.pos.x - matriarch.pos.x, head.pos.y - matriarch.pos.y);
        if (!m32TamesDfam && dLev < 32) {
          damageHero(18, matriarch.pos.x, matriarch.pos.y, 'LEVIATHAN BITE!');
          // Desperate bioluminescent decoy dash burst!
          const escAng = Math.atan2(matriarch.pos.y - head.pos.y, matriarch.pos.x - head.pos.x);
          matriarch.vel.x = Math.cos(escAng) * 7.5;
          matriarch.vel.y = Math.sin(escAng) * 7.5;
          bioState.ripples.push({ x: matriarch.pos.x, y: matriarch.pos.y, r: 10, life: 0.9 });
        } else if (!m32TamesDfam && dLev < 68 && smooth.dfamTransient > 0.25) {
          closeCallHero(matriarch.pos.x, matriarch.pos.y, 'EVADED JAWS!');
        }
        for (const hz of bioState.hazards) {
          const dh = Math.hypot(hz.x - matriarch.pos.x, hz.y - matriarch.pos.y);
          if (dh < hz.r * 0.75) {
            damageHero(12, matriarch.pos.x, matriarch.pos.y, 'TOXIC BLOOM!');
            matriarch.vel.x += ((matriarch.pos.x - hz.x) / (dh || 1)) * 4;
            matriarch.vel.y += ((matriarch.pos.y - hz.y) / (dh || 1)) * 4;
          }
        }
        // Draw Matriarch's golden survival crown halo & threat whisker!
        g.save();
        g.strokeStyle = hero.hull < 40 ? 'rgba(255, 88, 66, 0.92)' : 'rgba(255, 224, 118, 0.88)';
        g.lineWidth = 2.4;
        g.beginPath();
        g.arc(matriarch.pos.x, matriarch.pos.y, matriarch.dna.size * 1.75 + Math.sin(elapsed * 8) * 2, 0, TAU);
        g.stroke();
        if (!m32TamesDfam && dLev < 210) {
          g.strokeStyle = 'rgba(255, 92, 68, 0.45)';
          g.lineWidth = 1.4;
          g.setLineDash([4, 4]);
          g.beginPath();
          g.moveTo(matriarch.pos.x, matriarch.pos.y);
          g.lineTo(head.pos.x, head.pos.y);
          g.stroke();
          g.setLineDash([]);
        }
        g.restore();
      }

      // 5. Patch Cable Bioluminescent Synaptic Filaments!
      for (let i = 0; i < Math.min(cables.length, 6); i += 1) {
        const cable = cables[i];
        const col = SYNTH_COLORS[cable.from?.instrumentId] || SYNTH_COLORS.subharmonicon;
        const sp = bioState.spores[i % Math.max(1, bioState.spores.length)];
        const bl = bioState.bloops[i % Math.max(1, bioState.bloops.length)];
        if (!sp || !bl) continue;
        const p1 = cable.from?.instrumentId === 'dfam' ? head.pos : sp;
        const p2 = cable.to?.instrumentId === 'dfam' ? head.pos : bl.pos;
        g.strokeStyle = rgba(col.r, col.g, col.b, 0.42);
        g.lineWidth = 1.8;
        g.beginPath();
        g.moveTo(p1.x, p1.y);
        g.quadraticCurveTo((p1.x + p2.x) * 0.5, (p1.y + p2.y) * 0.5 - 38, p2.x, p2.y);
        g.stroke();
      }
    }

    // =========================================================================
    // WORLD 6: AUTOMATA & PENDULUM CITADEL (Ch. 3, 6, 7, 8, 10 Neural Constellation)
    // =========================================================================
    function renderCitadel(g, data, dt) {
      const subK = data.knobs?.subharmonicon || {};
      const m32K = data.knobs?.mother32 || {};
      const dfamK = data.knobs?.dfam || {};
      const cables = data.patches || [];

      g.fillStyle = '#070a12';
      g.fillRect(0, 0, width, height);

      // 1. Scrolling 1D Wolfram Cellular Automata Tapestry Backdrop (Ch. 7)!
      const rulePool = [90, 30, 110, 73, 150];
      citState.caRule = rulePool[(rhythmDiv(subK, 0, 4) + rhythmDiv(subK, 1, 5)) % rulePool.length];
      citState.caTimer += dt * (2.5 + smooth.sub * 6.5 + smooth.dfam * 4);
      if (citState.caTimer >= 0.42 || smooth.subPulse > 0.58) {
        citState.caTimer = 0;
        stepCitadelCA(citState.caRule);
      }

      const cellW = width / CIT_CA_COLS;
      const cellH = height / CIT_CA_ROWS;
      for (let r = 0; r < citState.caRows.length; r += 1) {
        const row = citState.caRows[r];
        const fadeRow = 1 - r / CIT_CA_ROWS;
        for (let c = 0; c < CIT_CA_COLS; c += 1) {
          if (!row[c]) continue;
          const hue = lerp(196, 40, c / CIT_CA_COLS);
          g.fillStyle = hsl(hue, 72, 48, fadeRow * (0.14 + smooth.sub * 0.16));
          g.fillRect(c * cellW + 1, r * cellH + 1, cellW - 2, cellH - 2);
        }
      }

      // Diegetic live waveform woven across the top cornice.
      drawDiegeticAurora(
        g,
        data.waveforms?.mix,
        height * 0.12,
        18 + smooth.mix * 22,
        'rgba(84, 214, 255, 0.2)',
        'rgba(242, 193, 78, 0.55)',
        elapsed
      );

      // 2. Three Coupled Chaotic Double Pendulums (Ch. 3 True Lagrangian Dynamics)!
      const grav = 0.62 + smooth.tension * 0.55;
      const subSteps = 2;
      const hStep = (dt * 2.4) / subSteps;

      for (let idx = 0; idx < citState.pendulums.length; idx += 1) {
        const p = citState.pendulums[idx];
        const voiceLvl = idx === 0 ? smooth.dfam : (idx === 1 ? smooth.m32 : smooth.sub);
        const pulse = idx === 0 ? smooth.dfamTransient : (idx === 1 ? smooth.m32Pulse : smooth.subPulse);

        if (pulse > 0.25) {
          p.v1 += (idx === 1 ? -1 : 1) * pulse * 0.14;
          p.v2 += pulse * 0.18;
        }

        for (let s = 0; s < subSteps; s += 1) {
          const num1 = -grav * (2 * p.m1 + p.m2) * Math.sin(p.a1);
          const num2 = -p.m2 * grav * Math.sin(p.a1 - 2 * p.a2);
          const num3 = -2 * Math.sin(p.a1 - p.a2) * p.m2 * (p.v2 * p.v2 * p.l2 + p.v1 * p.v1 * p.l1 * Math.cos(p.a1 - p.a2));
          const den = p.l1 * (2 * p.m1 + p.m2 - p.m2 * Math.cos(2 * p.a1 - 2 * p.a2));
          const acc1 = (num1 + num2 + num3) / (den || 1);

          const n4 = 2 * Math.sin(p.a1 - p.a2) * (
            p.v1 * p.v1 * p.l1 * (p.m1 + p.m2)
            + grav * (p.m1 + p.m2) * Math.cos(p.a1)
            + p.v2 * p.v2 * p.l2 * p.m2 * Math.cos(p.a1 - p.a2)
          );
          const den2 = p.l2 * (2 * p.m1 + p.m2 - p.m2 * Math.cos(2 * p.a1 - 2 * p.a2));
          const acc2 = n4 / (den2 || 1);

          p.v1 = clamp((p.v1 + acc1 * hStep * 14) * 0.997, -0.35, 0.35);
          p.v2 = clamp((p.v2 + acc2 * hStep * 14) * 0.997, -0.45, 0.45);
          p.a1 += p.v1 * hStep * 16;
          p.a2 += p.v2 * hStep * 16;
        }

        const ox = width * p.xRatio;
        const oy = height * 0.34;
        const x1 = ox + p.l1 * Math.sin(p.a1);
        const y1 = oy + p.l1 * Math.cos(p.a1);
        const x2 = x1 + p.l2 * Math.sin(p.a2);
        const y2 = y1 + p.l2 * Math.cos(p.a2);

        const trace = citState.traces[idx];
        trace.push({ x: x2, y: y2 });
        const maxTrace = Math.round(35 + trailLevel * 125);
        while (trace.length > maxTrace) trace.shift();

        // Draw silky calligraphic trace.
        if (trace.length > 2) {
          for (let t = 1; t < trace.length; t += 1) {
            const frac = t / trace.length;
            g.strokeStyle = rgba(p.color.r, p.color.g, p.color.b, frac * (0.55 + voiceLvl * 0.4));
            g.lineWidth = 1 + frac * 2.8;
            g.beginPath();
            g.moveTo(trace[t - 1].x, trace[t - 1].y);
            g.lineTo(trace[t].x, trace[t].y);
            g.stroke();
          }
        }

        // Pendulum arms & glowing bobs.
        g.strokeStyle = 'rgba(220, 232, 248, 0.38)';
        g.lineWidth = 1.6;
        g.beginPath();
        g.moveTo(ox, oy);
        g.lineTo(x1, y1);
        g.lineTo(x2, y2);
        g.stroke();

        g.fillStyle = p.color.hex;
        g.beginPath();
        g.arc(x1, y1, 5 + voiceLvl * 3, 0, TAU);
        g.arc(x2, y2, 7.5 + voiceLvl * 5.5, 0, TAU);
        g.fill();
      }

      // 3. Live 3-Layer Moog Neural Network Constellation (Ch. 10) Overlay!
      const inputs = [
        { label: 'DFAM CUT', val: dfamK.cutoff ?? 0.5, col: SYNTH_COLORS.dfam, inst: 'dfam' },
        { label: 'DFAM FM', val: dfamK.fm ?? 0.5, col: SYNTH_COLORS.dfam, inst: 'dfam' },
        { label: 'M-32 CUT', val: m32K.cutoff ?? 0.5, col: SYNTH_COLORS.mother32, inst: 'mother32' },
        { label: 'M-32 LFO', val: m32K.lfoRate ?? 0.5, col: SYNTH_COLORS.mother32, inst: 'mother32' },
        { label: 'SUB CUT', val: subK.cutoff ?? 0.5, col: SYNTH_COLORS.subharmonicon, inst: 'subharmonicon' }
      ];
      const hidden = [
        { val: clamp((inputs[0].val + inputs[2].val) * 0.5 + smooth.dfam * 0.4, 0, 1) },
        { val: clamp((inputs[1].val + inputs[3].val) * 0.5 + smooth.m32 * 0.4, 0, 1) },
        { val: clamp((inputs[2].val + inputs[4].val) * 0.5 + smooth.sub * 0.4, 0, 1) },
        { val: clamp(smooth.tension + smooth.mix * 0.4, 0, 1) }
      ];
      const outputs = [
        { label: 'DRIVE', val: smooth.dfam, col: SYNTH_COLORS.dfam },
        { label: 'MELODY', val: smooth.m32, col: SYNTH_COLORS.mother32 },
        { label: 'HARMONY', val: smooth.sub, col: SYNTH_COLORS.subharmonicon }
      ];

      const lx = [width * 0.14, width * 0.50, width * 0.86];
      const posIn = inputs.map((n, i) => ({ ...n, x: lx[0], y: lerp(height * 0.22, height * 0.78, i / (inputs.length - 1)) }));
      const posHid = hidden.map((n, i) => ({ ...n, x: lx[1], y: lerp(height * 0.26, height * 0.74, i / (hidden.length - 1)) }));
      const posOut = outputs.map((n, i) => ({ ...n, x: lx[2], y: lerp(height * 0.30, height * 0.70, i / (outputs.length - 1)) }));

      // Subtle synaptic web.
      for (const a of posIn) {
        for (const b of posHid) {
          const w = (a.val + b.val) * 0.5;
          g.strokeStyle = rgba(a.col.r, a.col.g, a.col.b, 0.08 + w * 0.16);
          g.lineWidth = 0.8 + w * 1.1;
          g.beginPath();
          g.moveTo(a.x, a.y);
          g.lineTo(b.x, b.y);
          g.stroke();
        }
      }
      for (const a of posHid) {
        for (const b of posOut) {
          const w = (a.val + b.val) * 0.5;
          g.strokeStyle = rgba(b.col.r, b.col.g, b.col.b, 0.1 + w * 0.22);
          g.lineWidth = 0.9 + w * 1.4;
          g.beginPath();
          g.moveTo(a.x, a.y);
          g.lineTo(b.x, b.y);
          g.stroke();
        }
      }

      // Active Patch Cables blaze as thick animated synaptic axons!
      for (let i = 0; i < Math.min(cables.length, 6); i += 1) {
        const cable = cables[i];
        const srcNode = posIn.find(n => n.inst === cable.from?.instrumentId) || posIn[0];
        const midNode = posHid[i % posHid.length];
        const dstNode = posOut.find(n => n.col === SYNTH_COLORS[cable.to?.instrumentId]) || posOut[i % posOut.length];
        const col = srcNode.col;
        g.strokeStyle = rgba(
          lerp(col.r, 255, gesture.cableGlow * 0.45),
          lerp(col.g, 255, gesture.cableGlow * 0.45),
          lerp(col.b, 255, gesture.cableGlow * 0.45),
          clamp(0.72 + gesture.cableGlow * 0.25, 0, 1)
        );
        g.lineWidth = 2.6 + gesture.cableGlow * 2.4;
        g.beginPath();
        g.moveTo(srcNode.x, srcNode.y);
        g.quadraticCurveTo(midNode.x, midNode.y, dstNode.x, dstNode.y);
        g.stroke();

        const u = (elapsed * 1.25 + i * 0.21) % 1;
        const px = (1 - u) * (1 - u) * srcNode.x + 2 * (1 - u) * u * midNode.x + u * u * dstNode.x;
        const py = (1 - u) * (1 - u) * srcNode.y + 2 * (1 - u) * u * midNode.y + u * u * dstNode.y;
        g.fillStyle = '#ffffff';
        g.beginPath();
        g.arc(px, py, 3.8, 0, TAU);
        g.fill();
      }

      // Draw neural nodes.
      for (const n of [...posIn, ...posHid, ...posOut]) {
        const col = n.col || { r: 220, g: 235, b: 255 };
        g.fillStyle = rgba(col.r, col.g, col.b, 0.35 + n.val * 0.65);
        g.beginPath();
        g.arc(n.x, n.y, 5.5 + n.val * 5.5, 0, TAU);
        g.fill();
        g.strokeStyle = 'rgba(255,255,255,0.65)';
        g.lineWidth = 1.2;
        g.stroke();
      }

      // 4. HERO SPRITE: SPARK-WALKER leaping across Wolfram ledges & dodging chaotic double-pendulum scythes!
      const wk = citState.walker;
      const sanc = citState.sanctuary;
      const floorY = height * 0.78;
      wk.jumpCool = Math.max(0, wk.jumpCool - dt);

      // Compute current world positions of all 3 swinging pendulum bobs!
      const bobs = citState.pendulums.map((p) => {
        const ox = width * p.xRatio;
        const oy = height * 0.34;
        const x1 = ox + p.l1 * Math.sin(p.a1);
        const y1 = oy + p.l1 * Math.cos(p.a1);
        return { x: x1 + p.l2 * Math.sin(p.a2), y: y1 + p.l2 * Math.cos(p.a2), r: 16 };
      });

      // Seek cyan sanctuary alcove while desperately leaping away from incoming pendulum bobs!
      let desiredVx = clamp((sanc.x - wk.x) * 1.4, -180, 180);
      let threatClose = false;
      for (const bob of bobs) {
        const db = Math.hypot(bob.x - wk.x, bob.y - wk.y);
        if (db < 26) {
          damageHero(17, wk.x, wk.y, 'PENDULUM HIT!');
          wk.vy = -340;
          wk.vx = (wk.x >= bob.x ? 240 : -240);
          wk.onGround = false;
        } else if (db < 95) {
          threatClose = true;
          desiredVx = (wk.x >= bob.x ? 240 : -240);
          if (wk.onGround && wk.jumpCool <= 0) {
            wk.vy = -360;
            wk.onGround = false;
            wk.jumpCool = 0.55;
            closeCallHero(wk.x, wk.y, 'SCYTHE LEAP!');
          }
        }
      }
      // Knob gestures jolt wind/gravity on Spark-Walker!
      const citWind = (gesture.category === 'wind' || gesture.category === 'steer') ? gesture.direction * 140 : 0;
      wk.vx = lerp(wk.vx, desiredVx + citWind, 0.12);
      wk.vy += (760 + smooth.tension * 180) * dt;
      wk.x = clamp(wk.x + wk.vx * dt, width * 0.14, width * 0.86);
      wk.y += wk.vy * dt;
      if (wk.y >= floorY) {
        wk.y = floorY;
        wk.vy = 0;
        wk.onGround = true;
      }

      // Catch sanctuary alcove to heal & relocate!
      if (Math.hypot(sanc.x - wk.x, sanc.y - wk.y) < 38) {
        healHero(15, wk.x, wk.y, '+15% SANCTUARY');
        sanc.x = rand(width * 0.2, width * 0.8);
        sanc.y = rand(height * 0.56, floorY - 12);
      }

      // Draw glowing cyan Sanctuary Alcove!
      const sGlow = g.createRadialGradient(sanc.x, sanc.y, 3, sanc.x, sanc.y, 36);
      sGlow.addColorStop(0, 'rgba(130, 240, 255, 0.92)');
      sGlow.addColorStop(1, 'rgba(84, 214, 255, 0)');
      g.fillStyle = sGlow;
      g.beginPath();
      g.arc(sanc.x, sanc.y, 36, 0, TAU);
      g.fill();
      g.strokeStyle = '#7ce4ff';
      g.lineWidth = 2;
      g.beginPath();
      g.arc(sanc.x, sanc.y, 13 + Math.sin(elapsed * 5) * 2.5, 0, TAU);
      g.stroke();

      // Draw Spark-Walker's glowing floor ledge & jump ribbon!
      g.strokeStyle = 'rgba(130, 200, 240, 0.34)';
      g.lineWidth = 2;
      g.beginPath();
      g.moveTo(width * 0.12, floorY + 12);
      g.lineTo(width * 0.88, floorY + 12);
      g.stroke();

      wk.trail.unshift({ x: wk.x, y: wk.y });
      if (wk.trail.length > 16) wk.trail.pop();
      for (let i = 1; i < wk.trail.length; i += 1) {
        const frac = 1 - i / wk.trail.length;
        g.strokeStyle = threatClose ? rgba(255, 168, 72, frac * 0.8) : rgba(124, 228, 255, frac * 0.7);
        g.lineWidth = 1.5 + frac * 3;
        g.beginPath();
        g.moveTo(wk.trail[i - 1].x, wk.trail[i - 1].y);
        g.lineTo(wk.trail[i].x, wk.trail[i].y);
        g.stroke();
      }
      // Draw luminous Spark-Walker figure + lantern staff!
      g.save();
      g.translate(wk.x, wk.y);
      g.fillStyle = hero.hull < 40 ? '#ff7d54' : '#ffffff';
      g.beginPath();
      g.arc(0, -10, 6, 0, TAU);
      g.fill();
      g.strokeStyle = '#f2c14e';
      g.lineWidth = 2.6;
      g.beginPath();
      g.moveTo(0, -4);
      g.lineTo(0, 10);
      g.moveTo(-8, 0);
      g.lineTo(8, -4);
      g.stroke();
      g.restore();
    }

    // -----------------------------------------------------------------------
    // DIEGETIC ATMOSPHERIC LIGHTING/MIST, DAMAGE VIGNETTE & FLOATING CALLOUTS
    // (Zero pasted-on overlay rings or arcs — all knob reactions reshape light, fog & physics!)
    // -----------------------------------------------------------------------
    function drawGlobalEffects(g) {
      // Volumetric horizon bloom when opening Cutoff (or rolling nocturnal mist when closing Cutoff)!
      if (gesture.lightShift > 0.05) {
        const bloom = g.createRadialGradient(width * 0.5, height * 0.38, 40, width * 0.5, height * 0.42, width * 0.62);
        bloom.addColorStop(0, rgba(255, 224, 148, gesture.lightShift * 0.24));
        bloom.addColorStop(0.5, rgba(112, 226, 255, gesture.lightShift * 0.11));
        bloom.addColorStop(1, 'rgba(0,0,0,0)');
        g.save();
        g.globalCompositeOperation = 'screen';
        g.fillStyle = bloom;
        g.fillRect(0, 0, width, height);
        g.restore();
      } else if (gesture.lightShift < -0.05) {
        const mistAmt = Math.min(1, -gesture.lightShift);
        const mist = g.createLinearGradient(0, height * 0.18, 0, height);
        mist.addColorStop(0, rgba(8, 12, 24, mistAmt * 0.34));
        mist.addColorStop(0.55, rgba(12, 18, 34, mistAmt * 0.22));
        mist.addColorStop(1, rgba(6, 9, 18, mistAmt * 0.45));
        g.fillStyle = mist;
        g.fillRect(0, 0, width, height);
      }
      // Subtle crimson/cyan survival vignette on hero hit or lifeline rescue!
      if (hero.hurtFlash > 0.06) {
        const vig = g.createRadialGradient(width * 0.5, height * 0.5, height * 0.28, width * 0.5, height * 0.5, width * 0.62);
        vig.addColorStop(0, 'rgba(0,0,0,0)');
        vig.addColorStop(1, rgba(255, 52, 42, hero.hurtFlash * 0.42));
        g.fillStyle = vig;
        g.fillRect(0, 0, width, height);
      } else if (hero.healFlash > 0.06) {
        const vig = g.createRadialGradient(width * 0.5, height * 0.5, height * 0.32, width * 0.5, height * 0.5, width * 0.62);
        vig.addColorStop(0, 'rgba(0,0,0,0)');
        vig.addColorStop(1, rgba(84, 214, 255, hero.healFlash * 0.25));
        g.fillStyle = vig;
        g.fillRect(0, 0, width, height);
      }
      // Diegetic floating callout right above the struggling sprite!
      if (hero.calloutLife > 0.04 && hero.callout) {
        const rise = (1.15 - hero.calloutLife) * 28;
        g.save();
        g.font = '700 13px ui-monospace, SFMono-Regular, Menlo, monospace';
        g.textAlign = 'center';
        const tw = g.measureText(hero.callout).width + 18;
        const cx = hero.calloutX;
        const cy = hero.calloutY - rise;
        g.globalAlpha = clamp(hero.calloutLife * 1.4, 0, 1);
        roundRectPath(g, cx - tw * 0.5, cy - 11, tw, 22, 6);
        g.fillStyle = 'rgba(7, 10, 16, 0.86)';
        g.fill();
        g.fillStyle = hero.calloutColor;
        g.fillText(hero.callout, cx, cy + 4);
        g.restore();
      }
    }

    // -----------------------------------------------------------------------
    // CRISP FRONT-CANVAS HUD OVERLAY (Never ghosts, drawn on opaque pills!)
    // -----------------------------------------------------------------------
    function drawHudOverlay(data) {
      if (!showOverlay) return;
      const activeId = currentActiveWorldId();
      const worldObj = WORLDS.find(w => w.id === activeId) || WORLDS[1];
      const cables = data.patches || [];

      ctx.save();
      const pad = 18;
      ctx.textBaseline = 'top';

      // Top-left narrative & chapter pill.
      const titleLine = selectedMode === 'journey'
        ? `${narrative.actTag}  ·  JOURNEY: ${worldObj.shortName.toUpperCase()}`
        : `${narrative.actTag}  ·  ${worldObj.shortName.toUpperCase()}`;
      const metaLine = `${worldObj.chapters}  ·  ${cables.length} cable${cables.length === 1 ? '' : 's'}  ·  ≈${Math.round(data.masterBpm || 120)} BPM${data.horizonLabel ? `  ·  ${data.horizonLabel}` : ''}`;

      ctx.font = '600 13px ui-monospace, SFMono-Regular, Menlo, monospace';
      const titleW = ctx.measureText(titleLine).width;
      ctx.font = '11.5px ui-monospace, SFMono-Regular, Menlo, monospace';
      const metaW = ctx.measureText(metaLine).width;
      const topBoxW = Math.min(width - 240, Math.max(titleW, metaW, 330) + 28);
      const topBoxH = selectedMode === 'journey' ? 74 : 68;

      roundRectPath(ctx, pad - 6, pad - 6, topBoxW, topBoxH, 7);
      ctx.fillStyle = 'rgba(7, 10, 16, 0.90)';
      ctx.fill();
      ctx.strokeStyle = hero.hull < 35 ? 'rgba(255, 92, 74, 0.65)' : 'rgba(130, 185, 225, 0.24)';
      ctx.lineWidth = 1;
      ctx.stroke();

      ctx.font = '600 13px ui-monospace, SFMono-Regular, Menlo, monospace';
      ctx.fillStyle = '#f4f0e6';
      ctx.fillText(titleLine, pad + 7, pad + 3);
      ctx.font = '11.5px ui-monospace, SFMono-Regular, Menlo, monospace';
      ctx.fillStyle = '#9bb2c9';
      ctx.fillText(metaLine, pad + 7, pad + 21);

      // Compact Hero Survival Integrity Bar inside top-left pill!
      const hullFrac = clamp(hero.hull / 100, 0, 1);
      const hullColor = hullFrac < 0.35 ? '#ff5f4d' : (hullFrac < 0.68 ? '#f2c14e' : '#54d6ff');
      const heroLine = `${hero.name} · ${Math.round(hero.hull)}% · ${hero.state} (${hero.closeCalls} close)`;
      ctx.font = '600 10.5px ui-monospace, SFMono-Regular, Menlo, monospace';
      ctx.fillStyle = hullColor;
      ctx.fillText(heroLine, pad + 7, pad + 39);
      const barY = pad + 54;
      ctx.fillStyle = 'rgba(255, 255, 255, 0.12)';
      ctx.fillRect(pad + 7, barY, topBoxW - 26, 4);
      ctx.fillStyle = hullColor;
      ctx.fillRect(pad + 7, barY, (topBoxW - 26) * hullFrac, 4);

      // Subtle Journey progress hairline inside top-left pill.
      if (selectedMode === 'journey') {
        const prog = clamp(journeyTimer / JOURNEY_HOLD_SEC, 0, 1);
        ctx.fillStyle = 'rgba(255, 255, 255, 0.09)';
        ctx.fillRect(pad + 7, pad + 61, topBoxW - 26, 2);
        ctx.fillStyle = '#7ce4ff';
        ctx.fillRect(pad + 7, pad + 61, (topBoxW - 26) * prog, 2);
      }

      // Live Direct-Touch Gesture Callout Badge (only visible for 2.6s while twisting a knob or patching!).
      if (gesture.badgeLife > 0.05 && gesture.badge) {
        const gCol = SYNTH_COLORS[gesture.instrumentId] || SYNTH_COLORS.mother32;
        ctx.save();
        ctx.globalAlpha = clamp(gesture.badgeLife * 1.2, 0, 1);
        ctx.font = '600 12px ui-monospace, SFMono-Regular, Menlo, monospace';
        const gw = Math.min(width - 180, ctx.measureText(gesture.badge).width + 26);
        const gx = width * 0.5 - gw * 0.5;
        const gy = pad + (topBoxH > 70 ? 2 : 0);
        roundRectPath(ctx, gx, gy - 4, gw, 26, 999);
        ctx.fillStyle = 'rgba(10, 14, 22, 0.92)';
        ctx.fill();
        ctx.strokeStyle = rgba(gCol.r, gCol.g, gCol.b, 0.78);
        ctx.lineWidth = 1.4;
        ctx.stroke();
        ctx.textAlign = 'center';
        ctx.fillStyle = '#f8f4ea';
        ctx.fillText(gesture.badge, width * 0.5, gy + 2);
        ctx.restore();
      }

      // Bottom-left 3-voice mini-meter pill.
      const barBaseY = height - pad - 4;
      const barMaxH = 38;
      const voices = [
        { k: 'D', v: smooth.dfam, col: SYNTH_COLORS.dfam.hex },
        { k: 'M', v: smooth.m32, col: SYNTH_COLORS.mother32.hex },
        { k: 'S', v: smooth.sub, col: SYNTH_COLORS.subharmonicon.hex }
      ];
      roundRectPath(ctx, pad - 6, barBaseY - barMaxH - 12, 62, barMaxH + 22, 7);
      ctx.fillStyle = 'rgba(7, 10, 16, 0.88)';
      ctx.fill();
      ctx.strokeStyle = 'rgba(130, 185, 225, 0.2)';
      ctx.stroke();

      voices.forEach((b, idx) => {
        const bx = pad + 4 + idx * 16;
        ctx.fillStyle = 'rgba(255, 255, 255, 0.12)';
        ctx.fillRect(bx, barBaseY - barMaxH, 7, barMaxH);
        const h = Math.max(3, b.v * barMaxH);
        ctx.fillStyle = b.col;
        ctx.fillRect(bx, barBaseY - h, 7, h);
      });

      // Bottom-right live narrative caption pill.
      ctx.font = '500 13px system-ui, -apple-system, sans-serif';
      const capW = Math.min(width - 140, ctx.measureText(narrative.caption).width + 26);
      roundRectPath(ctx, width - pad - capW + 4, height - pad - 28, capW, 30, 7);
      ctx.fillStyle = 'rgba(7, 10, 16, 0.88)';
      ctx.fill();
      ctx.strokeStyle = 'rgba(130, 185, 225, 0.22)';
      ctx.stroke();

      ctx.textAlign = 'right';
      ctx.fillStyle = '#ece8dc';
      ctx.fillText(narrative.caption, width - pad - 8, height - pad - 20);

      // Top-right REC indicator while recording video.
      if (videoRecorder && videoRecorder.state === 'recording') {
        const recBoxW = 114;
        roundRectPath(ctx, width - pad - recBoxW + 4, pad - 6, recBoxW, 28, 7);
        ctx.fillStyle = 'rgba(22, 8, 10, 0.92)';
        ctx.fill();
        ctx.strokeStyle = 'rgba(255, 92, 78, 0.5)';
        ctx.stroke();
        ctx.fillStyle = '#ff574b';
        ctx.beginPath();
        ctx.arc(width - pad - recBoxW + 18, pad + 8, 5, 0, TAU);
        ctx.fill();
        ctx.font = '700 12px ui-monospace, monospace';
        ctx.fillStyle = '#ffccc7';
        ctx.fillText('REC VIDEO', width - pad - 8, pad + 2);
      }
      ctx.restore();
    }

    function renderWorldById(g, worldId, data, dt) {
      if (worldId === 'highway') renderHighway(g, data, dt);
      else if (worldId === 'terrain3d') renderTerrain3d(g, data, dt);
      else if (worldId === 'parallax') renderParallax(g, data, dt);
      else if (worldId === 'milkdrop') renderMilkdrop(g, data, dt);
      else if (worldId === 'biosphere') renderBiosphere(g, data, dt);
      else renderCitadel(g, data, dt);
    }

    // -----------------------------------------------------------------------
    // CHOREOGRAPHED TEAR-DOWN OLD SCENE -> BUILD-UP NEW SCENE TRANSITIONS
    // Phase 1 (0.0 -> 0.5): physically dismantles prevCanvas into fragments/slats/vortex/columns
    // Phase 2 (0.5 -> 1.0): physically constructs sceneCanvas out of flying shards/laser-beams/iris/columns
    // -----------------------------------------------------------------------
    function renderTearDownBuildUp(outCtx, t) {
      const activeId = currentActiveWorldId();
      const worldObj = WORLDS.find(w => w.id === activeId) || WORLDS[1];
      const tearT = clamp(t / 0.5, 0, 1);        // 0 -> 1 during Phase 1
      const buildT = clamp((t - 0.5) / 0.5, 0, 1); // 0 -> 1 during Phase 2

      // Deep blueprint void visible between tear-down and build-up!
      outCtx.fillStyle = '#050811';
      outCtx.fillRect(0, 0, width, height);

      // Faint glowing architectural wireframe grid during mid-transition construction!
      const voidVis = Math.sin(t * Math.PI);
      if (voidVis > 0.05) {
        outCtx.save();
        outCtx.strokeStyle = rgba(84, 214, 255, voidVis * 0.16);
        outCtx.lineWidth = 1;
        const step = 64;
        for (let x = 0; x <= width; x += step) {
          outCtx.beginPath(); outCtx.moveTo(x, 0); outCtx.lineTo(x, height); outCtx.stroke();
        }
        for (let y = 0; y <= height; y += step) {
          outCtx.beginPath(); outCtx.moveTo(0, y); outCtx.lineTo(width, y); outCtx.stroke();
        }
        outCtx.restore();
      }

      if (activeTransitionStyle === 'shatter') {
        const tw = width / TILE_COLS;
        const th = height / TILE_ROWS;
        if (t < 0.5) {
          // TEAR DOWN: old scene fractures into 84 tumbling tiles blasted outward & dropping!
          for (const tile of transitionTiles) {
            const local = smoothstep(clamp((tearT - tile.delay * 0.65) / (1 - tile.delay * 0.65), 0, 1));
            const sx = tile.c * tw;
            const sy = tile.r * th;
            const dx = tile.vx * local * local;
            const dy = tile.vy * local + 540 * local * local;
            const rot = tile.rot * local;
            const sc = Math.max(0.05, 1 - local * 0.55);
            outCtx.save();
            outCtx.globalAlpha = clamp(1 - local * 1.1, 0, 1);
            outCtx.translate(sx + tw * 0.5 + dx, sy + th * 0.5 + dy);
            outCtx.rotate(rot);
            outCtx.scale(sc, sc);
            outCtx.drawImage(prevCanvas, sx, sy, tw, th, -tw * 0.5, -th * 0.5, tw, th);
            if (local > 0.04) {
              outCtx.strokeStyle = rgba(255, 126, 68, (1 - local) * 0.85);
              outCtx.lineWidth = 1.6;
              outCtx.strokeRect(-tw * 0.5, -th * 0.5, tw, th);
            }
            outCtx.restore();
          }
        } else {
          // BUILD UP: new scene tiles swoop in from outer space and weld tightly into place!
          for (const tile of transitionTiles) {
            const local = smoothstep(clamp((buildT - tile.delay * 0.55) / (1 - tile.delay * 0.55), 0, 1));
            const rem = 1 - local;
            const sx = tile.c * tw;
            const sy = tile.r * th;
            const dx = tile.inX * rem * rem;
            const dy = tile.inY * rem * rem;
            const rot = tile.inRot * rem;
            const sc = 0.4 + local * 0.6;
            outCtx.save();
            outCtx.globalAlpha = clamp(local * 1.25, 0, 1);
            outCtx.translate(sx + tw * 0.5 + dx, sy + th * 0.5 + dy);
            outCtx.rotate(rot);
            outCtx.scale(sc, sc);
            outCtx.drawImage(sceneCanvas, sx, sy, tw, th, -tw * 0.5, -th * 0.5, tw, th);
            if (rem > 0.03) {
              outCtx.strokeStyle = rgba(84, 214, 255, rem * 0.9);
              outCtx.lineWidth = 1.8;
              outCtx.strokeRect(-tw * 0.5, -th * 0.5, tw, th);
            }
            outCtx.restore();
          }
        }
      } else if (activeTransitionStyle === 'slats') {
        const bands = 24;
        const bh = height / bands;
        if (t < 0.5) {
          // TEAR DOWN: horizontal cinema ribbons unzip left/right!
          for (let i = 0; i < bands; i += 1) {
            const distMid = Math.abs(i / (bands - 1) - 0.5) * 2;
            const local = smoothstep(clamp((tearT - distMid * 0.35) / 0.65, 0, 1));
            const dir = i % 2 === 0 ? 1 : -1;
            const ox = dir * local * local * width * 1.15;
            outCtx.save();
            outCtx.globalAlpha = clamp(1 - local * 0.95, 0, 1);
            outCtx.drawImage(prevCanvas, 0, i * bh, width, bh, ox, i * bh, width, bh);
            if (local > 0.05) {
              outCtx.fillStyle = dir > 0 ? 'rgba(255, 118, 64, 0.7)' : 'rgba(242, 193, 78, 0.7)';
              outCtx.fillRect(ox + (dir > 0 ? 0 : width - 5), i * bh, 5, bh);
            }
            outCtx.restore();
          }
        } else {
          // BUILD UP: new scene laser-constructs outward from the center horizon!
          const revealH = smoothstep(buildT) * height * 0.5;
          const topY = height * 0.5 - revealH;
          const botY = height * 0.5 + revealH;
          outCtx.save();
          outCtx.beginPath();
          outCtx.rect(0, topY, width, revealH * 2);
          outCtx.clip();
          outCtx.drawImage(sceneCanvas, 0, 0);
          outCtx.restore();
          // Glowing twin laser construction scan-bars!
          const scanAlpha = clamp((1 - buildT) * 1.4, 0, 1);
          outCtx.fillStyle = rgba(102, 236, 255, scanAlpha);
          outCtx.fillRect(0, topY - 2, width, 4);
          outCtx.fillRect(0, botY - 2, width, 4);
        }
      } else if (activeTransitionStyle === 'vortex') {
        const cx = width * 0.5;
        const cy = height * 0.5;
        if (t < 0.5) {
          // TEAR DOWN: gravity implodes the old scene into a spinning singularity!
          const e = smoothstep(tearT);
          const sc = Math.max(0.02, 1 - e * 0.98);
          outCtx.save();
          outCtx.globalAlpha = clamp(1 - e * 0.92, 0, 1);
          outCtx.translate(cx, cy);
          outCtx.rotate(e * 2.1);
          outCtx.scale(sc, sc);
          outCtx.drawImage(prevCanvas, -cx, -cy);
          outCtx.restore();
          // Blazing singularity core!
          const coreR = 14 + e * 65;
          const grad = outCtx.createRadialGradient(cx, cy, 2, cx, cy, coreR);
          grad.addColorStop(0, rgba(255, 245, 215, e));
          grad.addColorStop(0.5, rgba(84, 214, 255, e * 0.6));
          grad.addColorStop(1, 'rgba(0,0,0,0)');
          outCtx.fillStyle = grad;
          outCtx.beginPath();
          outCtx.arc(cx, cy, coreR, 0, TAU);
          outCtx.fill();
        } else {
          // BUILD UP: radial iris detonation unfolds the brand new scene!
          const e = smoothstep(buildT);
          const rad = Math.max(12, e * Math.hypot(cx, cy) * 1.06);
          outCtx.save();
          outCtx.beginPath();
          outCtx.arc(cx, cy, rad, 0, TAU);
          outCtx.clip();
          outCtx.drawImage(sceneCanvas, 0, 0);
          outCtx.restore();
          outCtx.strokeStyle = rgba(124, 234, 255, (1 - e) * 0.95);
          outCtx.lineWidth = 4 + (1 - e) * 6;
          outCtx.beginPath();
          outCtx.arc(cx, cy, rad, 0, TAU);
          outCtx.stroke();
        }
      } else {
        // COLUMNS: Vertical waterfall melt tear-down -> rising architectural horizon build-up!
        const cols = 32;
        const cw = width / cols;
        if (t < 0.5) {
          for (let i = 0; i < cols; i += 1) {
            const stagger = (perlin3(i * 0.35, 1.2, 0.5) * 0.5 + 0.5) * 0.38;
            const local = smoothstep(clamp((tearT - stagger) / (1 - stagger), 0, 1));
            const oy = local * local * (height + 120);
            outCtx.save();
            outCtx.globalAlpha = clamp(1 - local * 0.9, 0, 1);
            outCtx.drawImage(prevCanvas, i * cw, 0, cw, height, i * cw, oy, cw, height);
            if (local > 0.05) {
              outCtx.fillStyle = 'rgba(255, 134, 68, 0.78)';
              outCtx.fillRect(i * cw, oy, cw, 4);
            }
            outCtx.restore();
          }
        } else {
          for (let i = 0; i < cols; i += 1) {
            const stagger = (perlin3(i * 0.35, 4.1, 0.5) * 0.5 + 0.5) * 0.35;
            const local = smoothstep(clamp((buildT - stagger) / (1 - stagger), 0, 1));
            const rem = 1 - local;
            const oy = rem * rem * (height + 90);
            outCtx.save();
            outCtx.globalAlpha = clamp(local * 1.25, 0, 1);
            outCtx.drawImage(sceneCanvas, i * cw, 0, cw, height, i * cw, oy, cw, height);
            if (rem > 0.03) {
              outCtx.fillStyle = 'rgba(102, 236, 255, 0.88)';
              outCtx.fillRect(i * cw, oy, cw, 4);
            }
            outCtx.restore();
          }
        }
      }

      // Dramatic Midpoint Chapter Title Banner (0.28 -> 0.78)!
      const bannerAlpha = clamp(Math.sin(clamp((t - 0.24) / 0.56, 0, 1) * Math.PI) * 1.25, 0, 1);
      if (bannerAlpha > 0.04) {
        outCtx.save();
        outCtx.globalAlpha = bannerAlpha;
        const head = t < 0.5 ? 'DISMANTLING WORLD…' : `CONSTRUCTING  ·  ${worldObj.shortName.toUpperCase()}`;
        const sub = `${transitionReason || 'ENDLESS JOURNEY'}  ·  PROTAGONIST: ${hero.name}`;
        outCtx.font = '700 20px ui-monospace, SFMono-Regular, Menlo, monospace';
        const hw = outCtx.measureText(head).width;
        outCtx.font = '600 12px ui-monospace, SFMono-Regular, Menlo, monospace';
        const sw = outCtx.measureText(sub).width;
        const bw = Math.max(hw, sw) + 52;
        const bx = width * 0.5 - bw * 0.5;
        const by = height * 0.5 - 34;
        roundRectPath(outCtx, bx, by, bw, 68, 10);
        outCtx.fillStyle = 'rgba(7, 10, 18, 0.92)';
        outCtx.fill();
        outCtx.strokeStyle = t < 0.5 ? 'rgba(255, 118, 64, 0.7)' : 'rgba(84, 214, 255, 0.85)';
        outCtx.lineWidth = 1.6;
        outCtx.stroke();
        outCtx.textAlign = 'center';
        outCtx.textBaseline = 'middle';
        outCtx.font = '700 20px ui-monospace, SFMono-Regular, Menlo, monospace';
        outCtx.fillStyle = '#f6f2e8';
        outCtx.fillText(head, width * 0.5, by + 24);
        outCtx.font = '600 12px ui-monospace, SFMono-Regular, Menlo, monospace';
        outCtx.fillStyle = t < 0.5 ? '#ffaa78' : '#7ce4ff';
        outCtx.fillText(sub, width * 0.5, by + 49);
        outCtx.restore();
      }
    }

    function renderFrame(timestamp) {
      const nowWall = performance.now();
      if (lastRenderWallMs && nowWall - lastRenderWallMs < 11) return;
      lastRenderWallMs = nowWall;
      const dt = lastTimestamp ? clamp((timestamp - lastTimestamp) / 1000, 0.004, 0.05) : 0.016;
      lastTimestamp = timestamp;
      elapsed += dt;

      const data = getFrameData ? getFrameData() : {};
      updateTelemetryAndNarrative(data, dt);

      const activeId = currentActiveWorldId();
      renderWorldById(sceneCtx, activeId, data, dt);

      // Composite final scene onto visible canvas (with Tear-Down -> Build-Up transition or live beat-zoom!).
      ctx.save();
      ctx.clearRect(0, 0, width, height);

      if (morphProgress < 1) {
        renderTearDownBuildUp(ctx, morphProgress);
      } else {
        // Subtle beat-reactive micro-zoom & impact camera shake for physical tension!
        const shakeX = gesture.shake > 0.04 ? (Math.random() - 0.5) * 12 * gesture.shake : 0;
        const shakeY = gesture.shake > 0.04 ? (Math.random() - 0.5) * 10 * gesture.shake : 0;
        if ((activeId !== 'milkdrop' && Math.abs(smooth.kickPos) > 0.01) || gesture.shake > 0.04) {
          const z = 1 + (activeId !== 'milkdrop' ? Math.max(0, smooth.kickPos) * 0.018 : 0) + gesture.shake * 0.012;
          ctx.translate(width * 0.5 + shakeX, height * 0.5 + shakeY);
          ctx.scale(z, z);
          ctx.translate(-width * 0.5, -height * 0.5);
        }
        ctx.drawImage(sceneCanvas, 0, 0);
      }
      ctx.restore();

      // Draw global knob/patch shockwaves, survival vignette, and floating sprite callouts!
      drawGlobalEffects(ctx);

      // Always draw crisp HUD directly on top of the final composited canvas.
      drawHudOverlay(data);

      // Zero-copy blit into separate New-Tab stage canvas if open!
      if (popWin && !popWin.closed && popCtx) {
        if (popCanvas.width !== width || popCanvas.height !== height) {
          popCanvas.width = width;
          popCanvas.height = height;
        }
        popCtx.drawImage(canvas, 0, 0);
      } else if (popWin && popWin.closed) {
        cleanupPopoutState();
      }
    }

    // -----------------------------------------------------------------------
    // SEPARATE NEW-TAB STAGE WINDOW (with independent Fullscreen & 2-way sync)
    // -----------------------------------------------------------------------
    function syncPopoutUi() {
      if (!popControls || !popWin || popWin.closed) return;
      if (popControls.modeSelect && popControls.modeSelect.value !== selectedMode) {
        popControls.modeSelect.value = selectedMode;
      }
      if (popControls.trailSlider && Math.abs(Number(popControls.trailSlider.value) - trailLevel) > 0.005) {
        popControls.trailSlider.value = String(trailLevel);
      }
      if (popControls.overlayCheck) {
        popControls.overlayCheck.checked = showOverlay;
      }
      if (popControls.recBtn) {
        const isRec = Boolean(videoRecorder && videoRecorder.state === 'recording');
        popControls.recBtn.textContent = isRec ? 'Stop & Save Video' : 'Record Video';
        popControls.recBtn.dataset.recording = String(isRec);
      }
      if (popControls.fsBtn && popWin.document) {
        const isFs = Boolean(popWin.document.fullscreenElement);
        popControls.fsBtn.textContent = isFs ? 'Exit Fullscreen' : 'Fullscreen';
        popControls.fsBtn.setAttribute('aria-pressed', String(isFs));
      }
    }

    function cleanupPopoutState() {
      if (popRafId && popWin && !popWin.closed) {
        try { popWin.cancelAnimationFrame(popRafId); } catch {}
      }
      popRafId = 0;
      popWin = null;
      popCanvas = null;
      popCtx = null;
      popControls = null;
      popBarHovered = false;
      onPopoutStateChange({ open: false });
    }

    function closePopoutStage() {
      if (popWin && !popWin.closed) {
        try { popWin.close(); } catch {}
      }
      cleanupPopoutState();
    }

    function openPopoutStage() {
      if (popWin && !popWin.closed) {
        try { popWin.focus(); } catch {}
        syncPopoutUi();
        return { ok: true, focused: true };
      }
      // Open as a real separate browser tab (no size spec) for dual-monitor / TV / independent Fullscreen.
      const w = window.open('', 'moog-visualizer-stage');
      if (!w) {
        return { ok: false, reason: 'Popup blocked — allow pop-ups for this page to send the visualizer to a new tab.' };
      }
      popWin = w;
      const doc = w.document;
      doc.open();
      doc.write(`<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Moog Three-Tier — Live Visualizer Stage</title>
<style>
  * { box-sizing: border-box; }
  html, body {
    margin: 0; padding: 0; width: 100%; height: 100%; overflow: hidden;
    background: #05070d; color: #f2ede2;
    font-family: system-ui, -apple-system, BlinkMacSystemFont, sans-serif;
  }
  #stageWrap {
    position: relative; width: 100vw; height: 100vh;
    display: flex; align-items: center; justify-content: center; background: #05070d;
  }
  #stageCanvas {
    width: 100vw; height: 100vh; object-fit: contain; display: block; cursor: pointer;
  }
  #stageBar {
    position: fixed; left: 50%; bottom: 18px; transform: translateX(-50%);
    display: flex; flex-wrap: wrap; align-items: center; gap: 10px;
    padding: 8px 14px; border-radius: 999px;
    background: rgba(10, 13, 20, 0.88);
    border: 1px solid rgba(130, 185, 225, 0.28);
    box-shadow: 0 12px 32px rgba(0, 0, 0, 0.6);
    backdrop-filter: blur(8px);
    transition: opacity 0.35s ease, transform 0.35s ease;
    z-index: 20; font-size: 12.5px;
  }
  #stageBar[data-hidden="true"] {
    opacity: 0; pointer-events: none; transform: translate(-50%, 10px);
  }
  #stageBar label {
    display: inline-flex; align-items: center; gap: 6px; color: #b9c5d4; white-space: nowrap;
  }
  #stageBar select, #stageBar button {
    background: #141a26; color: #f2ede2; border: 1px solid #303b4f;
    border-radius: 6px; padding: 5px 10px; font: inherit; cursor: pointer;
  }
  #stageBar select:hover, #stageBar button:hover { border-color: #6ab7dc; }
  #stageBar input[type="range"] { width: 84px; accent-color: #54d6ff; }
  #stageRecBtn[data-recording="true"] {
    background: #7d1f1f; border-color: #ff6e5a; color: #fff; font-weight: 600;
  }
  #stageFsBtn {
    background: #173046; border-color: #54d6ff; color: #e8f7ff; font-weight: 600;
  }
</style>
</head>
<body>
  <div id="stageWrap">
    <canvas id="stageCanvas" width="1280" height="720" title="Double-click or press F for Fullscreen"></canvas>
    <div id="stageBar" data-hidden="false">
      <label>World <select id="stageMode"></select></label>
      <label>Warp <input id="stageTrails" type="range" min="0.1" max="0.96" step="0.02"></label>
      <label style="cursor:pointer"><input id="stageOverlay" type="checkbox"> Overlay</label>
      <button id="stageRecBtn" type="button" data-recording="false">Record Video</button>
      <button id="stagePngBtn" type="button">Save PNG</button>
      <button id="stageFsBtn" type="button" aria-pressed="false" title="Toggle native Fullscreen (F)">Fullscreen</button>
    </div>
  </div>
</body>
</html>`);
      doc.close();

      popCanvas = doc.getElementById('stageCanvas');
      popCtx = popCanvas ? popCanvas.getContext('2d') : null;
      const barEl = doc.getElementById('stageBar');
      const modeSelect = doc.getElementById('stageMode');
      const trailSlider = doc.getElementById('stageTrails');
      const overlayCheck = doc.getElementById('stageOverlay');
      const recBtn = doc.getElementById('stageRecBtn');
      const pngBtn = doc.getElementById('stagePngBtn');
      const fsBtn = doc.getElementById('stageFsBtn');

      if (modeSelect) {
        for (const m of WORLDS) {
          const opt = doc.createElement('option');
          opt.value = m.id;
          opt.textContent = m.name;
          modeSelect.appendChild(opt);
        }
        modeSelect.value = selectedMode;
        modeSelect.addEventListener('change', () => {
          setModeInternal(modeSelect.value);
          onControlSync({ mode: selectedMode });
        });
      }
      if (trailSlider) {
        trailSlider.value = String(trailLevel);
        trailSlider.addEventListener('input', () => {
          trailLevel = clamp(Number(trailSlider.value) || 0.72, 0.1, 0.96);
          onControlSync({ trailLevel });
        });
      }
      if (overlayCheck) {
        overlayCheck.checked = showOverlay;
        overlayCheck.addEventListener('change', () => {
          showOverlay = Boolean(overlayCheck.checked);
          onControlSync({ showOverlay });
        });
      }
      if (recBtn) {
        recBtn.addEventListener('click', () => {
          onRequestRecordToggle();
        });
      }
      if (pngBtn) {
        pngBtn.addEventListener('click', () => {
          savePngSnapshot();
        });
      }

      function togglePopFullscreen() {
        if (!doc) return;
        try {
          if (doc.fullscreenElement) {
            doc.exitFullscreen?.();
          } else {
            (doc.documentElement.requestFullscreen || popCanvas?.requestFullscreen)?.call(doc.documentElement);
          }
        } catch {}
      }
      fsBtn?.addEventListener('click', togglePopFullscreen);
      popCanvas?.addEventListener('dblclick', togglePopFullscreen);
      doc.addEventListener('fullscreenchange', syncPopoutUi);
      w.addEventListener('keydown', (ev) => {
        if ((ev.key === 'f' || ev.key === 'F') && !ev.metaKey && !ev.ctrlKey && !ev.altKey) {
          if (ev.target && ev.target.tagName === 'SELECT') return;
          ev.preventDefault();
          togglePopFullscreen();
        }
      });

      popLastPointerMs = performance.now();
      const wakeBar = () => {
        popLastPointerMs = performance.now();
        if (barEl) barEl.dataset.hidden = 'false';
      };
      w.addEventListener('pointermove', wakeBar);
      w.addEventListener('pointerdown', wakeBar);
      barEl?.addEventListener('pointerenter', () => { popBarHovered = true; wakeBar(); });
      barEl?.addEventListener('pointerleave', () => { popBarHovered = false; popLastPointerMs = performance.now(); });

      popControls = { barEl, modeSelect, trailSlider, overlayCheck, recBtn, pngBtn, fsBtn };
      syncPopoutUi();

      w.addEventListener('beforeunload', () => {
        cleanupPopoutState();
      });

      // Independent rAF loop inside the new tab so Fullscreen on a single monitor stays 60fps!
      const popLoop = (ts) => {
        if (!popWin || popWin.closed) {
          cleanupPopoutState();
          return;
        }
        renderFrame(ts);
        const isRec = Boolean(videoRecorder && videoRecorder.state === 'recording');
        if (barEl && !popBarHovered && !isRec && performance.now() - popLastPointerMs > 3000) {
          barEl.dataset.hidden = 'true';
        }
        popRafId = popWin.requestAnimationFrame(popLoop);
      };
      popRafId = popWin.requestAnimationFrame(popLoop);

      onPopoutStateChange({ open: true });
      return { ok: true, focused: false };
    }

    function setModeInternal(id) {
      if (!WORLDS.some(w => w.id === id)) return;
      const prevId = currentActiveWorldId();
      selectedMode = id;
      const nextId = currentActiveWorldId();
      if (prevId !== nextId && lastTimestamp > 0) {
        triggerWorldTransition(nextId, 'WORLD CHANGE');
      } else {
        morphProgress = 1;
        journeyTimer = 0;
        if (nextId === 'milkdrop') {
          feedbackCtx.fillStyle = '#05070d';
          feedbackCtx.fillRect(0, 0, width, height);
        }
      }
      syncPopoutUi();
    }

    window.addEventListener('beforeunload', () => {
      if (popWin && !popWin.closed) {
        try { popWin.close(); } catch {}
      }
    });

    // -----------------------------------------------------------------------
    // VIDEO + LIVE AUDIO EXPORT (MediaRecorder) & PNG SNAPSHOT
    // -----------------------------------------------------------------------
    let videoRecorder = null;
    let videoChunks = [];
    let activeStream = null;
    let videoMimeType = '';

    function pickVideoMimeType() {
      if (typeof MediaRecorder === 'undefined') return '';
      const candidates = [
        'video/webm;codecs=vp9,opus',
        'video/webm;codecs=vp8,opus',
        'video/webm',
        'video/mp4'
      ];
      for (const mime of candidates) {
        if (MediaRecorder.isTypeSupported(mime)) return mime;
      }
      return '';
    }

    function startVideoRecording() {
      if (videoRecorder && videoRecorder.state === 'recording') return { ok: false, reason: 'Already recording video.' };
      if (typeof canvas.captureStream !== 'function' || typeof MediaRecorder === 'undefined') {
        return { ok: false, reason: 'This browser does not support MediaRecorder canvas video export.' };
      }
      const canvasStream = canvas.captureStream(60);
      const audioStream = getAudioStream ? getAudioStream() : null;
      const tracks = [...canvasStream.getVideoTracks()];
      if (audioStream) tracks.push(...audioStream.getAudioTracks());
      activeStream = new MediaStream(tracks);
      videoMimeType = pickVideoMimeType();
      videoChunks = [];

      try {
        videoRecorder = new MediaRecorder(activeStream, videoMimeType
          ? { mimeType: videoMimeType, videoBitsPerSecond: 6000000 }
          : { videoBitsPerSecond: 6000000 });
      } catch (err) {
        return { ok: false, reason: `Video recorder error: ${err.message}` };
      }

      videoRecorder.ondataavailable = (ev) => {
        if (ev.data && ev.data.size > 0) videoChunks.push(ev.data);
      };
      videoRecorder.onstop = () => {
        const ext = videoMimeType.includes('mp4') ? 'mp4' : 'webm';
        const blob = new Blob(videoChunks, { type: videoMimeType || 'video/webm' });
        const stamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19);
        const filename = `moog-visualizer-${selectedMode}-${stamp}.${ext}`;
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = filename;
        document.body.appendChild(a);
        a.click();
        a.remove();
        URL.revokeObjectURL(url);
        videoChunks = [];
        onVideoStateChange({ recording: false, filename, bytes: blob.size });
        syncPopoutUi();
      };
      videoRecorder.start(500);
      onVideoStateChange({ recording: true });
      syncPopoutUi();
      return { ok: true };
    }

    function stopVideoRecording() {
      if (videoRecorder && videoRecorder.state === 'recording') {
        videoRecorder.stop();
      }
    }

    function savePngSnapshot() {
      const stamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19);
      const url = canvas.toDataURL('image/png');
      const a = document.createElement('a');
      a.href = url;
      a.download = `moog-frame-${currentActiveWorldId()}-${stamp}.png`;
      document.body.appendChild(a);
      a.click();
      a.remove();
    }

    initAllWorlds();

    return {
      modes: WORLDS,
      resize,
      renderFrame,
      notifyGesture,
      setMode: setModeInternal,
      getMode() { return selectedMode; },
      setShowOverlay(v) { showOverlay = Boolean(v); syncPopoutUi(); },
      setTrailLevel(v) { trailLevel = clamp(Number(v) || 0.72, 0.1, 0.96); syncPopoutUi(); },
      openPopoutStage,
      closePopoutStage,
      isPopoutOpen() { return Boolean(popWin && !popWin.closed); },
      startVideoRecording,
      stopVideoRecording,
      isRecordingVideo() { return Boolean(videoRecorder && videoRecorder.state === 'recording'); },
      savePngSnapshot
    };
  }

  window.MOOG_VISUALIZER = {
    MODES: WORLDS,
    create: createVisualizer
  };
})();
