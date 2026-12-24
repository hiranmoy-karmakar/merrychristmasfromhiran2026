/* ==========================================================================
   Noël MMXXVI — Interactive Winter Atelier Engine
   Pure client-side JS: Canvas Snowfall, Web Audio Celesta, Tree & Card Studio
   ========================================================================== */

(() => {
  'use strict';

  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ------------------------------------------------------------------------
     1. Pure Web Audio API Celesta & Chime Synthesizer (Zero external assets)
     ------------------------------------------------------------------------ */
  const NOTE_FREQ = {
    C4: 261.63,
    D4: 293.66,
    E4: 329.63,
    G4: 392.0,
    A4: 440.0,
    B4: 493.88,
    C5: 523.25,
    D5: 587.33,
    E5: 659.25,
    F5: 698.46,
    G5: 783.99,
    A5: 880.0,
    B5: 987.77,
    C6: 1046.5,
  };

  class SoundEngine {
    constructor() {
      this.ctx = null;
      this.ambientEnabled = true;
      this.ambientTimer = null;
      this.song = new Audio('song1.mp3');
      this.song.loop = true;
      this.song.preload = 'auto';
      this.song.muted = true;
    }

    ensureContext() {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return null;
      if (!this.ctx) {
        this.ctx = new AudioCtx();
      }
      if (this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
      return this.ctx;
    }

    playTone(freq, duration = 1.4, volume = 0.08, delay = 0) {
      const ctx = this.ensureContext();
      if (!ctx || !freq) return;

      const start = ctx.currentTime + delay;

      // Fundamental warm sine + crystalline bell overtone
      const oscMain = ctx.createOscillator();
      const oscHarmonic = ctx.createOscillator();
      const gain = ctx.createGain();
      const harmonicGain = ctx.createGain();
      const filter = ctx.createBiquadFilter();

      oscMain.type = 'sine';
      oscMain.frequency.setValueAtTime(freq, start);

      oscHarmonic.type = 'triangle';
      oscHarmonic.frequency.setValueAtTime(freq * 2, start);

      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(3200, start);
      filter.frequency.exponentialRampToValueAtTime(1100, start + duration);

      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.linearRampToValueAtTime(volume, start + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);

      harmonicGain.gain.setValueAtTime(0.0001, start);
      harmonicGain.gain.linearRampToValueAtTime(volume * 0.28, start + 0.01);
      harmonicGain.gain.exponentialRampToValueAtTime(0.0001, start + duration * 0.45);

      oscMain.connect(gain);
      oscHarmonic.connect(harmonicGain);
      harmonicGain.connect(gain);
      gain.connect(filter);
      filter.connect(ctx.destination);

      oscMain.start(start);
      oscHarmonic.start(start);
      oscMain.stop(start + duration + 0.05);
      oscHarmonic.stop(start + duration + 0.05);
    }

    playNote(noteName, duration = 1.4, volume = 0.08, delay = 0) {
      this.playTone(NOTE_FREQ[noteName], duration, volume, delay);
    }

    playChord(notes, spread = 0.06, volume = 0.055) {
      notes.forEach((n, idx) => {
        this.playNote(n, 1.8, volume, idx * spread);
      });
    }

    toggleAmbient() {
      this.ambientEnabled = !this.ambientEnabled;
      if (this.ambientEnabled) {
        this.song.muted = false;
        this.song.play().catch(() => {});
      } else {
        this.song.pause();
      }
      return this.ambientEnabled;
    }
  }

  const sound = new SoundEngine();

  /* ------------------------------------------------------------------------
     2. Snowfall & Champagne Stardust Canvas
     ------------------------------------------------------------------------ */
  function initSnowCanvas() {
    const canvas = document.getElementById('snow-canvas');
    const toggleBtn = document.getElementById('snow-toggle');
    const toggleLabel = document.getElementById('snow-label');
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    const modes = ['velvet', 'blizzard', 'off'];
    let modeIndex = prefersReducedMotion ? 2 : 0;
    let width = 0;
    let height = 0;
    let dpr = 1;
    let pointerOffsetX = 0;
    let particles = [];
    let rafId = null;

    function createParticle(randomY = false) {
      const isGold = Math.random() < 0.24;
      return {
        x: Math.random() * width,
        y: randomY ? Math.random() * height : -12,
        r: isGold ? 0.9 + Math.random() * 1.4 : 1.0 + Math.random() * 2.3,
        vy: 0.35 + Math.random() * 0.95,
        vx: (Math.random() - 0.5) * 0.35,
        alpha: isGold ? 0.25 + Math.random() * 0.45 : 0.16 + Math.random() * 0.45,
        swayPhase: Math.random() * Math.PI * 2,
        swaySpeed: 0.008 + Math.random() * 0.015,
        gold: isGold,
      };
    }

    function syncParticleCount() {
      const mode = modes[modeIndex];
      const target = mode === 'off' ? 0 : mode === 'blizzard' ? 140 : 68;
      if (particles.length > target) {
        particles.length = target;
      }
      while (particles.length < target) {
        particles.push(createParticle(true));
      }
    }

    function resize() {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      syncParticleCount();
    }

    function tick() {
      ctx.clearRect(0, 0, width, height);
      const mode = modes[modeIndex];
      const speedScale = mode === 'blizzard' ? 1.55 : 1;

      for (let i = 0; i < particles.length; i += 1) {
        const p = particles[i];
        p.swayPhase += p.swaySpeed;
        p.x += (p.vx + Math.sin(p.swayPhase) * 0.25 + pointerOffsetX * 0.35) * speedScale;
        p.y += p.vy * speedScale;

        if (p.y > height + 10) {
          p.y = -10;
          p.x = Math.random() * width;
        }
        if (p.x > width + 12) p.x = -12;
        if (p.x < -12) p.x = width + 12;

        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fillStyle = p.gold
          ? `rgba(246, 224, 172, ${p.alpha})`
          : `rgba(240, 246, 244, ${p.alpha})`;
        ctx.fill();
      }

      if (mode !== 'off') {
        rafId = window.requestAnimationFrame(tick);
      } else {
        rafId = null;
      }
    }

    function updateButtonUI() {
      const mode = modes[modeIndex];
      const labels = {
        velvet: 'Snow: Velvet',
        blizzard: 'Snow: Flurry',
        off: 'Snow: Clear',
      };
      if (toggleLabel) toggleLabel.textContent = labels[mode];
      if (toggleBtn) {
        const active = mode !== 'off';
        toggleBtn.classList.toggle('is-active', active);
        toggleBtn.setAttribute('aria-pressed', String(active));
      }
    }

    function startOrStop() {
      syncParticleCount();
      updateButtonUI();
      if (modes[modeIndex] !== 'off') {
        if (!rafId) rafId = window.requestAnimationFrame(tick);
      } else {
        if (rafId) {
          window.cancelAnimationFrame(rafId);
          rafId = null;
        }
        ctx.clearRect(0, 0, width, height);
      }
    }

    window.addEventListener('resize', resize);
    window.addEventListener('pointermove', (e) => {
      if (width > 0) {
        pointerOffsetX = (e.clientX / width - 0.5) * 0.9;
      }
    });

    if (toggleBtn) {
      toggleBtn.addEventListener('click', () => {
        modeIndex = (modeIndex + 1) % modes.length;
        startOrStop();
      });
    }

    resize();
    startOrStop();
  }

  /* ------------------------------------------------------------------------
     3. Header Sound Toggle
     ------------------------------------------------------------------------ */
  function initHeaderSound() {
    const soundBtn = document.getElementById('sound-toggle');
    const soundLabel = document.getElementById('sound-label');
    if (!soundBtn) return;

    soundBtn.classList.add('is-active');
    soundBtn.setAttribute('aria-pressed', 'true');
    if (soundLabel) soundLabel.textContent = 'Music: On';

    sound.song.play().catch(() => {});

    const unlockMusic = () => {
      if (sound.ambientEnabled) {
        sound.song.muted = false;
        sound.song.play().catch(() => {});
      }
    };
    document.addEventListener('pointerdown', unlockMusic, { once: true });
    document.addEventListener('keydown', unlockMusic, { once: true });

    soundBtn.addEventListener('click', () => {
      const isOn = sound.toggleAmbient();
      soundBtn.classList.toggle('is-active', isOn);
      soundBtn.setAttribute('aria-pressed', String(isOn));
      if (soundLabel) {
        soundLabel.textContent = isOn ? 'Music: On' : 'Music: Off';
      }
    });
  }

  /* ------------------------------------------------------------------------
     4. Holiday Solstice & New Year Live Timepiece
     ------------------------------------------------------------------------ */
  function initTimepiece() {
    const statusEl = document.getElementById('holiday-status-label');
    const captionEl = document.getElementById('holiday-caption');
    const dEl = document.getElementById('cd-days');
    const hEl = document.getElementById('cd-hours');
    const mEl = document.getElementById('cd-mins');
    const sEl = document.getElementById('cd-secs');
    if (!dEl || !hEl || !mEl || !sEl) return;

    function pad(num) {
      return String(Math.max(0, num)).padStart(2, '0');
    }

    function update() {
      const now = new Date();
      const year = now.getFullYear();
      const month = now.getMonth(); // 0-indexed (11 = Dec)
      const date = now.getDate();

      let target;
      let statusText;
      let captionText;

      const christmasThisYear = new Date(year, 11, 25, 0, 0, 0);
      const newYearNext = new Date(year + 1, 0, 1, 0, 0, 0);

      if (month === 11 && date === 25) {
        target = newYearNext;
        statusText = `Christmas Day ${year} · In Celebration`;
        captionText = `Until New Year’s Day ${year + 1} · Local Time`;
      } else if (month === 11 && date > 25) {
        target = newYearNext;
        statusText = `The Twelve Days of Christmas · ${year}`;
        captionText = `Until New Year’s Day ${year + 1} · Local Time`;
      } else if (now < christmasThisYear) {
        target = christmasThisYear;
        statusText = `Advent · Anticipating Noël ${year}`;
        captionText = `Until Christmas Day ${year} · Local Time`;
      } else {
        target = new Date(year + 1, 11, 25, 0, 0, 0);
        statusText = `Winter Keepsake · Looking Ahead`;
        captionText = `Until Christmas Day ${year + 1} · Local Time`;
      }

      const diffMs = Math.max(0, target.getTime() - now.getTime());
      const totalSecs = Math.floor(diffMs / 1000);
      const days = Math.floor(totalSecs / 86400);
      const hours = Math.floor((totalSecs % 86400) / 3600);
      const mins = Math.floor((totalSecs % 3600) / 60);
      const secs = totalSecs % 60;

      if (statusEl) statusEl.textContent = statusText;
      if (captionEl) captionEl.textContent = captionText;
      dEl.textContent = pad(days);
      hEl.textContent = pad(hours);
      mEl.textContent = pad(mins);
      sEl.textContent = pad(secs);
    }

    update();
    window.setInterval(update, 1000);
  }

  /* ------------------------------------------------------------------------
     5. Interactive Architectural Evergreen Sculpture
     ------------------------------------------------------------------------ */
  function initEvergreen() {
    const ornaments = [
      {
        title: 'Serenity',
        quote: '“May the quiet hush of winter snow bring stillness to your thoughts and clarity to every step ahead.”',
        note: 'G5',
      },
      {
        title: 'Warmth',
        quote: '“May every room you enter this winter feel kindled by welcome, laughter, and unhurried conversation.”',
        note: 'E5',
      },
      {
        title: 'Wonder',
        quote: '“May small moments — starlight on frosted glass, candle flame on brass — keep your sense of wonder bright.”',
        note: 'A5',
      },
      {
        title: 'Grace',
        quote: '“May you carry gentleness toward yourself and effortless kindness into every gathering of the season.”',
        note: 'C5',
      },
      {
        title: 'Luminous',
        quote: '“Even on the longest winter nights, a single steady light changes the whole horizon.”',
        note: 'D5',
      },
      {
        title: 'Gratitude',
        quote: '“For the chapters weathered and the friendships kept close — here is to everything 2026 taught us.”',
        note: 'G5',
      },
      {
        title: 'Hope',
        quote: '“May the quiet promise of December blossom into bold, generous joy throughout 2027.”',
        note: 'C6',
      },
      {
        title: '2027 Promise',
        quote: '“To bright mornings, meaningful work, and mornings spent with the people who matter most.”',
        note: 'E5',
      },
    ];

    const stage = document.getElementById('tree-stage');
    const nodes = Array.from(document.querySelectorAll('.ornament-node'));
    const titleEl = document.getElementById('ornament-title');
    const quoteEl = document.getElementById('ornament-quote');
    const litCounterEl = document.getElementById('lit-counter');
    const lightAllBtn = document.getElementById('light-all-btn');
    const starBtn = document.getElementById('tree-star-btn');
    const paletteBtns = Array.from(document.querySelectorAll('.palette-btn'));
    const wishForm = document.getElementById('wish-form');
    const wishInput = document.getElementById('wish-input');
    const wishHelper = document.getElementById('wish-helper');
    const customLayer = document.getElementById('custom-ornament-layer');

    function refreshLitCounter() {
      const litCount = nodes.filter((n) => n.classList.contains('is-lit')).length;
      if (litCounterEl) {
        litCounterEl.textContent = `${litCount} of ${nodes.length} ornaments illuminated`;
      }
      if (lightAllBtn) {
        lightAllBtn.textContent = litCount === nodes.length ? 'Dim Some Lights' : 'Illuminate All';
      }
    }

    function selectOrnament(id, toggleLit = true) {
      const data = ornaments[id];
      if (!data) return;

      nodes.forEach((n) => n.classList.remove('is-selected'));
      const node = nodes[id];
      if (node) {
        node.classList.add('is-selected');
        if (toggleLit) {
          node.classList.toggle('is-lit');
        }
      }

      if (titleEl) titleEl.textContent = data.title;
      if (quoteEl) quoteEl.textContent = data.quote;
      sound.playNote(data.note, 1.5, 0.065);
      refreshLitCounter();
    }

    nodes.forEach((node) => {
      const id = Number(node.dataset.id);
      node.addEventListener('click', () => selectOrnament(id, true));
      node.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          selectOrnament(id, true);
        }
      });
    });

    if (lightAllBtn) {
      lightAllBtn.addEventListener('click', () => {
        const allLit = nodes.every((n) => n.classList.contains('is-lit'));
        if (allLit) {
          nodes.forEach((n, idx) => {
            n.classList.toggle('is-lit', idx % 2 === 0);
          });
          sound.playNote('E5', 1.1, 0.05);
          refreshLitCounter();
        } else {
          nodes.forEach((n, idx) => {
            window.setTimeout(() => {
              n.classList.add('is-lit');
              refreshLitCounter();
            }, idx * 65);
          });
          sound.playChord(['C5', 'E5', 'G5', 'C6'], 0.075, 0.055);
        }
      });
    }

    function triggerStarCascade() {
      if (!starBtn) return;
      starBtn.classList.remove('is-pulsing');
      void starBtn.offsetWidth; // restart CSS animation
      starBtn.classList.add('is-pulsing');
      sound.playChord(['G5', 'C6', 'E5', 'G5'], 0.08, 0.06);
      nodes.forEach((n, idx) => {
        window.setTimeout(() => n.classList.add('is-lit'), idx * 55);
      });
      window.setTimeout(refreshLitCounter, nodes.length * 60);
    }

    if (starBtn) {
      starBtn.addEventListener('click', triggerStarCascade);
      starBtn.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          triggerStarCascade();
        }
      });
    }

    paletteBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        const palette = btn.dataset.palette || 'champagne';
        if (stage) stage.dataset.palette = palette;
        paletteBtns.forEach((b) => b.classList.toggle('is-selected', b === btn));
        sound.playNote('A5', 1.0, 0.045);
      });
    });

    // Personal Wish Stars (Saved in localStorage)
    const STORAGE_KEY = 'noel2026_wishes';
    const STAR_SLOTS = [
      { x: 186, y: 170 },
      { x: 234, y: 176 },
      { x: 156, y: 262 },
      { x: 262, y: 268 },
      { x: 174, y: 364 },
      { x: 248, y: 368 },
    ];

    function loadWishes() {
      try {
        const raw = localStorage.getItem(STORAGE_KEY);
        const parsed = raw ? JSON.parse(raw) : [];
        return Array.isArray(parsed) ? parsed.slice(0, STAR_SLOTS.length) : [];
      } catch {
        return [];
      }
    }

    function saveWishes(list) {
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(list));
      } catch {
        // Storage unavailable; keep working in memory
      }
    }

    function renderWishStars(wishes) {
      if (!customLayer) return;
      customLayer.textContent = '';
      wishes.forEach((wishText, idx) => {
        const pos = STAR_SLOTS[idx % STAR_SLOTS.length];
        const svgNS = 'http://www.w3.org/2000/svg';
        const g = document.createElementNS(svgNS, 'g');
        g.setAttribute('class', 'custom-star-node');
        g.setAttribute('tabindex', '0');
        g.setAttribute('role', 'button');
        g.setAttribute('aria-label', `Personal wish star: ${wishText}`);

        const glow = document.createElementNS(svgNS, 'circle');
        glow.setAttribute('cx', String(pos.x));
        glow.setAttribute('cy', String(pos.y));
        glow.setAttribute('r', '10');
        glow.setAttribute('fill', 'rgba(248, 232, 200, 0.25)');

        const star = document.createElementNS(svgNS, 'path');
        const sx = pos.x;
        const sy = pos.y;
        star.setAttribute(
          'd',
          `M${sx} ${sy - 7}L${sx + 1.8} ${sy - 1.8}L${sx + 7} ${sy}L${sx + 1.8} ${sy + 1.8}L${sx} ${sy + 7}L${sx - 1.8} ${sy + 1.8}L${sx - 7} ${sy}L${sx - 1.8} ${sy - 1.8}Z`
        );
        star.setAttribute('fill', '#fff5db');
        star.setAttribute('stroke', '#e6c88a');
        star.setAttribute('stroke-width', '0.8');

        const inspectWish = () => {
          if (titleEl) titleEl.textContent = 'Personal Star Wish';
          if (quoteEl) quoteEl.textContent = `“${wishText}”`;
          sound.playNote('C6', 1.4, 0.06);
        };

        g.addEventListener('click', inspectWish);
        g.addEventListener('keydown', (e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            inspectWish();
          }
        });

        g.appendChild(glow);
        g.appendChild(star);
        customLayer.appendChild(g);
      });

      if (wishHelper) {
        wishHelper.textContent =
          wishes.length > 0
            ? `${wishes.length} of ${STAR_SLOTS.length} keepsake stars hung on your tree.`
            : 'Your wish becomes a glowing keepsake star saved on this browser.';
      }
    }

    let currentWishes = loadWishes();
    renderWishStars(currentWishes);

    if (wishForm && wishInput) {
      wishForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const text = wishInput.value.trim();
        if (!text) return;

        if (currentWishes.length >= STAR_SLOTS.length) {
          currentWishes.shift();
        }
        currentWishes.push(text);
        saveWishes(currentWishes);
        renderWishStars(currentWishes);

        if (titleEl) titleEl.textContent = 'Personal Star Wish';
        if (quoteEl) quoteEl.textContent = `“${text}”`;
        sound.playChord(['E5', 'G5', 'C6'], 0.07, 0.055);
        wishInput.value = '';
      });
    }

    refreshLitCounter();
  }

  /* ------------------------------------------------------------------------
     6. Winter Salon Bento Rituals (Candles, Chimes, Blessings)
     ------------------------------------------------------------------------ */
  function initMoments() {
    // Beeswax Candles
    const candles = Array.from(document.querySelectorAll('.candle-unit'));
    candles.forEach((candle) => {
      candle.addEventListener('click', () => {
        const lit = candle.classList.toggle('is-lit');
        candle.setAttribute('aria-pressed', String(lit));
        sound.playNote(lit ? 'G5' : 'C5', 1.1, lit ? 0.055 : 0.03);
      });
    });

    // Celesta Crystal Chimes
    const chimeBars = Array.from(document.querySelectorAll('.chime-bar'));
    const playCarolBtn = document.getElementById('play-carol-btn');
    let carolRunning = false;

    function strikeBar(noteName) {
      sound.playNote(noteName, 1.6, 0.075);
      const bar = chimeBars.find((b) => b.dataset.note === noteName);
      if (bar) {
        bar.classList.add('is-ringing');
        window.setTimeout(() => bar.classList.remove('is-ringing'), 280);
      }
    }

    chimeBars.forEach((bar) => {
      bar.addEventListener('click', () => {
        strikeBar(bar.dataset.note);
      });
    });

    if (playCarolBtn) {
      // Classic bright winter motif
      const phrase = [
        ['E5', 0],
        ['E5', 260],
        ['E5', 520],
        ['E5', 960],
        ['E5', 1220],
        ['E5', 1480],
        ['E5', 1920],
        ['G5', 2180],
        ['C5', 2460],
        ['D5', 2740],
        ['E5', 3040],
      ];

      playCarolBtn.addEventListener('click', () => {
        if (carolRunning) return;
        carolRunning = true;
        playCarolBtn.textContent = 'Playing Phrase…';

        phrase.forEach(([note, delay]) => {
          window.setTimeout(() => strikeBar(note), delay);
        });

        window.setTimeout(() => {
          carolRunning = false;
          playCarolBtn.textContent = 'Play Winter Phrase';
        }, 3600);
      });
    }

    // Solstice Blessings
    const blessings = [
      '“Here is to fireside laughter that outlasts the frost, friendships held close across every mile, and a gentler, brighter 2027.”',
      '“May your home glow with unhurried evenings, warm bread on the table, and memories that stay golden long after December.”',
      '“Peace be in your winter nights, courage in your morning plans, and delight in every unexpected grace this holiday brings.”',
      '“May old worries melt like first frost at sunrise, leaving room for bold dreams and steady joy in the year ahead.”',
      '“To quiet snowfalls, generous toasts, handwritten letters, and the enduring magic of gathering together.”',
      '“May the light of Christmas 2026 walk beside you through every season of 2027 — radiant, calm, and true.”',
    ];
    const numerals = ['I', 'II', 'III', 'IV', 'V', 'VI'];
    const quoteEl = document.getElementById('blessing-quote');
    const editionEl = document.getElementById('blessing-edition');
    const nextBtn = document.getElementById('next-blessing-btn');
    let blessingIdx = 0;

    if (nextBtn && quoteEl && editionEl) {
      nextBtn.addEventListener('click', () => {
        blessingIdx = (blessingIdx + 1) % blessings.length;
        quoteEl.textContent = blessings[blessingIdx];
        editionEl.textContent = `Edition ${numerals[blessingIdx]} of VI`;
        sound.playNote('D5', 1.2, 0.05);
      });
    }
  }

  /* ------------------------------------------------------------------------
     7. Bespoke Wax-Sealed Keepsake Card Studio & PNG Export
     ------------------------------------------------------------------------ */
  function createSealSvg(sealType, size = 24) {
    const svgNS = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(svgNS, 'svg');
    svg.setAttribute('viewBox', '0 0 24 24');
    svg.setAttribute('width', String(size));
    svg.setAttribute('height', String(size));
    svg.setAttribute('fill', 'none');
    svg.setAttribute('aria-hidden', 'true');

    if (sealType === 'flake') {
      const path = document.createElementNS(svgNS, 'path');
      path.setAttribute('d', 'M12 2V22M4.93 4.93L19.07 19.07M2 12H22M19.07 4.93L4.93 19.07');
      path.setAttribute('stroke', 'currentColor');
      path.setAttribute('stroke-width', '1.4');
      path.setAttribute('stroke-linecap', 'round');
      svg.appendChild(path);
    } else if (sealType === 'crest') {
      const ring = document.createElementNS(svgNS, 'circle');
      ring.setAttribute('cx', '12');
      ring.setAttribute('cy', '12');
      ring.setAttribute('r', '9');
      ring.setAttribute('stroke', 'currentColor');
      ring.setAttribute('stroke-width', '1.2');

      const txt = document.createElementNS(svgNS, 'text');
      txt.setAttribute('x', '12');
      txt.setAttribute('y', '15');
      txt.setAttribute('text-anchor', 'middle');
      txt.setAttribute('fill', 'currentColor');
      txt.setAttribute('font-family', 'Cinzel, Georgia, serif');
      txt.setAttribute('font-size', '8.5');
      txt.setAttribute('font-weight', '600');
      txt.textContent = '26';

      svg.appendChild(ring);
      svg.appendChild(txt);
    } else {
      const star = document.createElementNS(svgNS, 'path');
      star.setAttribute('d', 'M12 2L14.2 9.8L22 12L14.2 14.2L12 22L9.8 14.2L2 12L9.8 9.8L12 2Z');
      star.setAttribute('stroke', 'currentColor');
      star.setAttribute('stroke-width', '1.3');
      star.setAttribute('fill', 'rgba(248, 232, 200, 0.2)');
      svg.appendChild(star);
    }

    return svg;
  }

  function initKeepsakeStudio() {
    const toInput = document.getElementById('card-to');
    const fromInput = document.getElementById('card-from');
    const msgInput = document.getElementById('card-message');
    const presetMsgBtn = document.getElementById('cycle-preset-msg');

    const previewTo = document.getElementById('preview-to');
    const flapTo = document.getElementById('flap-to');
    const previewFrom = document.getElementById('preview-from');
    const previewMsg = document.getElementById('preview-message');
    const cardEl = document.getElementById('keepsake-card');
    const waxSealBtn = document.getElementById('wax-seal-btn');
    const toggleSealBtn = document.getElementById('toggle-seal-btn');
    const toggleSealLabel = document.getElementById('toggle-seal-label');
    const waxEmblem = document.getElementById('wax-seal-emblem');
    const miniSeal = document.getElementById('preview-mini-seal');

    const paperBtns = Array.from(document.querySelectorAll('[data-paper]'));
    const sealBtns = Array.from(document.querySelectorAll('[data-seal]'));
    const copyLinkBtn = document.getElementById('copy-link-btn');
    const downloadPngBtn = document.getElementById('download-png-btn');
    const feedbackEl = document.getElementById('studio-feedback');

    const sharedBanner = document.getElementById('shared-banner');
    const sharedBannerText = document.getElementById('shared-banner-text');

    if (!cardEl) return;

    const state = {
      to: '',
      from: 'HIRAN',
      msg: 'May your Christmas be wrapped in quiet wonder, golden light, and the company of everyone you hold dear.',
      paper: 'obsidian',
      seal: 'star',
      sealed: false,
    };

    const presetMessages = [
      'May your Christmas be wrapped in quiet wonder, golden light, and the company of everyone you hold dear.',
      'Wishing you an unforgettable Christmas 2026 filled with peace at the hearth, laughter at the table, and a luminous 2027.',
      'Across every mile this winter, I send you warmth, gratitude, and bright hopes for the brand-new year ahead.',
      'May this season bring gentle rest, timeless memories, and every good thing waiting for you in 2027.',
    ];
    let presetIndex = 0;

    function renderSealEmblems() {
      if (waxEmblem) {
        waxEmblem.textContent = '';
        waxEmblem.appendChild(createSealSvg(state.seal, 32));
      }
      if (miniSeal) {
        miniSeal.textContent = '';
        miniSeal.appendChild(createSealSvg(state.seal, 18));
      }
    }

    function syncPreview() {
      const safeTo = state.to.trim();
      const safeFrom = state.from.trim() || 'HIRAN';
      const safeMsg = state.msg.trim() || presetMessages[0];

      if (previewTo) previewTo.textContent = safeTo;
      if (flapTo) flapTo.textContent = safeTo;
      if (previewFrom) previewFrom.textContent = safeFrom;
      if (previewMsg) previewMsg.textContent = safeMsg;

      cardEl.classList.remove('paper-obsidian', 'paper-ivory', 'paper-sapphire');
      cardEl.classList.add(`paper-${state.paper}`);
      cardEl.classList.toggle('is-sealed', state.sealed);
      cardEl.classList.toggle('is-unsealed', !state.sealed);

      if (toggleSealLabel) {
        toggleSealLabel.textContent = state.sealed ? 'Unseal Card' : 'Seal Envelope';
      }

      paperBtns.forEach((b) => b.classList.toggle('is-selected', b.dataset.paper === state.paper));
      sealBtns.forEach((b) => b.classList.toggle('is-selected', b.dataset.seal === state.seal));
      renderSealEmblems();
    }

    function setFeedback(text) {
      if (!feedbackEl) return;
      feedbackEl.textContent = text;
    }

    function unsealCard() {
      state.sealed = false;
      syncPreview();
      sound.playChord(['C5', 'E5', 'G5', 'C6'], 0.065, 0.06);
      setFeedback('Wax seal opened — Merry Christmas 2026.');
    }

    function sealCard() {
      state.sealed = true;
      syncPreview();
      sound.playNote('E5', 0.9, 0.04);
      setFeedback('Envelope sealed with crimson wax.');
    }

    // Hydrate from URL query params if present
    const params = new URLSearchParams(window.location.search);
    const hasSharedParams = params.has('to') || params.has('from') || params.has('msg');
    if (hasSharedParams) {
      const pTo = params.get('to');
      const pFrom = params.get('from');
      const pMsg = params.get('msg');
      const pPaper = params.get('paper');
      const pSeal = params.get('seal');

      if (pTo) state.to = pTo.slice(0, 40);
      if (pFrom) state.from = pFrom.slice(0, 40);
      if (pMsg) state.msg = pMsg.slice(0, 240);
      if (['obsidian', 'ivory', 'sapphire'].includes(pPaper)) state.paper = pPaper;
      if (['star', 'flake', 'crest'].includes(pSeal)) state.seal = pSeal;
      state.sealed = true;

      if (toInput) toInput.value = state.to;
      if (fromInput) fromInput.value = state.from;
      if (msgInput) msgInput.value = state.msg;

      if (sharedBanner && sharedBannerText) {
        sharedBanner.hidden = false;
        sharedBannerText.textContent = `A bespoke Christmas 2026 card from ${state.from} awaits ${state.to}.`;
      }
    }

    // Bind Inputs
    if (toInput) {
      toInput.addEventListener('input', () => {
        state.to = toInput.value;
        syncPreview();
      });
    }
    if (fromInput) {
      fromInput.addEventListener('input', () => {
        state.from = fromInput.value;
        syncPreview();
      });
    }
    if (msgInput) {
      msgInput.addEventListener('input', () => {
        state.msg = msgInput.value;
        syncPreview();
      });
    }

    if (presetMsgBtn && msgInput) {
      presetMsgBtn.addEventListener('click', () => {
        presetIndex = (presetIndex + 1) % presetMessages.length;
        state.msg = presetMessages[presetIndex];
        msgInput.value = state.msg;
        syncPreview();
        sound.playNote('G5', 0.9, 0.04);
      });
    }

    paperBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        state.paper = btn.dataset.paper || 'obsidian';
        syncPreview();
      });
    });

    sealBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        state.seal = btn.dataset.seal || 'star';
        syncPreview();
        sound.playNote('A5', 0.8, 0.04);
      });
    });

    if (waxSealBtn) {
      waxSealBtn.addEventListener('click', unsealCard);
    }

    if (toggleSealBtn) {
      toggleSealBtn.addEventListener('click', () => {
        if (state.sealed) {
          unsealCard();
        } else {
          sealCard();
        }
      });
    }

    // Subtle 3D Tilt on Card Hover
    if (!prefersReducedMotion) {
      cardEl.addEventListener('pointermove', (e) => {
        const rect = cardEl.getBoundingClientRect();
        const px = (e.clientX - rect.left) / rect.width - 0.5;
        const py = (e.clientY - rect.top) / rect.height - 0.5;
        cardEl.style.transform = `rotateX(${(-py * 6).toFixed(2)}deg) rotateY(${(px * 7).toFixed(2)}deg)`;
      });
      cardEl.addEventListener('pointerleave', () => {
        cardEl.style.transform = 'rotateX(0deg) rotateY(0deg)';
      });
    }

    // Shareable Link Builder
    if (copyLinkBtn) {
      copyLinkBtn.addEventListener('click', async () => {
        const url = new URL(window.location.href);
        url.search = '';
        url.hash = 'keepsake-studio';
        url.searchParams.set('to', state.to.trim());
        url.searchParams.set('from', state.from.trim() || 'HIRAN');
        url.searchParams.set('msg', state.msg.trim() || presetMessages[0]);
        url.searchParams.set('paper', state.paper);
        url.searchParams.set('seal', state.seal);

        try {
          await navigator.clipboard.writeText(url.toString());
          setFeedback('Shareable sealed card link copied to clipboard.');
          sound.playNote('C6', 1.1, 0.05);
        } catch {
          window.history.replaceState(null, '', url.toString());
          setFeedback('Address bar updated with your shareable keepsake link.');
        }
      });
    }

    // Pure Client-Side High-DPI PNG Exporter
    if (downloadPngBtn) {
      downloadPngBtn.addEventListener('click', () => {
        const w = 1600;
        const h = 1000;
        const exportCanvas = document.createElement('canvas');
        exportCanvas.width = w;
        exportCanvas.height = h;
        const ctx = exportCanvas.getContext('2d');

        const themes = {
          obsidian: {
            bg1: '#152e24',
            bg2: '#07110d',
            ink: '#f4efe6',
            gold: '#e6c88a',
            border: 'rgba(230, 200, 138, 0.42)',
          },
          ivory: {
            bg1: '#fbf7ef',
            bg2: '#eadfc9',
            ink: '#16261e',
            gold: '#99702c',
            border: 'rgba(153, 112, 44, 0.45)',
          },
          sapphire: {
            bg1: '#152b4a',
            bg2: '#071021',
            ink: '#f0f3f8',
            gold: '#e5cfa0',
            border: 'rgba(229, 207, 160, 0.42)',
          },
        };
        const palette = themes[state.paper] || themes.obsidian;

        // Background Gradient
        const grad = ctx.createRadialGradient(w / 2, h * 0.25, 60, w / 2, h / 2, w * 0.72);
        grad.addColorStop(0, palette.bg1);
        grad.addColorStop(1, palette.bg2);
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, w, h);

        // Double Gold Border
        ctx.strokeStyle = palette.border;
        ctx.lineWidth = 2;
        ctx.strokeRect(48, 48, w - 96, h - 96);
        ctx.lineWidth = 1;
        ctx.strokeRect(64, 64, w - 128, h - 128);

        // Top Metadata
        ctx.fillStyle = palette.gold;
        ctx.font = '500 22px Cinzel, Georgia, serif';
        ctx.textAlign = 'left';
        ctx.fillText('NOËL · MMXXVI', 110, 128);
        ctx.textAlign = 'right';
        ctx.fillText('25 · XII · 2026', w - 110, 128);

        // Recipient
        ctx.textAlign = 'center';
        ctx.fillStyle = palette.ink;
        ctx.font = 'italic 34px "Cormorant Garamond", Georgia, serif';
        ctx.fillText(state.to.trim() ? `For ${state.to.trim()}` : '', w / 2, 250);

        // Headline
        ctx.fillStyle = palette.gold;
        ctx.font = '400 76px "Pinyon Script", Georgia, cursive';
        ctx.fillText('Merry', w / 2, 345);

        ctx.fillStyle = palette.ink;
        ctx.font = '500 84px Cinzel, Georgia, serif';
        ctx.fillText('CHRISTMAS', w / 2, 430);

        // Wrapped Message
        ctx.fillStyle = palette.ink;
        ctx.font = '400 36px "Cormorant Garamond", Georgia, serif';
        const messageText = state.msg.trim() || presetMessages[0];
        const words = messageText.split(/\s+/);
        const lines = [];
        let line = '';
        words.forEach((word) => {
          const test = line ? `${line} ${word}` : word;
          if (ctx.measureText(test).width > 1020) {
            lines.push(line);
            line = word;
          } else {
            line = test;
          }
        });
        if (line) lines.push(line);

        const startY = 535;
        lines.slice(0, 5).forEach((l, idx) => {
          ctx.fillText(l, w / 2, startY + idx * 52);
        });

        // Signature Line
        ctx.strokeStyle = palette.border;
        ctx.beginPath();
        ctx.moveTo(110, h - 165);
        ctx.lineTo(350, h - 165);
        ctx.stroke();

        ctx.textAlign = 'left';
        ctx.fillStyle = palette.ink;
        ctx.font = 'italic 34px "Cormorant Garamond", Georgia, serif';
        ctx.fillText(state.from.trim() || 'HIRAN', 110, h - 115);

        // Crimson Wax Seal Stamp
        const sx = w - 155;
        const sy = h - 140;
        const sealGrad = ctx.createRadialGradient(sx - 12, sy - 14, 6, sx, sy, 46);
        sealGrad.addColorStop(0, '#c83346');
        sealGrad.addColorStop(1, '#7a1421');
        ctx.fillStyle = sealGrad;
        ctx.beginPath();
        ctx.arc(sx, sy, 44, 0, Math.PI * 2);
        ctx.fill();

        ctx.strokeStyle = 'rgba(248, 232, 200, 0.5)';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(sx, sy, 35, 0, Math.PI * 2);
        ctx.stroke();

        ctx.fillStyle = '#f8e8c8';
        ctx.textAlign = 'center';
        ctx.font = '600 26px Cinzel, Georgia, serif';
        const sealGlyph = state.seal === 'crest' ? '26' : state.seal === 'flake' ? '❄' : '✦';
        ctx.fillText(sealGlyph, sx, sy + 9);

        // Trigger Download
        const link = document.createElement('a');
        link.download = 'merry-christmas-2026.png';
        link.href = exportCanvas.toDataURL('image/png');
        link.click();

        sound.playNote('C6', 1.0, 0.05);
        setFeedback('High-resolution portrait PNG downloaded (merry-christmas-2026.png).');
      });
    }

    syncPreview();
  }

  /* ------------------------------------------------------------------------
     Initialize All Modules
     ------------------------------------------------------------------------ */
  document.addEventListener('DOMContentLoaded', () => {
    initSnowCanvas();
    initHeaderSound();
    initTimepiece();
    initEvergreen();
    initMoments();
    initKeepsakeStudio();
  });
})();
