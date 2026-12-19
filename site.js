(function() {
  /* ===== PRICING — EDIT PRICES HERE ONLY ===== */
  /* worldBuild, moodPiece, narrativeFilm, customFrom, depositPercent */
  const PRICING = {
    worldBuild: 400,
    moodPiece: 600,
    narrativeFilm: 1500,
    customFrom: 2500,
    depositPercent: 50
  };
  /* ===== END PRICING ===== */

  const syncStaticPricing = () => {
    const prices = {
      'price-world-build': PRICING.worldBuild,
      'price-mood-piece': PRICING.moodPiece,
      'price-narrative-film': PRICING.narrativeFilm,
      'price-custom-from': PRICING.customFrom,
      'deposit-percent': PRICING.depositPercent
    };
    Object.entries(prices).forEach(([id, value]) => {
      const el = document.getElementById(id);
      if (el) el.textContent = value;
    });
    $$('[data-preset="world-build"]').forEach((el) => el.dataset.price = `$${PRICING.worldBuild}`);
    $$('[data-preset="mood-piece"]').forEach((el) => el.dataset.price = `$${PRICING.moodPiece}`);
    $$('[data-preset="narrative-brand-film"]').forEach((el) => el.dataset.price = `$${PRICING.narrativeFilm}`);
  };
  syncStaticPricing();

  const $ = (s) => document.querySelector(s);
  const $$ = (s) => document.querySelectorAll(s);

  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const isFinePointer = matchMedia('(hover: hover) and (pointer: fine)').matches;

  /* 0. Ensure Brand Logo Mark Exists in Main Site Header */
  const LOGO_SVG = `<svg aria-hidden="true" class="brand-mark" fill="none" height="24" style="width:24px;height:24px;min-width:24px;flex-shrink:0;" viewBox="0 0 100 100" width="24" xmlns="http://www.w3.org/2000/svg"><path clip-rule="evenodd" d="M26 8H74L92 26V74L74 92H26L8 74V26L26 8ZM25 65V56C25 44.9543 33.9543 36 45 36H76V65H25Z" fill="currentColor" fill-rule="evenodd"/></svg>`;
  $$('a.brand').forEach((el) => {
    if (!el.querySelector('.brand-mark')) {
      el.insertAdjacentHTML('afterbegin', LOGO_SVG);
    }
  });

  /* 1. Mobile Menu */
  const burger = $('#burgerBtn');
  const mnav = $('#mobileNav');
  function toggleMobile() {
    if (!mnav || !burger) return;
    const isOpen = mnav.classList.toggle('open');
    burger.setAttribute('aria-expanded', isOpen);
    document.body.style.overflow = isOpen ? 'hidden' : '';
  }
  if (burger && mnav) {
    burger.addEventListener('click', toggleMobile);
    $$('#mobileNav a').forEach((a) => a.addEventListener('click', () => {
      if (mnav.classList.contains('open')) toggleMobile();
    }));
  }

  /* 2. Sticky Header Scroll Transition */
  const nav = $('#mainNav');
  if (nav) {
    let ticking = false;
    const syncNavScroll = () => {
      nav.classList.toggle('scrolled', window.scrollY > 24);
    };
    syncNavScroll();
    window.addEventListener('scroll', () => {
      if (!ticking) {
        requestAnimationFrame(() => {
          syncNavScroll();
          ticking = false;
        });
        ticking = true;
      }
    }, { passive: true });
  }

  /* 2b. Shared Scroll & Pointer Parallax for Interior Pages */
  if (!reducedMotion && matchMedia('(min-width: 769px)').matches) {
    const parallaxItems = [...$$('[data-parallax]:not(.hero-layer)')];
    let globalRaf = null;
    let pointerX = 0.5;
    let pointerY = 0.5;
    let pointerActive = false;

    const clampParallax = (value, min, max) => Math.max(min, Math.min(max, value));

    parallaxItems.forEach((el) => {
      el.dataset.parallaxX = '0';
      el.dataset.parallaxY = '0';
      el.isParallaxVisible = true;

      if ('IntersectionObserver' in window) {
        const observer = new IntersectionObserver(([entry]) => {
          el.isParallaxVisible = entry.isIntersecting;
        }, { rootMargin: '160px 0px', threshold: 0 });
        observer.observe(el);
      }

      if (el.dataset.parallax === 'pointer' && isFinePointer) {
        el.addEventListener('pointerenter', () => {
          pointerActive = el;
        }, { passive: true });
        el.addEventListener('pointermove', (event) => {
          if (pointerActive !== el) return;
          const rect = el.getBoundingClientRect();
          if (!rect.width || !rect.height) return;
          pointerX = (event.clientX - rect.left) / rect.width;
          pointerY = (event.clientY - rect.top) / rect.height;
          kickGlobalParallax();
        }, { passive: true });
        el.addEventListener('pointerleave', () => {
          pointerActive = false;
          pointerX = 0.5;
          pointerY = 0.5;
          kickGlobalParallax();
        }, { passive: true });
      }
    });

    const runGlobalParallax = () => {
      globalRaf = null;
      const vh = Math.max(1, window.innerHeight);
      let needsAnotherFrame = false;

      parallaxItems.forEach((el) => {
        if (!el.isParallaxVisible) return;
        const rect = el.getBoundingClientRect();
        const depth = clampParallax(parseFloat(el.dataset.depth || '0.018'), 0, 0.06);
        let targetX = 0;
        let targetY = 0;

        if (el.dataset.parallax === 'pointer' && pointerActive === el) {
          targetX = (pointerX - 0.5) * depth * 180;
          targetY = (pointerY - 0.5) * depth * 180;
        } else {
          const centerOffset = (rect.top + rect.height * 0.5 - vh * 0.5) / vh;
          targetY = clampParallax(-centerOffset * depth * 560, -18, 18);
        }

        let curX = parseFloat(el.dataset.parallaxX || '0');
        let curY = parseFloat(el.dataset.parallaxY || '0');
        curX += (targetX - curX) * 0.09;
        curY += (targetY - curY) * 0.09;
        el.dataset.parallaxX = curX.toFixed(3);
        el.dataset.parallaxY = curY.toFixed(3);
        el.style.setProperty('--parallax-x', `${curX.toFixed(2)}px`);
        el.style.setProperty('--parallax-y', `${curY.toFixed(2)}px`);

        if (Math.abs(targetX - curX) > 0.12 || Math.abs(targetY - curY) > 0.12) {
          needsAnotherFrame = true;
        }
      });

      if (needsAnotherFrame) globalRaf = requestAnimationFrame(runGlobalParallax);
    };

    function kickGlobalParallax() {
      if (!globalRaf) globalRaf = requestAnimationFrame(runGlobalParallax);
    }

    window.addEventListener('scroll', kickGlobalParallax, { passive: true });
    window.addEventListener('resize', kickGlobalParallax, { passive: true });
    document.addEventListener('visibilitychange', () => {
      if (!document.hidden) kickGlobalParallax();
    });
    kickGlobalParallax();
  }

  /* 3. 2.5D Multi-Plane Parallax Hero (12 Shrine Layers) & Atmospheric Dust Motes (#heroSpores) */
  const hero = $('#hero');
  const heroStage = $('#heroStage');
  const sporesCanvas = $('#heroSpores');
  if (hero) {
    const BASE_HERO_SCALE = 1.035;

    const heroLayers = [...hero.querySelectorAll('.hero-layer')].map((el) => ({
      el,
      depth: parseFloat(el.dataset.depth || '0') || 0,
      isPng: !el.classList.contains('hero-layer-base'), // transparent cutout layers (base is the only opaque layer)
      alpha: null,
      centroid: { u: 0.5, v: 0.5 },
      x: 0,
      y: 0,
      glow: 0,
      writtenGlow: -1
    }));

    const clamp = (val, min, max) => Math.max(min, Math.min(max, val));

    // Normalized parallax targets & smoothed lerp state (factor 0.07)
    let targetPx = 0;
    let targetPy = 0;
    let curPx = 0;
    let curPy = 0;

    let targetTx = 0;
    let targetTy = 0;
    let curTx = 0;
    let curTy = 0;

    let targetScroll = 0;
    let curScroll = 0;

    // Subtle cursor wake & hover-illumination coordinates (0..1 across hero)
    let glowTargetX = 0.5;
    let glowTargetY = 0.68;
    let glowCurX = 0.5;
    let glowCurY = 0.68;
    let prevGlowX = 0.5;
    let prevGlowY = 0.68;
    let velX = 0;
    let velY = 0;
    let pointerInside = false;
    let selectedLayer = null;

    let parallaxRaf = null;
    let heroVisible = true;

    const applyHeroLayerTransforms = () => {
      const stageEl = heroStage || hero;
      const rect = stageEl.getBoundingClientRect();
      const vw = Math.max(1, rect.width);
      const vh = Math.max(1, rect.height);
      const maxSafeX = vw * 0.015;
      const maxSafeY = vh * 0.015;

      const normX = clamp(curPx + curTx * 0.45, -0.5, 0.5);
      const normY = clamp(curPy + curTy * 0.45, -0.5, 0.5);
      const scroll = clamp(curScroll, 0, 1);

      let settled = true;
      for (let i = 0; i < heroLayers.length; i++) {
        const layer = heroLayers[i];
        const { el, depth } = layer;
        if (reducedMotion) {
          el.style.transform = `translate3d(0px, 0px, 0) scale(${BASE_HERO_SCALE})`;
          if (layer.isPng && layer.writtenGlow !== 0) {
            layer.glow = 0;
            layer.writtenGlow = 0;
            el.style.setProperty('--glow', '0');
          }
          continue;
        }
        const rawX = -normX * depth * Math.min(240, vw * 0.16);
        const rawY = -normY * depth * Math.min(130, vh * 0.14) + scroll * depth * 80;
        const x = clamp(rawX, -maxSafeX, maxSafeX);
        const y = clamp(rawY, -maxSafeY, maxSafeY);
        const isSelected = layer.isPng && selectedLayer === el;
        layer.x = x;
        layer.y = y;
        el.style.transform = `translate3d(${x.toFixed(2)}px, ${y.toFixed(2)}px, 0) scale(${BASE_HERO_SCALE})`;

        if (layer.isPng) {
          let targetGlow = 0;
          if (pointerInside) {
            if (isSelected) {
              targetGlow = 1;
            } else {
              const stageW = Math.max(1, stageEl.offsetWidth || vw);
              const stageH = Math.max(1, stageEl.offsetHeight || vh);
              const cx = (el.offsetLeft + layer.centroid.u * el.offsetWidth) / stageW;
              const cy = (el.offsetTop + layer.centroid.v * el.offsetHeight) / stageH;
              const dist = Math.hypot((glowCurX - cx) * 1.45, glowCurY - cy);
              const radius = 0.24;
              if (dist < radius) {
                const proximity = 1 - dist / radius;
                targetGlow = proximity * proximity * 0.78;
              }
            }
          }
          layer.glow += (targetGlow - layer.glow) * 0.14;
          if (Math.abs(targetGlow - layer.glow) > 0.004) settled = false;
          else if (targetGlow === 0 && layer.glow < 0.004) layer.glow = 0;

          if (Math.abs(layer.glow - layer.writtenGlow) >= 0.008 || (targetGlow === 0 && layer.glow === 0 && layer.writtenGlow !== 0)) {
            layer.writtenGlow = layer.glow;
            el.style.setProperty('--glow', layer.glow.toFixed(3));
          }
        }
      }
      return settled;
    };

    const updateScrollTarget = () => {
      const heroH = Math.max(1, hero.offsetHeight || window.innerHeight || 900);
      targetScroll = clamp(window.scrollY / heroH, 0, 1);
    };

    const runParallaxFrame = () => {
      parallaxRaf = null;
      if (reducedMotion || !heroVisible || document.hidden) return;

      const LERP = 0.07;
      curPx += (targetPx - curPx) * LERP;
      curPy += (targetPy - curPy) * LERP;
      curTx += (targetTx - curTx) * LERP;
      curTy += (targetTy - curTy) * LERP;
      curScroll += (targetScroll - curScroll) * LERP;

      glowCurX += (glowTargetX - glowCurX) * 0.09;
      glowCurY += (glowTargetY - glowCurY) * 0.09;
      velX = (glowCurX - prevGlowX) * 60;
      velY = (glowCurY - prevGlowY) * 60;
      prevGlowX = glowCurX;
      prevGlowY = glowCurY;

      const layersSettled = applyHeroLayerTransforms();

      const settled =
        Math.abs(targetPx - curPx) < 0.0005 &&
        Math.abs(targetPy - curPy) < 0.0005 &&
        Math.abs(targetTx - curTx) < 0.0005 &&
        Math.abs(targetTy - curTy) < 0.0005 &&
        Math.abs(targetScroll - curScroll) < 0.0005 &&
        Math.abs(glowTargetX - glowCurX) < 0.0005 &&
        Math.abs(glowTargetY - glowCurY) < 0.0005 &&
        layersSettled;

      if (!settled) {
        parallaxRaf = requestAnimationFrame(runParallaxFrame);
      }
    };

    const kickParallax = () => {
      if (reducedMotion || !heroVisible || document.hidden || parallaxRaf) return;
      parallaxRaf = requestAnimationFrame(runParallaxFrame);
    };

    updateScrollTarget();
    curScroll = targetScroll;
    applyHeroLayerTransforms();

    if (!reducedMotion) {
      if (isFinePointer) {
        const alphaCanvases = heroLayers.filter((layer) => layer.isPng);
        alphaCanvases.forEach((layer) => {
          const cacheAlphaRaw = () => {
            if (!layer.el.naturalWidth || !layer.el.naturalHeight) return;
            const canvas = document.createElement('canvas');
            const ratio = Math.min(1, 512 / Math.max(layer.el.naturalWidth, layer.el.naturalHeight));
            canvas.width = Math.max(1, Math.round(layer.el.naturalWidth * ratio));
            canvas.height = Math.max(1, Math.round(layer.el.naturalHeight * ratio));
            const context = canvas.getContext('2d', { willReadFrequently: true });
            if (!context) return;
            context.drawImage(layer.el, 0, 0, canvas.width, canvas.height);
            const pixels = context.getImageData(0, 0, canvas.width, canvas.height).data;
            let sumX = 0;
            let sumY = 0;
            let count = 0;
            for (let py = 0; py < canvas.height; py += 2) {
              for (let px = 0; px < canvas.width; px += 2) {
                if (pixels[(py * canvas.width + px) * 4 + 3] > 24) {
                  sumX += px;
                  sumY += py;
                  count++;
                }
              }
            }
            if (count > 0) {
              layer.centroid = {
                u: sumX / count / canvas.width,
                v: sumY / count / canvas.height
              };
            }
            layer.alpha = {
              pixels,
              width: canvas.width,
              height: canvas.height
            };
          };
          // Pixel-alpha hover-select needs canvas pixel access, which browsers block for
          // images opened straight from disk (file://). Fail quietly there; it works once hosted.
          const layerName = ((layer.el.className.match(/hero-layer-(\w+)/g) || []).map((c) => c.replace('hero-layer-', '')).find((c) => c !== 'full' && c !== 'cutout')) || '';
          const useMask = () => {
            const m = window.HERO_MASKS && window.HERO_MASKS[layerName];
            if (!m) { layer.alpha = null; return; }
            const bin = atob(m.d);
            const px = new Uint8ClampedArray(m.w * m.h * 4);
            for (let i = 0; i < m.w * m.h; i++) {
              if ((bin.charCodeAt(i >> 3) >> (7 - (i & 7))) & 1) px[i * 4 + 3] = 255;
            }
            layer.centroid = { u: m.u, v: m.v };
            layer.alpha = { pixels: px, width: m.w, height: m.h };
          };
          let maskScript = null;
          const loadMasks = () => {
            if (window.HERO_MASKS) { useMask(); return; }
            if (!maskScript) {
              maskScript = document.createElement('script');
              maskScript.src = 'hero-masks.js';
              document.head.appendChild(maskScript);
            }
            maskScript.addEventListener('load', useMask, { once: true });
          };
          // Pixel reads are blocked on file:// - fall back to the pre-built masks so every layer still lights up on hover.
          const cacheAlpha = () => { try { cacheAlphaRaw(); } catch (e) { loadMasks(); } };
          if (layer.el.complete) cacheAlpha();
          else layer.el.addEventListener('load', cacheAlpha, { once: true });
        });

        // Uniform pixel-alpha hit testing across all 11 PNG layers (all use object-fit: fill)
        const hitLayerAt = (clientX, clientY) => {
          for (let i = heroLayers.length - 1; i >= 0; i--) {
            const layer = heroLayers[i];
            const el = layer.el;
            if (!layer.isPng || !layer.alpha || !el.naturalWidth) continue;

            const r = el.getBoundingClientRect();
            const boxW = r.width;
            const boxH = r.height;
            if (!boxW || !boxH) continue;

            const localX = clientX - r.left;
            const localY = clientY - r.top;
            if (localX < 0 || localY < 0 || localX >= boxW || localY >= boxH) continue;

            const pixelX = clamp(Math.floor((localX / boxW) * layer.alpha.width), 0, layer.alpha.width - 1);
            const pixelY = clamp(Math.floor((localY / boxH) * layer.alpha.height), 0, layer.alpha.height - 1);
            const alpha = layer.alpha.pixels[(pixelY * layer.alpha.width + pixelX) * 4 + 3];
            if (alpha > 24) return el;
          }
          return null;
        };

        hero.addEventListener('pointermove', (event) => {
          const rect = (heroStage || hero).getBoundingClientRect();
          const xNorm = clamp((event.clientX - rect.left) / Math.max(1, rect.width), 0, 1);
          const yNorm = clamp((event.clientY - rect.top) / Math.max(1, rect.height), 0, 1);
          targetPx = xNorm - 0.5;
          targetPy = yNorm - 0.5;
          glowTargetX = xNorm;
          glowTargetY = yNorm;
          pointerInside = true;
          const nextLayer = hitLayerAt(event.clientX, event.clientY);
          if (selectedLayer !== nextLayer) selectedLayer = nextLayer;
          kickParallax();
        }, { passive: true });

        hero.addEventListener('pointerleave', () => {
          pointerInside = false;
          targetPx = 0;
          targetPy = 0;
          glowTargetX = 0.5;
          glowTargetY = 0.68;
          selectedLayer = null;
          kickParallax();
        });
      }

      window.addEventListener('scroll', () => {
        updateScrollTarget();
        kickParallax();
      }, { passive: true });

      let orientationAttached = false;
      const onDeviceOrientation = (e) => {
        if (typeof e.gamma !== 'number' || typeof e.beta !== 'number') return;
        targetTx = clamp(e.gamma / 35, -1, 1) * 0.5;
        targetTy = clamp((e.beta - 45) / 35, -1, 1) * 0.5;
        kickParallax();
      };
      const attachOrientation = () => {
        if (orientationAttached) return;
        orientationAttached = true;
        window.addEventListener('deviceorientation', onDeviceOrientation, { passive: true });
      };

      if (typeof DeviceOrientationEvent !== 'undefined') {
        if (typeof DeviceOrientationEvent.requestPermission === 'function') {
          const requestIosMotion = () => {
            DeviceOrientationEvent.requestPermission()
              .then((state) => {
                if (state === 'granted') attachOrientation();
              })
              .catch(() => {});
          };
          window.addEventListener('pointerdown', requestIosMotion, { once: true, passive: true });
        } else {
          attachOrientation();
        }
      }
    }

    // Atmospheric dust motes above the 12 shrine layers
    if (sporesCanvas && !reducedMotion) {
      const ctx = sporesCanvas.getContext('2d');
      let width = 0;
      let height = 0;
      let sporesRaf = null;
      let sporesTimer = null;

      const palette = [
        '244, 243, 240',
        '224, 224, 228',
        '205, 205, 210',
        '244, 243, 240'
      ];

      const sprites = palette.map((rgb) => {
        const c = document.createElement('canvas');
        c.width = 32;
        c.height = 32;
        const sctx = c.getContext('2d');
        if (sctx) {
          const g = sctx.createRadialGradient(16, 16, 0, 16, 16, 16);
          g.addColorStop(0, `rgba(${rgb}, 1)`);
          g.addColorStop(0.45, `rgba(${rgb}, 0.4)`);
          g.addColorStop(1, `rgba(${rgb}, 0)`);
          sctx.fillStyle = g;
          sctx.fillRect(0, 0, 32, 32);
        }
        return c;
      });

      const beamSprite = document.createElement('canvas');
      beamSprite.width = 128;
      beamSprite.height = 128;
      const bctx = beamSprite.getContext('2d');
      if (bctx) {
        const bg = bctx.createRadialGradient(64, 64, 0, 64, 64, 64);
        bg.addColorStop(0, 'rgba(255, 255, 255, 0.06)');
        bg.addColorStop(0.5, 'rgba(244, 243, 240, 0.02)');
        bg.addColorStop(1, 'rgba(7, 7, 8, 0)');
        bctx.fillStyle = bg;
        bctx.fillRect(0, 0, 128, 128);
      }

      const sporeCount = window.innerWidth < 768 ? 20 : 32;
      const spores = [];

      // Anchor dust motes softly around the stone lantern, temple, and torii gate
      const spawnSporeX = () => {
        const lanternAnchors = [0.19, 0.42, 0.63, 0.48];
        const anchor = lanternAnchors[Math.floor(Math.random() * lanternAnchors.length)];
        return clamp(anchor + (Math.random() - 0.5) * 0.28, 0.04, 0.96);
      };

      const createSpore = (randomY = true) => ({
        x: spawnSporeX(),
        y: randomY ? 0.18 + Math.random() * 0.78 : 0.90 + Math.random() * 0.08,
        vx: (Math.random() - 0.5) * 0.00016,
        vy: -(0.00018 + Math.random() * 0.00034),
        r: 0.9 + Math.random() * 1.85,
        alpha: 0.18 + Math.random() * 0.44,
        phase: Math.random() * Math.PI * 2,
        drift: 0.28 + Math.random() * 0.72,
        spriteIdx: Math.floor(Math.random() * sprites.length)
      });

      for (let i = 0; i < sporeCount; i++) {
        spores.push(createSpore(true));
      }

      const resizeCanvas = () => {
        const rect = hero.getBoundingClientRect();
        width = Math.max(1, Math.floor(rect.width));
        height = Math.max(1, Math.floor(rect.height));
        sporesCanvas.width = width;
        sporesCanvas.height = height;
        if (ctx) ctx.setTransform(1, 0, 0, 1, 0, 0);
      };

      resizeCanvas();
      window.addEventListener('resize', resizeCanvas, { passive: true });

      const scheduleSpores = () => {
        if (reducedMotion || !heroVisible || document.hidden || sporesRaf || sporesTimer) return;
        const moving = pointerInside && (Math.abs(glowTargetX - glowCurX) > 0.003 || Math.abs(glowTargetY - glowCurY) > 0.003);
        if (moving) {
          sporesRaf = requestAnimationFrame(drawSporesFrame);
        } else {
          sporesTimer = setTimeout(() => {
            sporesTimer = null;
            if (!reducedMotion && heroVisible && !document.hidden && !sporesRaf) {
              sporesRaf = requestAnimationFrame(drawSporesFrame);
            }
          }, 64);
        }
      };

      const drawSporesFrame = (time) => {
        sporesRaf = null;
        if (!ctx) return;

        ctx.clearRect(0, 0, width, height);

        const ptrPxX = glowCurX * width;
        const ptrPxY = glowCurY * height;
        const interactRadius = Math.min(width, height) * 0.26;

        if (pointerInside) {
          const beamSize = interactRadius * 2.2;
          ctx.drawImage(beamSprite, ptrPxX - beamSize * 0.5, ptrPxY - beamSize * 0.5, beamSize, beamSize);
        }

        for (let i = 0; i < spores.length; i++) {
          const s = spores[i];
          const sway = Math.sin(time * 0.00095 * s.drift + s.phase) * 0.00012;
          s.x += s.vx + sway;
          s.y += s.vy;

          if (pointerInside) {
            const sx = s.x * width;
            const sy = s.y * height;
            const dx = sx - ptrPxX;
            const dy = sy - ptrPxY;
            const dist = Math.hypot(dx, dy);
            if (dist > 1 && dist < interactRadius) {
              const force = (1 - dist / interactRadius) * 0.00068;
              s.x += (dx / dist) * force + velX * 0.00024;
              s.y += (dy / dist) * force + velY * 0.00024;
            }
          }

          if (s.y < 0.08 || s.x < -0.05 || s.x > 1.05) {
            spores[i] = createSpore(false);
            continue;
          }

          const px = s.x * width;
          const py = s.y * height;
          const fadeTop = clamp((s.y - 0.08) / 0.18, 0, 1);
          const fadeBottom = clamp((0.99 - s.y) / 0.08, 0, 1);
          let glowBoost = 1;
          if (pointerInside) {
            const dist = Math.hypot(px - ptrPxX, py - ptrPxY);
            if (dist < interactRadius) {
              glowBoost = 1 + (1 - dist / interactRadius) * 1.35;
            }
          }

          const finalAlpha = Math.min(0.92, s.alpha * fadeTop * fadeBottom * glowBoost);
          if (finalAlpha <= 0.01) continue;

          const size = s.r * (5.0 + glowBoost * 1.6);
          ctx.globalAlpha = finalAlpha;
          ctx.drawImage(sprites[s.spriteIdx], px - size * 0.5, py - size * 0.5, size, size);
        }
        ctx.globalAlpha = 1;

        scheduleSpores();
      };

      if ('IntersectionObserver' in window) {
        new IntersectionObserver(([entry]) => {
          heroVisible = entry.isIntersecting;
          if (heroVisible) {
            scheduleSpores();
            kickParallax();
          }
        }).observe(hero);
      }

      sporesRaf = requestAnimationFrame(drawSporesFrame);
    }
  }

  /* 4. 6-Frame Orbital World Showcase */
  const orbitStage = $('#orbitStage');
  if (orbitStage) {
    const orbitFrames = [
      { tag: 'I · Character',   w: 330, h: 232, img: 'img/hero-base.webp',   pos: '72% 72%', filter: 'contrast(1.08) brightness(0.88)' },
      { tag: 'II · Key Art',    w: 235, h: 310, img: 'img/hero-temple.webp', pos: '36% 42%', filter: 'saturate(1.08) contrast(1.06) brightness(0.92)' },
      { tag: 'III · Narrative Film',w: 300, h: 215, img: 'img/hero-bridge.webp', pos: '58% 72%', filter: 'contrast(1.1) brightness(0.9)' },
      { tag: 'IV · AI Film',    w: 240, h: 318, img: 'img/hero-forest.webp', pos: '82% 48%', filter: 'saturate(1.12) contrast(1.05) brightness(0.92)' },
      { tag: 'V · Lore Bible',  w: 320, h: 224, img: 'img/hero-gate.webp',   pos: '50% 48%', filter: 'contrast(1.06) brightness(0.88)' },
      { tag: 'VI · Brand World',w: 305, h: 218, img: 'img/hero-base.webp',   pos: '42% 52%', filter: 'saturate(0.95) contrast(1.08) brightness(0.88)' }
    ];

    const nodes = orbitFrames.map((item) => {
      const el = document.createElement('div');
      el.className = 'orbit-item';
      el.style.width = item.w + 'px';
      el.style.height = item.h + 'px';
      const mobileImg = item.img.replace('img/', 'img/mobile/');
      el.innerHTML = `<div class="orbit-item-art" style="background:#0E0E10;"><picture><source media="(max-width: 768px)" srcset="${mobileImg}"/><img alt="" decoding="async" loading="lazy" src="${item.img}" style="width:100%;height:100%;object-fit:cover;object-position:${item.pos};filter:${item.filter};display:block;"/></picture><span class="orbit-item-tag">${item.tag}</span></div>`;
      orbitStage.appendChild(el);
      return { el, w: item.w, h: item.h };
    });

    let angleOffset = 0;
    let speed = 0.0022;
    let targetSpeed = 0.0022;
    let orbitVisible = !('IntersectionObserver' in window);
    let orbitRaf = null;

    orbitStage.addEventListener('pointerenter', () => { targetSpeed = 0.0006; });
    orbitStage.addEventListener('pointerleave', () => { targetSpeed = 0.0022; });

    function renderOrbit() {
      orbitRaf = null;
      const rect = orbitStage.getBoundingClientRect();
      const isMobile = rect.width < 820;
      const rx = isMobile ? rect.width * 0.42 : Math.min(rect.width * 0.37, 450);
      const ry = isMobile ? rect.height * 0.36 : Math.min(rect.height * 0.32, 260);
      const mobileScale = isMobile ? 0.36 : 1;

      speed += (targetSpeed - speed) * 0.06;
      angleOffset += speed;

      const count = nodes.length;
      for (let i = 0; i < count; i++) {
        const theta = angleOffset + (i / count) * Math.PI * 2;
        const cos = Math.cos(theta);
        const sin = Math.sin(theta);

        const exp = 2 / 3.2;
        const x = Math.sign(cos) * Math.pow(Math.abs(cos), exp) * rx;
        const y = Math.sign(sin) * Math.pow(Math.abs(sin), exp) * ry;

        const depth = (1 - cos) * 0.5;
        const scale = (0.78 + depth * 0.26) * mobileScale;
        const opacity = 0.45 + depth * 0.55;
        const z = depth > 0.52 ? 4 : 2;

        const n = nodes[i];
        n.el.style.zIndex = z;
        n.el.style.opacity = opacity.toFixed(2);
        n.el.style.transform = `translate3d(${(x - n.w / 2).toFixed(1)}px, ${(y - n.h / 2).toFixed(1)}px, 0) scale(${scale.toFixed(3)})`;
      }

      if (orbitVisible && !document.hidden) {
        orbitRaf = requestAnimationFrame(renderOrbit);
      }
    }

    if ('IntersectionObserver' in window) {
      new IntersectionObserver(([entry]) => {
        orbitVisible = entry.isIntersecting;
        if (orbitVisible && !orbitRaf) {
          orbitRaf = requestAnimationFrame(renderOrbit);
        }
      }).observe(orbitStage);
    }

    orbitRaf = requestAnimationFrame(renderOrbit);
  }

  /* 5. Work Filter Tabs */
  const tabs = $$('.tab[data-filter]');
  const filterItems = $$('[data-category]');
  tabs.forEach((t) => t.addEventListener('click', () => {
    tabs.forEach((b) => { b.classList.remove('on'); b.setAttribute('aria-selected', 'false'); });
    t.classList.add('on');
    t.setAttribute('aria-selected', 'true');
    filterItems.forEach((c) => {
      c.style.display = (t.dataset.filter === 'all' || c.dataset.category === t.dataset.filter) ? '' : 'none';
    });
  }));

  /* 6. Service Enrollment Modal -> Pre-Filled Invoice Bridge (offers.html -> invoice.html) */
  const modal = $('#enrollModal');
  if (modal) {
    const form = $('#enrollForm');
    const done = $('#enrollDone');
    const strip = $('#enrollStrip');
    const openM = (planKey, planTitle, price, timeline, desc, pf) => {
      $('#enrollTitle').textContent = planTitle;
      $('#enrollPrice').textContent = price;
      if ($('#enrollTimeline')) $('#enrollTimeline').textContent = timeline ? `Timeline: ${timeline}` : 'Selected deliverable';
      if ($('#enrollDesc')) $('#enrollDesc').textContent = desc || 'Share your project details below to prepare your invoice and email brief to hello@loreborn.xyz.';
      $('#enrollPlan').value = planKey;
      if ($('#enrollPlanTitle')) $('#enrollPlanTitle').value = planTitle;
      if ($('#enrollPlanPrice')) $('#enrollPlanPrice').value = price;
      if ($('#enrollPlanTimeline')) $('#enrollPlanTimeline').value = timeline || '';
      if ($('#enrollPlanDesc')) $('#enrollPlanDesc').value = desc || '';
      if (pf) strip.style.setProperty('--pf', pf);
      form.style.display = '';
      if (done) done.style.display = 'none';
      const submitBtn = form.querySelector('button[type="submit"]');
      if (submitBtn) {
        submitBtn.disabled = false;
        submitBtn.textContent = 'Prepare email & invoice';
      }
      modal.classList.add('on');
      modal.setAttribute('aria-hidden', 'false');
      document.body.style.overflow = 'hidden';
    };
    const closeM = () => {
      modal.classList.remove('on');
      modal.setAttribute('aria-hidden', 'true');
      document.body.style.overflow = '';
    };
    $$('[data-plan]').forEach((a) => a.addEventListener('click', (e) => {
      e.preventDefault();
      const planKey = a.dataset.preset || a.dataset.plan.toLowerCase();
      openM(
        planKey,
        a.dataset.plan,
        a.dataset.price,
        a.dataset.timeline || '',
        a.dataset.desc || '',
        a.closest('.plan, .acc-row')?.style.getPropertyValue('--pf')
      );
    }));
    $('#modalClose')?.addEventListener('click', closeM);
    modal.addEventListener('click', (e) => { if (e.target === modal) closeM(); });
    window.addEventListener('keydown', (e) => { if (e.key === 'Escape' && modal.classList.contains('on')) closeM(); });

    form?.addEventListener('submit', (e) => {
      e.preventDefault();
      const b = form.querySelector('button[type="submit"]');
      if (b) {
        b.disabled = true;
        b.textContent = 'Preparing invoice…';
      }

      const fd = new FormData(form);
      const leadData = {
        plan: (fd.get('plan') || 'narrative-brand-film').toString().trim().toLowerCase(),
        title: (fd.get('title') || '').toString().trim(),
        price: (fd.get('price') || '').toString().trim(),
        timeline: (fd.get('timeline') || '').toString().trim(),
        desc: (fd.get('desc') || '').toString().trim(),
        name: (fd.get('name') || '').toString().trim(),
        email: (fd.get('email') || '').toString().trim(),
        brand: (fd.get('product') || '').toString().trim(),
        launch_date: (fd.get('launch_date') || '').toString().trim(),
        goal: (fd.get('goal') || '').toString().trim(),
        new: '1'
      };

      try {
        localStorage.setItem('loreborn_last_lead', JSON.stringify(leadData));
      } catch (err) {}

      const params = new URLSearchParams(leadData);
      const invoiceRelUrl = `invoice.html?${params.toString()}`;
      const invoiceAbsUrl = new URL(invoiceRelUrl, window.location.href).href;
      const subject = `Project Commission — ${leadData.title || leadData.plan} — ${leadData.brand}`;
      const body = [
        'NEW PROJECT COMMISSION INQUIRY',
        '',
        `Service / Track: ${leadData.title || leadData.plan} (${leadData.price || 'Fixed Rate'})`,
        `Timeline: ${leadData.timeline || 'Standard schedule'}`,
        `Deliverables: ${leadData.desc || 'Per selected package'}`,
        `Name: ${leadData.name}`,
        `Email: ${leadData.email}`,
        `Studio / Brand / Game: ${leadData.brand}`,
        `Target release window: ${leadData.launch_date || 'Flexible'}`,
        `Creative brief: ${leadData.goal || 'Not specified'}`,
        '',
        `Prepared invoice: ${invoiceAbsUrl}`
      ].join('\n');
      const emailLink = document.createElement('a');
      emailLink.href = `mailto:hello@loreborn.xyz?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
      emailLink.target = '_blank';
      emailLink.rel = 'noopener';
      emailLink.style.position = 'fixed';
      emailLink.style.left = '-10000px';
      document.body.appendChild(emailLink);
      emailLink.click();
      emailLink.remove();

      document.body.style.overflow = '';
      window.location.href = invoiceRelUrl;
    });
  }

  /* 6b. Custom World & Scope Quotation Modal (Card 04 on offers.html) */
  const quoteModal = $('#quoteModal');
  if (quoteModal) {
    const quoteForm = $('#quoteForm');
    const quoteDone = $('#quoteDone');
    const quotePreview = $('#quotePreview');
    const quoteCopyBtn = $('#quoteCopyBtn');
    const quoteMailtoLink = $('#quoteMailtoLink');
    let compiledBriefText = '';

    const openQuoteModal = () => {
      if (quoteForm) quoteForm.style.display = '';
      if (quoteDone) quoteDone.style.display = 'none';
      if (quoteCopyBtn) quoteCopyBtn.textContent = 'Copy Brief';
      quoteModal.classList.add('on');
      quoteModal.setAttribute('aria-hidden', 'false');
      document.body.style.overflow = 'hidden';
    };
    const closeQuoteModal = () => {
      quoteModal.classList.remove('on');
      quoteModal.setAttribute('aria-hidden', 'true');
      document.body.style.overflow = '';
    };

    $$('[data-open-quote]').forEach((btn) => btn.addEventListener('click', (e) => {
      e.preventDefault();
      openQuoteModal();
    }));
    $('#quoteModalClose')?.addEventListener('click', closeQuoteModal);
    quoteModal.addEventListener('click', (e) => { if (e.target === quoteModal) closeQuoteModal(); });
    window.addEventListener('keydown', (e) => { if (e.key === 'Escape' && quoteModal.classList.contains('on')) closeQuoteModal(); });

    quoteForm?.addEventListener('submit', (e) => {
      e.preventDefault();
      const fd = new FormData(quoteForm);
      const qName = (fd.get('name') || '').toString().trim();
      const qEmail = (fd.get('email') || '').toString().trim();
      const qType = (fd.get('project_type') || 'Custom Combination').toString().trim();
      const qTimeline = (fd.get('timeline') || 'Flexible').toString().trim();
      const qGoals = (fd.get('goals') || '').toString().trim();

      const subject = `Custom Quote Request — ${qType} — ${qName}`;
      compiledBriefText = [
        'CUSTOM WORLD & SCOPE QUOTE REQUEST',
        '',
        `Name: ${qName}`,
        `Email: ${qEmail}`,
        `Project Type: ${qType}`,
        `Target Timeline: ${qTimeline}`,
        '',
        'Project & Goals:',
        qGoals
      ].join('\n');

      const mailtoHref = `mailto:hello@loreborn.xyz?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(compiledBriefText)}`;
      if (quotePreview) quotePreview.textContent = compiledBriefText;
      if (quoteMailtoLink) quoteMailtoLink.href = mailtoHref;
      quoteForm.style.display = 'none';
      if (quoteDone) quoteDone.style.display = 'block';

      const mailLink = document.createElement('a');
      mailLink.href = mailtoHref;
      mailLink.target = '_blank';
      mailLink.rel = 'noopener';
      mailLink.style.position = 'fixed';
      mailLink.style.left = '-10000px';
      document.body.appendChild(mailLink);
      mailLink.click();
      mailLink.remove();
    });

    quoteCopyBtn?.addEventListener('click', () => {
      if (!compiledBriefText) return;
      const markCopied = () => {
        quoteCopyBtn.textContent = 'Copied!';
        setTimeout(() => { quoteCopyBtn.textContent = 'Copy Brief'; }, 2000);
      };
      const fallbackCopy = () => {
        const ta = document.createElement('textarea');
        ta.value = compiledBriefText;
        ta.style.position = 'fixed';
        ta.style.opacity = '0';
        document.body.appendChild(ta);
        ta.select();
        let ok = false;
        try { ok = document.execCommand('copy'); } catch (err) {}
        ta.remove();
        if (ok) markCopied();
      };
      if (navigator.clipboard && window.isSecureContext) {
        navigator.clipboard.writeText(compiledBriefText).then(markCopied).catch(fallbackCopy);
      } else {
        fallbackCopy();
      }
    });
  }

  /* 7. Chromatic Pointer-Tracked Rim Light (matches attached site_eb6bf5e2.js interactivity) */
  if (isFinePointer && !reducedMotion) {
    const rimTargets = $$('.nav, .card, .step-card, .acc-row, .cta-panel, .testimonial-card, .faq-item, .about-card, .contact-panel, .addon-box, .pay-card, .kpi > div');
    let ptrX = -9999, ptrY = -9999, curX = -9999, curY = -9999, active = false, rimRaf = null;

    const runRimFrame = () => {
      rimRaf = null;
      if (!active) return;

      curX += (ptrX - curX) * 0.16;
      curY += (ptrY - curY) * 0.16;

      for (let i = 0; i < rimTargets.length; i++) {
        const el = rimTargets[i];
        const r = el.getBoundingClientRect();
        const pad = 260;
        const near = curX >= r.left - pad && curX <= r.right + pad && curY >= r.top - pad && curY <= r.bottom + pad;
        if (near) {
          el.style.setProperty('--rx', `${(curX - r.left).toFixed(1)}px`);
          el.style.setProperty('--ry', `${(curY - r.top).toFixed(1)}px`);
          el.style.setProperty('--rim-o', '1');
        } else {
          el.style.setProperty('--rim-o', '0');
        }
      }

      if (Math.abs(ptrX - curX) > 0.35 || Math.abs(ptrY - curY) > 0.35) {
        rimRaf = requestAnimationFrame(runRimFrame);
      }
    };

    const kickRim = () => {
      if (active && !rimRaf) {
        rimRaf = requestAnimationFrame(runRimFrame);
      }
    };

    window.addEventListener('pointermove', (e) => {
      ptrX = e.clientX;
      ptrY = e.clientY;
      if (!active) { curX = ptrX; curY = ptrY; active = true; }
      kickRim();
    }, { passive: true });

    window.addEventListener('scroll', kickRim, { passive: true });

    document.addEventListener('pointerleave', () => {
      active = false;
      if (rimRaf) {
        cancelAnimationFrame(rimRaf);
        rimRaf = null;
      }
      rimTargets.forEach((el) => el.style.setProperty('--rim-o', '0'));
    });
  }

  /* 8. Testimonial Carousel */
  const testimonialTrack = $('#testimonialTrack');
  if (testimonialTrack) {
    const testimonials = [...testimonialTrack.querySelectorAll('.testimonial-card')];
    const firstTestimonial = testimonials[0];
    const carousel = testimonialTrack.closest('.testimonials-carousel');
    const testimonialGap = parseFloat(getComputedStyle(testimonialTrack).columnGap) || 0;
    const testimonialStep = () => firstTestimonial.getBoundingClientRect().width + testimonialGap;
    const firstCenteredIndex = 0;
    const lastCenteredIndex = Math.max(0, testimonials.length - 1);
    let centeredIndex = testimonials.length > 2 ? 1 : 0;
    let isCarouselVisible = !('IntersectionObserver' in window);
    let autoplayTimer;
    let centeredUpdateFrame;

    const updateCenteredTestimonial = () => {
      const trackBounds = testimonialTrack.getBoundingClientRect();
      const trackCenter = trackBounds.left + testimonialTrack.clientWidth / 2;
      let closestIndex = 0;
      let closestDistance = Infinity;

      testimonials.forEach((card, index) => {
        const bounds = card.getBoundingClientRect();
        const distance = Math.abs(bounds.left + bounds.width / 2 - trackCenter);
        if (distance < closestDistance) {
          closestDistance = distance;
          closestIndex = index;
        }
      });

      testimonials.forEach((card, index) => {
        card.classList.toggle('is-centered', index === closestIndex);
      });
      centeredIndex = closestIndex;
      testimonialTrack.classList.add('is-enhanced');
    };

    const centerOffsetFor = (idx) => {
      const card = testimonials[idx];
      if (!card) return 0;
      return Math.max(0, card.offsetLeft + card.offsetWidth * 0.5 - testimonialTrack.clientWidth * 0.5);
    };

    const scrollTestimonials = (direction) => {
      if (!firstTestimonial) return;
      centeredIndex += direction;
      if (centeredIndex > lastCenteredIndex) centeredIndex = firstCenteredIndex;
      if (centeredIndex < firstCenteredIndex) centeredIndex = lastCenteredIndex;
      testimonialTrack.scrollTo({
        left: centerOffsetFor(centeredIndex),
        behavior: reducedMotion ? 'auto' : 'smooth'
      });
    };

    const pauseAutoplay = () => {
      window.clearInterval(autoplayTimer);
      autoplayTimer = undefined;
    };
    const resumeAutoplay = () => {
      if (reducedMotion || document.hidden || !isCarouselVisible || autoplayTimer !== undefined) return;
      autoplayTimer = window.setInterval(() => scrollTestimonials(1), 5000);
    };

    $('#testimonialPrev')?.addEventListener('click', () => scrollTestimonials(-1));
    $('#testimonialNext')?.addEventListener('click', () => scrollTestimonials(1));
    testimonials.forEach((card, index) => {
      card.addEventListener('click', () => {
        if (index !== centeredIndex) {
          centeredIndex = index;
          testimonialTrack.scrollTo({
            left: centerOffsetFor(centeredIndex),
            behavior: reducedMotion ? 'auto' : 'smooth'
          });
        }
      });
    });
    testimonialTrack.addEventListener('scroll', () => {
      if (centeredUpdateFrame !== undefined) return;
      centeredUpdateFrame = window.requestAnimationFrame(() => {
        centeredUpdateFrame = undefined;
        updateCenteredTestimonial();
      });
    }, { passive: true });
    carousel?.addEventListener('mouseenter', pauseAutoplay);
    carousel?.addEventListener('mouseleave', resumeAutoplay);
    carousel?.addEventListener('focusin', pauseAutoplay);
    carousel?.addEventListener('focusout', (event) => {
      if (!carousel.contains(event.relatedTarget)) resumeAutoplay();
    });
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) pauseAutoplay();
      else resumeAutoplay();
    });

    if ('IntersectionObserver' in window && carousel) {
      new IntersectionObserver(([entry]) => {
        isCarouselVisible = entry.isIntersecting;
        if (isCarouselVisible) resumeAutoplay();
        else pauseAutoplay();
      }).observe(carousel);
    }

    if (firstTestimonial && testimonials.length > 1) {
      testimonialTrack.scrollLeft = centerOffsetFor(centeredIndex);
    }
    updateCenteredTestimonial();
    resumeAutoplay();
  }

  /* 9. Background Music Toggle */
  const bgm = $('#bgm'), soundBtn = $('#soundBtn'), soundLabel = $('#soundLabel');
  if (bgm && soundBtn) {
    bgm.volume = 0.45;
    const setUI = (on, label = on ? 'Sound on' : 'Sound off') => {
      soundBtn.classList.toggle('on', on);
      soundBtn.setAttribute('aria-pressed', on);
      soundBtn.setAttribute('aria-label', on ? 'Turn background music off' : 'Turn background music on');
      soundLabel.textContent = label;
    };
    const store = (k, v) => { try { localStorage.setItem(k, v); } catch (e) {} };
    const read = (k) => { try { return localStorage.getItem(k); } catch (e) {} };
    const hasOtherMediaPlaying = () => Array.from(document.querySelectorAll('audio, video'))
      .some((media) => media !== bgm && !media.paused && !media.ended);
    document.addEventListener('play', (event) => {
      const media = event.target;
      if (!(media instanceof HTMLMediaElement) || media === bgm) return;
      bgm.pause();
      setUI(false, 'Paused for media');
    }, true);
    const preference = read('bgm');
    const savedTime = parseFloat(read('bgmT'));
    if (Number.isFinite(savedTime) && savedTime > 0) bgm.currentTime = savedTime;
    if (preference !== 'off') {
      if (hasOtherMediaPlaying()) {
        setUI(false, 'Paused for media');
      } else {
        bgm.play().then(() => {
          setUI(true);
          store('bgm', 'on');
        }).catch((err) => {
          setUI(false, 'Tap to play');
          if (err.name !== 'NotAllowedError') {
            console.warn('Background music could not start automatically.', err);
          }
        });
      }
    }
    window.addEventListener('pagehide', () => store('bgmT', bgm.currentTime));
    soundBtn.addEventListener('click', async () => {
      try {
        if (bgm.paused) {
          if (hasOtherMediaPlaying()) { setUI(false, 'Paused for media'); return; }
          await bgm.play();
          setUI(true);
          store('bgm', 'on');
        }
        else { bgm.pause(); setUI(false); store('bgm', 'off'); }
      } catch (err) {
        console.warn('Audio could not play. Check the file path in the <audio> src.', err);
      }
    });
  }

  /* 10. Multi-Page Invoice Calculator, Counter, Auto-Fill & Email Launcher (invoice.html) */
  const invSheet = $('#invoiceSheet');
  if (invSheet) {
    const itemsBody = $('#invItemsBody');
    const invNumber = $('#invNumber');
    const counterReadout = $('#invCounterReadout');
    const statusPill = $('#invStatusPill');
    const statusText = $('#invStatusText');
    const toast = $('#invToast');

    let depositRatio = PRICING.depositPercent / 100;
    const YEAR = new Date().getFullYear();
    const COUNTER_KEY = 'loreborn_inv_seq';
    const previousCounterKey = Array.from({ length: localStorage.length }, (_, index) => localStorage.key(index))
      .find((key) => key && key !== COUNTER_KEY && key.endsWith('_inv_seq'));
    if (localStorage.getItem(COUNTER_KEY) === null && previousCounterKey) {
      const previousCounter = localStorage.getItem(previousCounterKey);
      if (previousCounter !== null) localStorage.setItem(COUNTER_KEY, previousCounter);
    }

    const presets = {
      'world-build': {
        split: PRICING.depositPercent / 100,
        scope: '01 / World Build',
        turnaround: '4 to 6 days',
        items: [
          {
            title: '01 / World Build',
            desc: 'Brand world brief and lore sheet, character sheets and concept frames, color and lighting guide, hand-directed style frames you approve',
            qty: 1,
            rate: PRICING.worldBuild
          }
        ]
      },
      'mood-piece': {
        split: PRICING.depositPercent / 100,
        scope: '02 / Mood Piece',
        turnaround: '5 to 7 days',
        items: [
          {
            title: '01 / Mood Piece',
            desc: 'Style frames approved before production, vertical and horizontal versions, 2 revision rounds',
            qty: 1,
            rate: PRICING.moodPiece
          }
        ]
      },
      'narrative-brand-film': {
        split: PRICING.depositPercent / 100,
        scope: '03 / Narrative Brand Film',
        turnaround: '10 to 14 days',
        items: [
          {
            title: '01 / Narrative Brand Film',
            desc: 'Brief and world scope, style frames approved before production, directed and finished with sound design, final master and vertical cutdowns, 2 structured revision rounds',
            qty: 1,
            rate: PRICING.narrativeFilm
          }
        ]
      }
    };

    const planAliases = {
      'world-build': 'world-build',
      'mood-piece': 'mood-piece',
      'narrative-brand-film': 'narrative-brand-film',
      '01': 'world-build',
      '02': 'mood-piece',
      '03': 'narrative-brand-film',
      'custom-world-scope': 'custom-world-scope',
      'custom': 'custom-world-scope',
      '04': 'custom-world-scope'
    };

    const customDrawer = $('#invCustomDrawer');
    const customBtn = $('#invCustomBtn');
    const customCloseBtn = $('#invCustomCloseBtn');
    const customForm = $('#invCustomForm');
    const customTitleIn = $('#invCustomTitle');
    const customDescIn = $('#invCustomDesc');
    const customTimelineIn = $('#invCustomTimeline');
    const customTotalIn = $('#invCustomTotal');

    const toggleCustomDrawer = (open) => {
      if (!customDrawer) return;
      customDrawer.classList.toggle('is-open', open);
      customBtn?.classList.toggle('is-active', open);
    };

    const showToast = (msg) => {
      if (!toast) return;
      toast.textContent = msg;
      toast.classList.add('is-show');
      setTimeout(() => toast.classList.remove('is-show'), 4200);
    };

    const getSeq = () => {
      try {
        const saved = parseInt(localStorage.getItem(COUNTER_KEY), 10);
        return saved > 0 ? saved : 1;
      } catch (e) {
        return 1;
      }
    };

    const formatInvCode = (seq) => `INV-${YEAR}-${String(Math.max(1, seq)).padStart(3, '0')}`;

    const setInvoiceSeq = (seq, save = true) => {
      const cleanSeq = Math.max(1, parseInt(seq, 10) || 1);
      const code = formatInvCode(cleanSeq);
      invNumber.textContent = code;
      if (counterReadout) counterReadout.textContent = code;
      $$('.js-sync-ref').forEach((el) => { el.textContent = code; });
      if (save) {
        try { localStorage.setItem(COUNTER_KEY, String(cleanSeq)); } catch (e) {}
      }
      return cleanSeq;
    };

    const fmt = (val) => '$' + val.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

    const num = (str) => {
      const n = parseFloat(String(str).replace(/[^0-9.-]/g, ''));
      return isNaN(n) ? 0 : n;
    };

    function syncPage2Breakdown(subtotal, dueNow) {
      const p2Title = $('#invP2ScopeTitle');
      const p2Desc = $('#invP2Deliverables');
      const p2Timeline = $('#invP2Timeline');
      const p2Billing = $('#invP2Billing');
      const firstRowDesc = itemsBody.querySelector('tr .inv-item-desc')?.textContent?.trim();

      if (p2Title) p2Title.textContent = ($('#invScope')?.textContent || '').trim();
      if (p2Desc && firstRowDesc) p2Desc.textContent = firstRowDesc;
      if (p2Timeline) p2Timeline.textContent = ($('#invTurnaround')?.textContent || '').trim();

      if (p2Billing) {
        const selarUnits = dueNow > 0 ? Math.max(1, Math.ceil(dueNow / 50)) : 0;
        const balance = Math.max(0, subtotal - dueNow);
        if (depositRatio === 1.0) {
          p2Billing.textContent = `Total Project Value: ${fmt(subtotal)} — 100% Upfront Payment (${fmt(dueNow)} / ${selarUnits}× $50 Selar units) settles the full production scope and reserves your dates on my calendar.`;
        } else {
          p2Billing.textContent = `Total Project Value: ${fmt(subtotal)} — ${PRICING.depositPercent}% Deposit Due Now (${fmt(dueNow)} / ${selarUnits}× $50 Selar units) reserves dedicated dates on my calendar; the remaining ${100 - PRICING.depositPercent}% balance (${fmt(balance)}) is due before I deliver the uncompressed master.`;
        }
      }
    }

    function recalc() {
      let subtotal = 0;
      itemsBody.querySelectorAll('tr').forEach((tr) => {
        const rowTot = num(tr.querySelector('.js-qty').textContent) * num(tr.querySelector('.js-rate').textContent);
        subtotal += rowTot;
        tr.querySelector('.js-row-total').textContent = rowTot === 0 ? 'Included' : fmt(rowTot);
      });

      const dueNow = subtotal * depositRatio;
      $('#invSubtotal').textContent = fmt(subtotal);
      $('#invGrandTotal').textContent = fmt(subtotal);
      $('#invDueNow').textContent = fmt(dueNow);
      $('#invBalance').textContent = fmt(subtotal - dueNow);

      if (depositRatio === 1.0) {
        $('#invDueLabel').textContent = 'Amount Due Now (100% Upfront)';
        $('#invBalanceRow').style.display = 'none';
        if (!statusPill.classList.contains('is-paid')) statusText.textContent = '100% UPFRONT DUE';
      } else {
        $('#invDueLabel').textContent = `Amount Due Now (${PRICING.depositPercent}% Deposit)`;
        $('#invBalanceRow').style.display = 'flex';
        if (!statusPill.classList.contains('is-paid')) statusText.textContent = `${PRICING.depositPercent}% DEPOSIT DUE`;
      }

      const pdfPayLink = $('#invPdfPayLink');
      if (pdfPayLink) {
        const cleanId = invNumber.textContent.trim();
        const cleanDue = dueNow.toFixed(2);
        const fullUrl = `https://loreborn.xyz/pay.html?invoice=${encodeURIComponent(cleanId)}&amount=${encodeURIComponent(cleanDue)}`;
        pdfPayLink.href = fullUrl;
        pdfPayLink.textContent = `loreborn.xyz/pay.html?invoice=${cleanId}&amount=${cleanDue}`;
      }

      syncPage2Breakdown(subtotal, dueNow);
    }

    function makeRow(item) {
      const tr = document.createElement('tr');
      tr.innerHTML = `
        <td class="inv-col-main">
          <div class="inv-item-title" contenteditable="true">${item.title}</div>
          <div class="inv-item-desc" contenteditable="true">${item.desc}</div>
        </td>
        <td class="inv-num inv-col-qty"><span class="inv-num-val js-qty" contenteditable="true">${item.qty}</span></td>
        <td class="inv-num inv-col-rate"><span class="inv-num-val js-rate" contenteditable="true">${item.rate}</span></td>
        <td class="inv-num inv-col-tot">
          <span class="inv-num-val js-row-total"></span>
          <button class="inv-row-del" title="Remove row" type="button">×</button>
        </td>`;
      return tr;
    }

    function applyCustomScope({ title, desc, timeline, total }) {
      const cleanTitle = (title || 'Custom World & Scope').trim();
      const rawAmount = Math.max(100, num(total) || PRICING.customFrom);
      const roundedAmount = Math.round(rawAmount / 100) * 100 || PRICING.customFrom;
      const cleanTimeline = (timeline || '14–21 days · 2 revision rounds').trim();
      const cleanDesc = (desc || 'Custom visual world deliverables + commercial license').trim();

      depositRatio = PRICING.depositPercent / 100;
      statusPill.classList.remove('is-paid');
      const selectEl = $('#invPreset');
      if (selectEl) selectEl.value = 'custom-world-scope';
      $('#invSplitBtn').textContent = `Split: ${PRICING.depositPercent}% Deposit`;
      $('#invScope').textContent = `04 / ${cleanTitle}`;
      $('#invTurnaround').textContent = cleanTimeline;
      itemsBody.innerHTML = '';
      itemsBody.appendChild(makeRow({
        title: `01 / ${cleanTitle}`,
        desc: `${cleanDesc} · ${cleanTimeline}`,
        qty: 1,
        rate: roundedAmount
      }));
      recalc();
    }

    function applyPreset(key) {
      if (key === 'custom-world-scope') {
        toggleCustomDrawer(true);
        applyCustomScope({
          title: customTitleIn?.value || 'Custom World & Scope',
          desc: customDescIn?.value || 'Full Character & Lore Bible, Extended Film (90s+), Multi-Spot Cutdowns + commercial rights',
          timeline: customTimelineIn?.value || '14–21 days · 2 revision rounds',
          total: customTotalIn?.value || PRICING.customFrom
        });
        return;
      }
      const p = presets[key];
      if (!p) return;
      toggleCustomDrawer(false);
      depositRatio = p.split;
      statusPill.classList.remove('is-paid');
      const selectEl = $('#invPreset');
      if (selectEl) selectEl.value = key;
      $('#invSplitBtn').textContent = depositRatio === PRICING.depositPercent / 100 ? `Split: ${PRICING.depositPercent}% Deposit` : 'Split: 100% Upfront';
      $('#invScope').textContent = p.scope;
      $('#invTurnaround').textContent = p.turnaround;
      itemsBody.innerHTML = '';
      p.items.forEach((it) => itemsBody.appendChild(makeRow(it)));
      recalc();
    }

    const invDateEl = $('#invDate');
    if (invDateEl) {
      invDateEl.textContent = new Date().toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric'
      });
    }

    const q = new URLSearchParams(window.location.search);
    let currentSeq = getSeq();
    if (q.get('new') === '1') {
      const hasExisting = localStorage.getItem(COUNTER_KEY) !== null;
      currentSeq = hasExisting ? currentSeq + 1 : 1;
      setInvoiceSeq(currentSeq, true);
      q.delete('new');
      const cleanSearch = q.toString();
      window.history.replaceState({}, '', `${window.location.pathname}${cleanSearch ? '?' + cleanSearch : ''}`);
    } else {
      setInvoiceSeq(currentSeq, true);
    }

    $('#invPrevNumBtn')?.addEventListener('click', () => {
      currentSeq = setInvoiceSeq(currentSeq - 1, true);
    });
    $('#invNextNumBtn')?.addEventListener('click', () => {
      currentSeq = setInvoiceSeq(currentSeq + 1, true);
      showToast(`Advanced to ${formatInvCode(currentSeq)}`);
    });

    const rawPlan = (q.get('plan') || '').toLowerCase().trim();
    const resolvedPlan = planAliases[rawPlan] || '';
    const qTitle = (q.get('title') || '').trim();
    const qPriceNum = num(q.get('price') || '');
    const qTimeline = (q.get('timeline') || '').trim();
    const qDesc = (q.get('desc') || '').trim();

    if (resolvedPlan === 'custom-world-scope') {
      if (customTitleIn && qTitle) customTitleIn.value = qTitle;
      if (customDescIn && qDesc) customDescIn.value = qDesc;
      if (customTimelineIn && qTimeline) customTimelineIn.value = qTimeline;
      if (customTotalIn && qPriceNum >= 100) customTotalIn.value = String(Math.round(qPriceNum / 100) * 100);
      applyPreset('custom-world-scope');
    } else if (resolvedPlan && presets[resolvedPlan]) {
      applyPreset(resolvedPlan);
    } else if (qTitle && qPriceNum > 0) {
      const roundedPrice = qPriceNum >= 100 ? Math.round(qPriceNum / 100) * 100 : qPriceNum;
      if (customTitleIn) customTitleIn.value = qTitle;
      if (customDescIn && qDesc) customDescIn.value = qDesc;
      if (customTimelineIn && qTimeline) customTimelineIn.value = qTimeline;
      if (customTotalIn) customTotalIn.value = String(roundedPrice);
      toggleCustomDrawer(true);
      applyCustomScope({
        title: qTitle,
        desc: qDesc || 'Custom creative deliverable.',
        timeline: qTimeline || '14–21 days · 2 revision rounds',
        total: roundedPrice
      });
    }
    else {
      applyPreset('narrative-brand-film');
    }

    if (q.get('brand')) $('#invClientBrand').textContent = q.get('brand');
    if (q.get('name')) $('#invClientName').textContent = q.get('name');
    if (q.get('email')) $('#invClientEmail').textContent = q.get('email');
    if (q.get('launch_date')) {
      const rawLd = q.get('launch_date');
      const parts = rawLd.match(/^(\d{4})-(\d{2})-(\d{2})$/);
      const formattedLd = parts
        ? new Date(Number(parts[1]), Number(parts[2]) - 1, Number(parts[3])).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
        : rawLd;
      $('#invTargetLaunch').textContent = formattedLd;
      $('#invTargetLaunchWrap').style.display = 'block';
    }
    if (q.get('goal')) {
      $('#invClientGoal').textContent = q.get('goal');
      $('#invGoalWrap').style.display = 'block';
    }

    if (q.get('brand') || q.get('name')) {
      showToast(`${formatInvCode(currentSeq)} populated for ${q.get('brand') || q.get('name')}.`);
    }

    customBtn?.addEventListener('click', () => {
      const willOpen = !customDrawer?.classList.contains('is-open');
      toggleCustomDrawer(willOpen);
      if (willOpen && $('#invPreset')) {
        $('#invPreset').value = 'custom-world-scope';
      }
    });
    customCloseBtn?.addEventListener('click', () => toggleCustomDrawer(false));

    customForm?.addEventListener('submit', (e) => {
      e.preventDefault();
      applyCustomScope({
        title: customTitleIn?.value,
        desc: customDescIn?.value,
        timeline: customTimelineIn?.value,
        total: customTotalIn?.value
      });
      showToast('Custom quote applied to invoice & deliverables summary.');
    });

    invNumber.addEventListener('input', () => {
      const val = invNumber.textContent.trim();
      if (counterReadout) counterReadout.textContent = val;
      $$('.js-sync-ref').forEach((el) => { el.textContent = val; });
      const m = val.match(/(\d+)\s*$/);
      if (m) {
        currentSeq = parseInt(m[1], 10);
        try { localStorage.setItem(COUNTER_KEY, String(currentSeq)); } catch (e) {}
      }
    });

    itemsBody.addEventListener('input', (e) => {
      if (e.target.classList.contains('js-qty') || e.target.classList.contains('js-rate') || e.target.classList.contains('inv-item-desc')) recalc();
    });

    $('#invScope')?.addEventListener('input', () => recalc());
    $('#invTurnaround')?.addEventListener('input', () => recalc());

    itemsBody.addEventListener('click', (e) => {
      if (e.target.classList.contains('inv-row-del') && itemsBody.querySelectorAll('tr').length > 1) {
        e.target.closest('tr').remove();
        recalc();
      }
    });

    $('#invAddRowBtn').addEventListener('click', () => {
      const n = String(itemsBody.querySelectorAll('tr').length + 1).padStart(2, '0');
      itemsBody.appendChild(makeRow({
        title: `${n} / Extra Revision Round`,
        desc: 'Additional structured feedback & polish pass across selected deliverables.',
        qty: 1,
        rate: 100
      }));
      recalc();
    });

    $('#invPreset')?.addEventListener('change', (e) => applyPreset(e.target.value));

    $('#invSplitBtn').addEventListener('click', () => {
      depositRatio = depositRatio === PRICING.depositPercent / 100 ? 1.0 : PRICING.depositPercent / 100;
      $('#invSplitBtn').textContent = depositRatio === PRICING.depositPercent / 100 ? `Split: ${PRICING.depositPercent}% Deposit` : 'Split: 100% Upfront';
      recalc();
    });

    const statuses = [
      { text: `${PRICING.depositPercent}% DEPOSIT DUE`, paid: false },
      { text: '100% UPFRONT DUE', paid: false },
      { text: 'BALANCE DUE', paid: false },
      { text: 'PAID IN FULL', paid: true }
    ];
    let sIdx = 0;
    statusPill.addEventListener('click', () => {
      sIdx = (sIdx + 1) % statuses.length;
      statusText.textContent = statuses[sIdx].text;
      statusPill.classList.toggle('is-paid', statuses[sIdx].paid);
    });

    $('#invEmailBtn').addEventListener('click', () => {
      const rawEmail = $('#invClientEmail').textContent.trim();
      const isClientEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(rawEmail);
      const to = isClientEmail ? rawEmail : '';
      if (!to) {
        showToast('Enter a valid client email before opening the invoice draft.');
        return;
      }
      const client = $('#invClientName').textContent.replace(/[\[\]]/g, '').trim() || 'there';
      const id = invNumber.textContent.trim();
      const scope = $('#invScope').textContent.trim();
      const total = $('#invGrandTotal').textContent.trim();
      const due = $('#invDueNow').textContent.trim();

      const subject = `Invoice ${id} — ${scope} (Loreborn)`;
      const body = [
        `Hi ${client},`,
        ``,
        `Attached is your invoice (${id}) along with my payment terms and creative production terms for ${scope}.`,
        ``,
        `Summary:`,
        `• Total Project Value: ${total}`,
        `• Amount Due Now: ${due}`,
        `• Reference: ${id}`,
        ``,
        `Once the initial payment clears, I will begin concept & style-frame direction and reserve your production dates.`,
        ``,
        `Best,`,
        `Cody`,
        `Loreborn — loreborn.xyz`
      ].join('\n');

      if (navigator.clipboard) navigator.clipboard.writeText(body).catch(() => {});
      showToast('Email draft opened & copied to clipboard — attach your exported 3-page PDF.');
      window.location.href = `mailto:${to}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
    });

    $('#invPayBtn').addEventListener('click', () => {
      const id = invNumber.textContent.trim();
      const due = $('#invDueNow').textContent.replace(/[^0-9.]/g, '');
      const params = new URLSearchParams({ invoice: id, amount: due });
      window.location.href = `pay.html?${params.toString()}`;
    });

    recalc();
  }

  /* 10b. Animated Counting Stats Section */
  const statNums = $$('.stat-num[data-count-to]');
  if (statNums.length && 'IntersectionObserver' in window) {
    const animateStat = (el) => {
      const target = Number(el.dataset.countTo || 0);
      const prefix = el.dataset.prefix || '';
      const suffix = el.dataset.suffix || '';
      if (reducedMotion) {
        el.textContent = `${prefix}${target}${suffix}`;
        return;
      }
      const duration = 1450;
      const start = performance.now();
      const step = (now) => {
        const progress = Math.min((now - start) / duration, 1);
        const eased = 1 - Math.pow(1 - progress, 3);
        el.textContent = `${prefix}${Math.round(target * eased)}${suffix}`;
        if (progress < 1) requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
    };

    const statsObserver = new IntersectionObserver((entries, obs) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          animateStat(entry.target);
          obs.unobserve(entry.target);
        }
      });
    }, { threshold: 0.3 });

    statNums.forEach((el) => statsObserver.observe(el));
  }

  /* 11. FAQ Accordion */
  const faqItems = $$('.faq-item');
  faqItems.forEach((item) => {
    const btn = item.querySelector('.faq-q');
    if (!btn) return;
    btn.addEventListener('click', () => {
      const willOpen = !item.classList.contains('is-open');
      faqItems.forEach((other) => {
        other.classList.remove('is-open');
        const otherBtn = other.querySelector('.faq-q');
        if (otherBtn) otherBtn.setAttribute('aria-expanded', 'false');
      });
      if (willOpen) {
        item.classList.add('is-open');
        btn.setAttribute('aria-expanded', 'true');
      }
    });
  });

  /* 12. End-of-Site Contact Form */
  const siteContactForm = $('#siteContactForm');
  const contactStatus = $('#contactStatus');
  if (siteContactForm) {
    siteContactForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const formData = new FormData(siteContactForm);
      const subject = (formData.get('subject') || 'New Project Inquiry — Loreborn').toString();
      const body = [
        'NEW PROJECT INQUIRY',
        '',
        `Name: ${(formData.get('name') || '').toString().trim()}`,
        `Email: ${(formData.get('email') || '').toString().trim()}`,
        `Studio / game / brand: ${(formData.get('product') || '').toString().trim()}`,
        `Target release window: ${(formData.get('launch_date') || '').toString().trim() || 'Flexible'}`,
        '',
        'Project brief & creative notes:',
        (formData.get('message') || '').toString().trim()
      ].join('\n');
      if (contactStatus) {
        contactStatus.style.color = '';
        contactStatus.textContent = 'Email draft opened — send it from your email app to complete your inquiry.';
      }
      window.location.href = `mailto:hello@loreborn.xyz?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
    });
  }

  /* 13. Direct Checkout Page Interactivity (pay.html) */
  const payCheckout = $('#payCheckout');
  if (payCheckout) {
    const PAY_CONFIG = {
      selarUrl: 'https://selar.com/cinematiclaunch',
      unitPrice: 50,
      email: 'hello@loreborn.xyz',
      bankText: [
        'Account Name: Godswill Awaghor',
        'Bank Name: Lead Bank',
        'Account Number: 211834751172',
        'Routing Number: 101019644',
        'Account Type: Checking',
        'Bank Address: 1801 Main St. Kansas City, MO 64108, USA'
      ].join('\n'),
      wallets: {
        solana: { label: 'Solana (USDC)', address: '8F2CjymForGmkBRA9a1safSnvUgTEceV5bRWn3MYQ7eT' },
        base: { label: 'Base (USDC)', address: '0x9f6ca7e60a99f39e379637b860e57c2a401ac038' },
        bnb: { label: 'BNB Chain / BEP20 (USDC)', address: '0x9f6ca7e60a99f39e379637b860e57c2a401ac038' }
      }
    };

    let activeChain = 'solana';
    const refInput = $('#payInvoiceRef');
    const amtInput = $('#payAmountUsd');
    const selarBtn = $('#paySelarBtn');
    if (selarBtn) selarBtn.href = PAY_CONFIG.selarUrl;

    const q = new URLSearchParams(window.location.search);
    const qInv = q.get('invoice') || q.get('ref');
    const qAmt = q.get('amount');
    if (qInv && refInput) { refInput.value = qInv; refInput.readOnly = true; }
    if (qAmt && amtInput) { amtInput.value = qAmt; amtInput.readOnly = true; }

    const renderPayQr = (addr) => {
      const box = $('#payQrCode');
      if (!box || typeof QRCode === 'undefined') return;
      box.innerHTML = '';
      new QRCode(box, {
        text: addr,
        width: 164,
        height: 164,
        colorDark: '#070708',
        colorLight: '#F4F3F0',
        correctLevel: QRCode.CorrectLevel.M
      });
    };

    const syncPaySummary = () => {
      const refVal = (refInput?.value || '').trim();
      const amtVal = parseFloat(amtInput?.value || '');
      const refDisplay = $('#paySelarRef');
      const qtyDisplay = $('#paySelarQty');
      if (refDisplay) refDisplay.textContent = refVal || 'Include your name / project';
      if (qtyDisplay) {
        if (!isNaN(amtVal) && amtVal > 0) {
          const units = Math.max(1, Math.ceil(amtVal / PAY_CONFIG.unitPrice));
          qtyDisplay.textContent = `${units} ${units === 1 ? 'unit' : 'units'} ($${units * PAY_CONFIG.unitPrice})`;
        } else {
          qtyDisplay.textContent = '1 unit ($50) per $50 owed';
        }
      }
    };

    syncPaySummary();
    renderPayQr(PAY_CONFIG.wallets.solana.address);
    refInput?.addEventListener('input', syncPaySummary);
    amtInput?.addEventListener('input', syncPaySummary);

    $$('[data-pay-rail]').forEach((tab) => {
      tab.addEventListener('click', () => {
        const rail = tab.dataset.payRail;
        $$('[data-pay-rail]').forEach((t) => {
          const active = t.dataset.payRail === rail;
          t.classList.toggle('on', active);
          t.setAttribute('aria-selected', active);
        });
        $$('.pay-panel').forEach((p) => p.classList.toggle('is-active', p.id === `payPanel-${rail}`));
      });
    });

    $$('[data-chain]').forEach((pill) => {
      pill.addEventListener('click', () => {
        activeChain = pill.dataset.chain;
        $$('[data-chain]').forEach((p) => p.classList.toggle('is-active', p.dataset.chain === activeChain));
        const w = PAY_CONFIG.wallets[activeChain];
        const lbl = $('#payChainLabel');
        const addrEl = $('#payWalletAddress');
        if (lbl) lbl.innerHTML = `Network: <strong>${w.label}</strong>`;
        if (addrEl) addrEl.textContent = w.address;
        renderPayQr(w.address);
      });
    });

    const copyWithFeedback = (text, btn) => {
      const onCopied = () => {
        const orig = btn.textContent;
        btn.textContent = 'Copied!';
        btn.classList.add('is-copied');
        setTimeout(() => {
          btn.textContent = orig;
          btn.classList.remove('is-copied');
        }, 1800);
      };
      if (navigator.clipboard && window.isSecureContext) {
        navigator.clipboard.writeText(text).then(onCopied).catch(() => {});
      } else {
        const textarea = document.createElement('textarea');
        textarea.value = text;
        textarea.style.position = 'fixed';
        textarea.style.opacity = '0';
        document.body.appendChild(textarea);
        textarea.select();
        document.execCommand('copy');
        textarea.remove();
        onCopied();
      }
    };

    $$('.pay-copy-btn[data-copy]').forEach((btn) => {
      btn.addEventListener('click', () => copyWithFeedback(btn.dataset.copy, btn));
    });
    $('#payCopyAllBank')?.addEventListener('click', (e) => copyWithFeedback(PAY_CONFIG.bankText, e.currentTarget));
    $('#payCopyWalletBtn')?.addEventListener('click', (e) => copyWithFeedback(PAY_CONFIG.wallets[activeChain].address, e.currentTarget));

    $('#payConfirmBankBtn')?.addEventListener('click', () => {
      const sender = ($('#paySenderName')?.value || '').trim();
      if (!sender) {
        const fb = $('#payBankFeedback');
        if (fb) {
          fb.style.display = 'block';
          fb.textContent = 'Please enter the sender account name so I can match your transfer.';
        }
        return;
      }
      const ref = (refInput?.value || '').trim() || 'Unspecified';
      const amt = (amtInput?.value || '').trim() || 'Unspecified';
      const body = `Payment Confirmation | Ref: ${ref} | Amount: $${amt} | Method: US Bank Transfer (Lead Bank ACH/Wire) | Sender: ${sender}`;
      if (navigator.clipboard) navigator.clipboard.writeText(body).catch(() => {});
      const fb = $('#payBankFeedback');
      if (fb) {
        fb.style.display = 'block';
        fb.textContent = 'Confirmation copied — opening your email client to notify me...';
      }
      window.location.href = `mailto:${PAY_CONFIG.email}?subject=${encodeURIComponent('Bank Transfer Sent: ' + ref)}&body=${encodeURIComponent(body)}`;
    });

    $('#payConfirmCryptoBtn')?.addEventListener('click', () => {
      const tx = ($('#payTxHash')?.value || '').trim();
      if (!tx) {
        const fb = $('#payCryptoFeedback');
        if (fb) {
          fb.style.display = 'block';
          fb.textContent = 'Please paste your transaction hash (TXID) first.';
        }
        return;
      }
      const ref = (refInput?.value || '').trim() || 'Unspecified';
      const amt = (amtInput?.value || '').trim() || 'Unspecified';
      const net = PAY_CONFIG.wallets[activeChain].label;
      const body = `Payment Confirmation | Ref: ${ref} | Amount: $${amt} | Method: ${net} | TXID: ${tx}`;
      if (navigator.clipboard) navigator.clipboard.writeText(body).catch(() => {});
      const fb = $('#payCryptoFeedback');
      if (fb) {
        fb.style.display = 'block';
        fb.textContent = 'TXID receipt copied — opening your email client to notify me...';
      }
      window.location.href = `mailto:${PAY_CONFIG.email}?subject=${encodeURIComponent('USDC Payment Sent: ' + ref)}&body=${encodeURIComponent(body)}`;
    });
  }

  /* 14. Interactive Services Accordion (offers.html) */
  const accList = $('#servicesAccordion');
  if (accList) {
    const rows = [...accList.querySelectorAll('[data-acc-row]')];
    const activateRow = (targetRow) => {
      rows.forEach((row) => {
        const isTarget = row === targetRow;
        row.classList.toggle('is-open', isTarget);
        const trigger = row.querySelector('[data-acc-trigger]');
        if (trigger) {
          trigger.setAttribute('aria-expanded', isTarget ? 'true' : 'false');
          trigger.tabIndex = isTarget ? -1 : 0;
        }
      });
    };

    rows.forEach((row) => {
      const trigger = row.querySelector('[data-acc-trigger]');
      trigger?.addEventListener('click', () => {
        if (!row.classList.contains('is-open')) {
          activateRow(row);
        }
      });
    });
  }

  /* 15. Horizontal Carousels (#work & #process on index.html) */
  $$('[data-carousel]').forEach((section) => {
    const track = section.querySelector('[data-carousel-track]');
    const prevBtn = section.querySelector('[data-carousel-prev]');
    const nextBtn = section.querySelector('[data-carousel-next]');
    const counter = section.querySelector('[data-carousel-counter]');
    if (!track) return;

    const slides = [...track.children];
    const total = slides.length;
    if (!total) return;

    let currentIdx = 0;
    let scrollRaf = null;
    let lockTimer = null;
    let lockedIdx = null;

    const updateUI = (idx) => {
      currentIdx = Math.max(0, Math.min(total - 1, idx));
      if (counter) {
        counter.textContent = `${String(currentIdx + 1).padStart(2, '0')} / ${String(total).padStart(2, '0')}`;
      }
      if (prevBtn) prevBtn.disabled = currentIdx <= 0;
      if (nextBtn) nextBtn.disabled = currentIdx >= total - 1;
    };

    const getClosestIdx = () => {
      const trackLeft = track.scrollLeft;
      const trackStart = slides[0]?.offsetLeft || 0;
      let bestIdx = 0;
      let bestDist = Infinity;

      slides.forEach((slide, idx) => {
        const dist = Math.abs((slide.offsetLeft - trackStart) - trackLeft);
        if (dist < bestDist) {
          bestDist = dist;
          bestIdx = idx;
        }
      });

      const maxScroll = Math.max(0, track.scrollWidth - track.clientWidth);
      if (maxScroll > 0 && trackLeft >= maxScroll - 8) {
        bestIdx = total - 1;
      }
      return bestIdx;
    };

    const detectClosestSlide = () => {
      if (lockedIdx !== null) return;
      updateUI(getClosestIdx());
    };

    const goToSlide = (targetIdx) => {
      const safeIdx = Math.max(0, Math.min(total - 1, targetIdx));
      const slide = slides[safeIdx];
      if (!slide) return;
      const trackStart = slides[0]?.offsetLeft || 0;
      const targetLeft = Math.max(0, slide.offsetLeft - trackStart);
      lockedIdx = safeIdx;
      clearTimeout(lockTimer);
      lockTimer = setTimeout(() => {
        lockedIdx = null;
        detectClosestSlide();
      }, reducedMotion ? 30 : 650);
      updateUI(safeIdx);
      track.scrollTo({
        left: targetLeft,
        behavior: reducedMotion ? 'auto' : 'smooth'
      });
    };

    const autoplayDelay = parseInt(section.dataset.autoplay || '0', 10);
    let autoplayTimer = null;
    let isHovered = false;

    const resetAutoplay = () => {
      clearInterval(autoplayTimer);
      autoplayTimer = null;
      if (!autoplayDelay || reducedMotion || total <= 1) return;
      autoplayTimer = setInterval(() => {
        if (isHovered || isDragging || document.hidden) return;
        goToSlide((currentIdx + 1) % total);
      }, autoplayDelay);
    };

    prevBtn?.addEventListener('click', () => {
      goToSlide(currentIdx - 1);
      resetAutoplay();
    });
    nextBtn?.addEventListener('click', () => {
      goToSlide(currentIdx + 1);
      resetAutoplay();
    });

    track.addEventListener('pointerenter', () => { isHovered = true; }, { passive: true });
    track.addEventListener('pointerleave', () => { isHovered = false; }, { passive: true });

    track.addEventListener('scroll', () => {
      if (lockedIdx !== null || scrollRaf !== null) return;
      scrollRaf = requestAnimationFrame(() => {
        scrollRaf = null;
        detectClosestSlide();
      });
    }, { passive: true });

    // Desktop click-and-drag scrolling while preserving card link clicks
    let isDragging = false;
    let dragMoved = false;
    let startX = 0;
    let startScrollLeft = 0;

    track.addEventListener('pointerdown', (e) => {
      if (e.pointerType !== 'mouse' || e.button !== 0) return;
      e.preventDefault();
      isDragging = true;
      dragMoved = false;
      lockedIdx = null;
      clearTimeout(lockTimer);
      startX = e.clientX;
      startScrollLeft = track.scrollLeft;
      track.classList.add('is-dragging');
    });

    window.addEventListener('pointermove', (e) => {
      if (!isDragging) return;
      const dx = e.clientX - startX;
      if (Math.abs(dx) > 6) dragMoved = true;
      if (dragMoved) {
        track.scrollLeft = startScrollLeft - dx;
      }
    }, { passive: true });

    const endDrag = () => {
      if (!isDragging) return;
      isDragging = false;
      track.classList.remove('is-dragging');
      if (dragMoved) {
        goToSlide(getClosestIdx());
        resetAutoplay();
      } else {
        detectClosestSlide();
      }
    };
    window.addEventListener('pointerup', endDrag);
    window.addEventListener('pointercancel', endDrag);

    track.addEventListener('click', (e) => {
      if (dragMoved) {
        e.preventDefault();
        e.stopPropagation();
        dragMoved = false;
      }
    }, true);

    updateUI(0);
    resetAutoplay();
  });

  /* 16. Scroll-Triggered Fade-In Reveals (IntersectionObserver) */
  const revealEls = [...$$('[data-reveal]')];
  if (revealEls.length) {
    if (reducedMotion || !('IntersectionObserver' in window)) {
      revealEls.forEach((el) => el.classList.add('is-visible'));
    } else {
      revealEls.forEach((el) => {
        const delay = parseInt(el.dataset.revealDelay || '0', 10);
        if (delay > 0) el.style.transitionDelay = `${delay}ms`;
        const rect = el.getBoundingClientRect();
        if (rect.top < window.innerHeight * 0.96) {
          el.classList.add('is-visible');
        }
      });

      document.documentElement.classList.add('js-reveal');

      const revealObserver = new IntersectionObserver((entries, obs) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible');
            obs.unobserve(entry.target);
          }
        });
      }, { rootMargin: '0px 0px -48px 0px', threshold: 0.08 });

      revealEls.forEach((el) => {
        if (!el.classList.contains('is-visible')) {
          revealObserver.observe(el);
        }
      });
    }
  }

  /* 17. Back-to-Top Floating Button */
  let backBtn = $('#backToTop');
  if (!backBtn && document.body && !document.body.classList.contains('inv-page')) {
    backBtn = document.createElement('button');
    backBtn.type = 'button';
    backBtn.className = 'back-top';
    backBtn.id = 'backToTop';
    backBtn.setAttribute('aria-label', 'Back to top');
    backBtn.textContent = '↑ Top';
    document.body.appendChild(backBtn);
  }
  if (backBtn) {
    const syncBackBtn = () => {
      backBtn.classList.toggle('is-visible', window.scrollY > 360);
    };
    syncBackBtn();
    window.addEventListener('scroll', syncBackBtn, { passive: true });
    backBtn.addEventListener('click', () => {
      window.scrollTo({ top: 0, behavior: reducedMotion ? 'auto' : 'smooth' });
    });
  }
})();
