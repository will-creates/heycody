(function() {
  /* ===== PRICING: EDIT PRICES HERE ONLY =====
     Every page reads from this list: services, booking form, invoice and payment.
     Keep them in steps of 100, because the 50% deposit is paid in $50 units on Selar. */
  const PRICING = {
    genreDesign: 300,
    genreTeaser: 600,
    brandFilm: 1800,
    customFrom: 3000,
    depositPercent: 50
  };
  /* ===== END PRICING ===== */

  const syncStaticPricing = () => {
    const money = (n) => Number(n).toLocaleString('en-US');
    const plans = { 'genre-design': 'genreDesign', 'genre-teaser': 'genreTeaser', 'brand-film': 'brandFilm' };
    $$('[data-price-of]').forEach((el) => { el.textContent = money(PRICING[el.dataset.priceOf]); });
    Object.entries(plans).forEach(([preset, key]) => {
      $$(`[data-preset="${preset}"]`).forEach((el) => { el.dataset.price = `$${money(PRICING[key])}`; });
    });
    const guide = $('#payTierGuide');
    if (guide) {
      const names = { genreDesign: 'Genre Design', genreTeaser: 'Genre Teaser', brandFilm: 'Brand Film' };
      guide.innerHTML = Object.keys(names).map((k) => {
        const due = PRICING[k] * PRICING.depositPercent / 100;
        return `<span>${names[k]}: $${money(due)} (${Math.ceil(due / 50)}×)</span>`;
      }).join('<span>·</span>');
    }
  };
  const $ = (s) => document.querySelector(s);
  const $$ = (s) => document.querySelectorAll(s);
  syncStaticPricing();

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

  /* 4. Rotating carousel. The pictures are listed in js/work.js */
  const orbitStage = $('#orbitStage');
  if (orbitStage && window.LOREBORN) {
    const nodes = window.LOREBORN.carousel.map((f) => {
      const el = document.createElement('div'), w = f.wide ? 272 : 180, h = f.wide ? 182 : 238;
      el.className = 'orbit-item';
      el.style.width = w + 'px';
      el.style.height = h + 'px';
      el.innerHTML = `<img alt="" decoding="async" loading="lazy" src="${f.image}" style="object-position:${f.focus || '50% 50%'}"/><span class="orbit-item-tag">${f.tag}</span>`;
      orbitStage.appendChild(el);
      return { el, w, h, z: 0 };
    });
    const center = orbitStage.querySelector('.orbit-center');
    let angle = 0.4, speed = 0.13, wanted = 0.13, last = 0, visible = false, raf = null;
    let box = orbitStage.getBoundingClientRect(), mx = 0, my = 0, tx = 0, ty = 0;
    new ResizeObserver(() => { box = orbitStage.getBoundingClientRect(); if (reducedMotion) draw(0); }).observe(orbitStage);
    if (isFinePointer && !reducedMotion) {
      orbitStage.addEventListener('pointerenter', () => { wanted = 0.04; });
      orbitStage.addEventListener('pointermove', (e) => { tx = e.clientX / innerWidth - 0.5; ty = e.clientY / innerHeight - 0.5; }, { passive: true });
      orbitStage.addEventListener('pointerleave', () => { wanted = 0.13; tx = ty = 0; });
    }
    function draw(ms) {
      raf = null;
      const dt = Math.min(0.05, (ms - last) / 1000 || 0); last = ms;
      const small = box.width < 720, ease = 1 - Math.exp(-dt * 4);
      const rx = small ? box.width * 0.42 : box.width / 2 - 156, ry = small ? box.height * 0.39 : Math.max(150, box.height / 2 - 150), size = small ? 0.5 : 1;
      speed += (wanted - speed) * ease; mx += (tx - mx) * ease; my += (ty - my) * ease;
      if (!reducedMotion) angle += speed * dt;
      nodes.forEach((n, i) => {
        const t = angle + (i / nodes.length) * Math.PI * 2, c = Math.cos(t), sn = Math.sin(t);
        const x = Math.sign(c) * Math.pow(Math.abs(c), 0.625) * rx, y = Math.sign(sn) * Math.pow(Math.abs(sn), 0.625) * ry;
        const near = (1 - c) * 0.5, sc = (0.8 + near * 0.22) * size, push = 14 + near * 26;
        const z = near > 0.52 ? 4 : 2;
        if (z !== n.z) { n.z = z; n.el.style.zIndex = z; }
        n.el.style.opacity = (0.5 + near * 0.5).toFixed(3);
        n.el.style.transform = `translate3d(${(x - n.w / 2 - mx * push).toFixed(2)}px,${(y - n.h / 2 - my * push).toFixed(2)}px,0) scale(${sc.toFixed(4)})`;
      });
      if (center) center.style.transform = `translate3d(${(mx * 12).toFixed(2)}px,${(my * 10).toFixed(2)}px,0)`;
      if (visible && !document.hidden && !reducedMotion) raf = requestAnimationFrame(draw);
    }
    const wake = () => { if (visible && !raf) { last = performance.now(); raf = requestAnimationFrame(draw); } };
    new IntersectionObserver(([e]) => { visible = e.isIntersecting; wake(); }).observe(orbitStage);
    document.addEventListener('visibilitychange', wake);
    draw(performance.now());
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
        plan: (fd.get('plan') || 'brand-film').toString().trim().toLowerCase(),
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
        `Brand and product: ${leadData.brand}`,
        `Launch date: ${leadData.launch_date || 'Flexible'}`,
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

  /* 6b. Custom Scope Quotation Modal (Card 04 on offers.html) */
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
        'CUSTOM QUOTE REQUEST',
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

  /* 7. Edge light that follows the mouse */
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
      'genre-design': {
        split: PRICING.depositPercent / 100,
        scope: '01 / Genre Design',
        turnaround: '3 to 5 days',
        items: [{ title: '01 / Genre Design', desc: '3 to 5 finished images that put the product in its genre: key art, posters or social posts, sized for site, shop and socials, 2 rounds of changes', qty: 1, rate: PRICING.genreDesign }]
      },
      'genre-teaser': {
        split: PRICING.depositPercent / 100,
        scope: '02 / Genre Teaser',
        turnaround: '5 to 7 days',
        items: [{ title: '01 / Genre Teaser', desc: 'A 20 to 40 second film of the product in its world, style frames approved first, sound and music, wide and vertical versions, 2 rounds of changes', qty: 1, rate: PRICING.genreTeaser }]
      },
      'brand-film': {
        split: PRICING.depositPercent / 100,
        scope: '03 / Brand Film',
        turnaround: '10 to 14 days',
        items: [{ title: '01 / Brand Film', desc: 'A 60 to 75 second film with a story, the world designed and approved first, edit, grade and sound design, vertical cutdowns, 2 rounds of changes', qty: 1, rate: PRICING.brandFilm }]
      }
    };

    // links you have already sent keep working: older names open the matching service,
    // and an old World Build link opens as a custom scope with its own title and price
    const planAliases = {
      'genre-design': 'genre-design', 'stills': 'genre-design',
      'genre-teaser': 'genre-teaser', 'genre-reveal': 'genre-teaser', 'mood-piece': 'genre-teaser',
      'brand-film': 'brand-film', 'narrative-brand-film': 'brand-film',
      'world-build': 'custom-world-scope', 'custom-world-scope': 'custom-world-scope', 'custom': 'custom-world-scope'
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
      const cleanTitle = (title || 'Custom Scope').trim();
      const rawAmount = Math.max(100, num(total) || PRICING.customFrom);
      const roundedAmount = Math.round(rawAmount / 100) * 100 || PRICING.customFrom;
      const cleanTimeline = (timeline || '14–21 days · 2 revision rounds').trim();
      const cleanDesc = (desc || 'Custom deliverables agreed on a call, with commercial rights').trim();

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
          title: customTitleIn?.value || 'Custom Scope',
          desc: customDescIn?.value || 'Campaign scope, several films or a full world, agreed on a call, with commercial rights',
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
      applyPreset('brand-film');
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
      const subject = (formData.get('subject') || 'What would mine be?').toString();
      const body = [
        'WHAT WOULD MINE BE?',
        '',
        `Name: ${(formData.get('name') || '').toString().trim()}`,
        `Email: ${(formData.get('email') || '').toString().trim()}`,
        `Product: ${(formData.get('product') || '').toString().trim()}`,
        `What I’d like: ${(formData.get('want') || '').toString()}`,
        `Site or shop: ${(formData.get('link') || '').toString().trim() || 'Not given'}`,
        `Launch date: ${(formData.get('launch_date') || '').toString().trim() || 'Flexible'}`,
        '',
        'The one thing it does better than anything else:',
        (formData.get('message') || '').toString().trim()
      ].join('\n');
      if (contactStatus) {
        contactStatus.style.color = '';
        contactStatus.textContent = 'Your email app should open with this written. If it doesn’t, write to hello@loreborn.xyz.';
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

  /* Film player: opens the Vimeo film over the page instead of leaving it */
  const film = $('#film');
  if (film && film.showModal) {
    const box = film.querySelector('.film-box');
    const stop = () => { box.innerHTML = ''; document.documentElement.style.overflow = ''; };
    document.addEventListener('click', (e) => {
      const a = e.target.closest('[data-vimeo]');
      if (!a || e.metaKey || e.ctrlKey) return;
      e.preventDefault();
      box.innerHTML = `<p class="film-wait"><span>Loading the film. If it doesn’t start, <a href="${a.href}" target="_blank" rel="noopener noreferrer">open it on Vimeo</a>.</span></p><iframe allow="autoplay; fullscreen; picture-in-picture" allowfullscreen title="${a.dataset.title} film" src="https://player.vimeo.com/video/${a.dataset.vimeo}?autoplay=1&title=0&byline=0&portrait=0&dnt=1"></iframe>`;
      const bgm = $('#bgm'); if (bgm && !bgm.paused) $('#soundBtn').click();
      box.classList.remove('ready'); film.showModal(); document.documentElement.style.overflow = 'hidden';
    });
    film.addEventListener('click', (e) => { if (e.target === film || e.target.closest('.film-close')) film.close(); });
    film.addEventListener('close', stop);
    // Vimeo says hello when its player is ready; until then the box stays dark
    addEventListener('message', (e) => { if (e.origin === 'https://player.vimeo.com') box.classList.add('ready'); });
  }

  /* Films that play in place, on the work page */
  $$('[data-play]').forEach((b) => b.addEventListener('click', () => {
    const bgm = $('#bgm'); if (bgm && !bgm.paused) $('#soundBtn').click();
    b.parentElement.innerHTML = `<iframe allow="autoplay; fullscreen; picture-in-picture" allowfullscreen title="${b.dataset.title} film" src="https://player.vimeo.com/video/${b.dataset.play}?autoplay=1&title=0&byline=0&portrait=0&dnt=1"></iframe>`;
  }));

  /* Smooth scrolling for mouse and trackpad. Phones keep their own. */
  if (window.Lenis && !reducedMotion && isFinePointer && !document.body.classList.contains('inv-page')) {
    const lenis = window.__lenis = new window.Lenis({ lerp: 0.11, wheelMultiplier: 1, anchors: true, prevent: (n) => n.closest?.('.modal, .film, .mnav, textarea') });
    const tick = (ms) => { lenis.raf(ms); requestAnimationFrame(tick); };
    requestAnimationFrame(tick);
  }

  /* 16. Sections fade up as you scroll to them, one piece after another */
  const fadeGroups = '.steps, .faq-list, .concepts, .case-row, .case-grid, .about-card, .about-rows';
  $$(fadeGroups).forEach((group) => {
    // the pieces fade one by one, so the box around them should not fade as well
    if (!group.matches('.about-card')) group.removeAttribute('data-reveal');
    const parts = group.matches('.about-card') ? [group.querySelector('.about-portrait'), ...group.querySelectorAll('.about-body > :not(.about-rows)')] : group.children;
    [...parts].forEach((el) => el?.setAttribute('data-reveal', ''));
  });
  $$('.orbit-stage, .after, .showcase, .contact-panel, footer .footer-inner').forEach((el) => el.setAttribute('data-reveal', ''));

  const fadeEls = [...$$('[data-reveal]')];
  const showNow = (el) => { el.style.transitionDelay = ''; el.classList.add('is-visible'); };
  if (reducedMotion || !('IntersectionObserver' in window)) {
    fadeEls.forEach(showNow);
  } else if (fadeEls.length) {
    // whatever is already on screen when the page opens stays put
    fadeEls.forEach((el) => { if (el.getBoundingClientRect().top < window.innerHeight * 0.92) showNow(el); });
    document.documentElement.classList.add('js-reveal');
    const reveal = (list) => list.forEach((el, n) => {
      el.style.transitionDelay = `${Math.min(n, 5) * 90}ms`;
      el.classList.add('is-visible');
      // hand the element back afterwards, so its hover effects are not delayed
      setTimeout(() => { el.style.transitionDelay = ''; el.removeAttribute('data-reveal'); }, 1200 + Math.min(n, 5) * 90);
    });
    const watcher = new IntersectionObserver((entries) => {
      const arrived = entries.filter((e) => e.isIntersecting).map((e) => e.target);
      arrived.forEach((el) => watcher.unobserve(el));
      reveal(arrived);
    }, { rootMargin: '0px 0px -13% 0px' });
    fadeEls.filter((el) => !el.classList.contains('is-visible')).forEach((el) => watcher.observe(el));
    // nothing may stay hidden at the very end of the page
    window.addEventListener('scroll', () => {
      if (window.innerHeight + window.scrollY < document.documentElement.scrollHeight - 40) return;
      const rest = fadeEls.filter((el) => !el.classList.contains('is-visible') && el.getBoundingClientRect().top < window.innerHeight);
      rest.forEach((el) => watcher.unobserve(el)); reveal(rest);
    }, { passive: true });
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
