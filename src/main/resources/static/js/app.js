// Simple SPA interactions for the Store welcome page
(function() {
  function qs(sel, ctx) { return (ctx || document).querySelector(sel); }
  function qsa(sel, ctx) { return Array.from((ctx || document).querySelectorAll(sel)); }

  function updateGreeting(name) {
    const heading = qs('h1[data-greeting]');
    if (!heading) return;
    const safe = (name || 'World').trim();
    heading.textContent = `Welcome, ${safe || 'World'}!`;
  }

  function updateURL(name) {
    try {
      const url = new URL(window.location.href);
      if (name && name.trim()) url.searchParams.set('name', name.trim());
      else url.searchParams.delete('name');
      window.history.replaceState({}, '', `${url.pathname}${url.search}${url.hash}`);
    } catch (e) { /* no-op */ }
  }

  // Routing helpers for pretty path navigation without reload
  function computeGreetingBasePath() {
    const path = window.location.pathname;
    const idx = path.indexOf('/greeting');
    if (idx !== -1) return path.substring(0, idx) + '/greeting';
    return '/greeting';
  }

  function pathForFeature(id) {
    const base = computeGreetingBasePath();
    return id ? `${base}/feature/${encodeURIComponent(id)}` : base;
  }

  function parseFeatureFromPath() {
    const m = window.location.pathname.match(/\/greeting(?:\/feature\/([^/]+))?$/);
    return m && m[1] ? decodeURIComponent(m[1]) : null;
  }

  function selectFeature(card, opts) {
    opts = opts || {};
    if (!card) return;
    const id = card.getAttribute('data-feature');
    const title = card.getAttribute('data-title') || 'Feature';
    const desc = card.getAttribute('data-desc') || '';

    // Update detail panel
    const titleEl = qs('[data-feature-title]');
    const descEl = qs('[data-feature-desc]');
    if (titleEl) titleEl.textContent = title;
    if (descEl) descEl.textContent = desc;

    // Active state & ARIA
    qsa('.feature').forEach(el => {
      el.classList.toggle('active', el === card);
      el.setAttribute('aria-pressed', el === card ? 'true' : 'false');
    });

    // Push a pretty path (/greeting/feature/{id}) without reloading
    if (!opts.skipPush) {
      try {
        const url = new URL(window.location.href);
        const newPath = pathForFeature(id) + url.search; // preserve query (e.g., name)
        window.history.pushState({ selectedFeature: id }, '', newPath);
      } catch (_) { /* no-op */ }
    }

    // Ensure detail is visible
    const detail = qs('#feature-detail');
    if (detail) {
      detail.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }
  }

  document.addEventListener('DOMContentLoaded', function() {
    const form = qs('.g-form');
    const input = qs('.g-form input[name="name"]');
    const features = qs('#features');
    const headNav = qs('.head-nav');
    const carousel = qs('#featured-carousel');
    const prevBtn = qs('.featured .carousel-btn.prev');
    const nextBtn = qs('.featured .carousel-btn.next');
    const modal = qs('#product-modal');
    const pm = {
      media: qs('#pm-media'),
      title: qs('#pm-title'),
      desc: qs('#pm-desc'),
      price: qs('#pm-price'),
      sku: qs('#pm-sku'),
      add: qs('#pm-add')
    };
    let lastFocus = null;

    // Featured products carousel controls
    function updateCarouselButtons() {
      if (!carousel) return;
      const maxScroll = carousel.scrollWidth - carousel.clientWidth;
      const atStart = carousel.scrollLeft <= 1;
      const atEnd = carousel.scrollLeft >= maxScroll - 1;
      if (prevBtn) prevBtn.disabled = atStart;
      if (nextBtn) nextBtn.disabled = atEnd;
    }

    function scrollCarouselBy(dir) {
      if (!carousel) return;
      const amount = Math.max(200, Math.round(carousel.clientWidth * 0.9));
      carousel.scrollBy({ left: dir * amount, behavior: 'smooth' });
      updateCarouselButtons();
    }

    // Modal close handlers and Add to cart behavior
    if (modal) {
      modal.addEventListener('click', function(e) {
        if (e.target.matches('[data-close]')) {
          e.preventDefault();
          closeProductModal();
        }
      });
      document.addEventListener('keydown', function(e) {
        if (e.key === 'Escape' && modal.classList.contains('open')) {
          e.preventDefault();
          closeProductModal();
        }
      });
      if (pm.add) {
        pm.add.addEventListener('click', function() {
          // Simple optimistic feedback for now
          pm.add.disabled = true;
          pm.add.textContent = 'Added';
          setTimeout(() => {
            pm.add.disabled = false;
            pm.add.textContent = 'Add to cart';
            closeProductModal();
          }, 1200);
        });
      }
    }

    function openProductModal(data) {
      if (!modal) return;
      if (pm.media) pm.media.textContent = data.emoji || '🛒';
      if (pm.title) pm.title.textContent = data.title || 'Product';
      if (pm.desc) pm.desc.textContent = data.desc || '';
      if (pm.price) pm.price.textContent = data.price || '';
      if (pm.sku) pm.sku.textContent = data.sku || '';
      if (pm.add) { pm.add.disabled = false; pm.add.textContent = 'Add to cart'; pm.add.setAttribute('data-sku', data.sku || ''); }
      lastFocus = document.activeElement;
      document.body.classList.add('modal-open');
      modal.classList.add('open');
      modal.setAttribute('aria-hidden', 'false');
      const closeBtn = qs('.modal-close', modal);
      if (closeBtn) closeBtn.focus();
    }

    function closeProductModal() {
      if (!modal) return;
      modal.classList.remove('open');
      modal.setAttribute('aria-hidden', 'true');
      document.body.classList.remove('modal-open');
      if (lastFocus) { try { lastFocus.focus(); } catch(_) {} }
    }

    if (carousel) {
      // Open product details modal when clicking a card
      carousel.addEventListener('click', function(e) {
        const card = e.target.closest('.product-card');
        if (!card || !carousel.contains(card)) return;
        e.preventDefault();
        openProductModal({
          sku: card.getAttribute('data-sku') || '',
          title: card.getAttribute('data-title') || card.querySelector('.product-title')?.textContent || 'Product',
          price: card.getAttribute('data-price') || card.querySelector('.price')?.textContent || '',
          emoji: card.getAttribute('data-emoji') || card.querySelector('.product-media')?.textContent || '🛒',
          desc: card.getAttribute('data-desc') || ''
        });
      });

      // Buttons
      if (prevBtn) prevBtn.addEventListener('click', function() { scrollCarouselBy(-1); });
      if (nextBtn) nextBtn.addEventListener('click', function() { scrollCarouselBy(1); });

      // Keyboard navigation on carousel
      carousel.addEventListener('keydown', function(e) {
        if (e.key === 'ArrowLeft') { e.preventDefault(); scrollCarouselBy(-1); }
        if (e.key === 'ArrowRight') { e.preventDefault(); scrollCarouselBy(1); }
        if (e.key === 'Home') { e.preventDefault(); carousel.scrollTo({ left: 0, behavior: 'smooth' }); }
        if (e.key === 'End') { e.preventDefault(); carousel.scrollTo({ left: carousel.scrollWidth, behavior: 'smooth' }); }
      });

      // Update buttons on scroll/resize
      carousel.addEventListener('scroll', updateCarouselButtons, { passive: true });
      window.addEventListener('resize', updateCarouselButtons);
      // Initial state
      updateCarouselButtons();
    }

    // Hydrate: ensure heading matches input value
    if (input) updateGreeting(input.value);

    if (form) {
      form.addEventListener('submit', function(e) {
        e.preventDefault();
        const name = input ? input.value : '';
        updateGreeting(name);
        updateURL(name);
      });
    }

    // Header category navigation: set active and scroll to features
    if (headNav) {
      headNav.addEventListener('click', function(e) {
        const item = e.target.closest('.nav-item');
        if (!item || !headNav.contains(item)) return;
        e.preventDefault();
        qsa('.head-nav .nav-item').forEach(a => a.classList.toggle('active', a === item));
        const grid = qs('#features');
        if (grid) grid.scrollIntoView({ behavior: 'smooth', block: 'start' });
      });
    }

    // Smooth scroll for in-page anchors
    document.body.addEventListener('click', function(e) {
      const a = e.target.closest('a[href^="#"]');
      if (!a) return;
      const id = a.getAttribute('href');
      if (id.length > 1) {
        e.preventDefault();
        const el = qs(id);
        if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    });

    // Feature card interactions (click and keyboard)
    if (features) {
      features.addEventListener('click', function(e) {
        const card = e.target.closest('.feature');
        if (!card || !features.contains(card)) return;
        // No navigation; just update detail
        e.preventDefault();
        selectFeature(card);
      });

      features.addEventListener('keydown', function(e) {
        const target = e.target.closest('.feature');
        if (!target || !features.contains(target)) return;
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          selectFeature(target);
        }
      });
    }

    // Initialize selection from pretty path (/greeting/feature/{id}) or server-provided data attribute
    try {
      const fromPath = parseFeatureFromPath();
      const preselected = features ? features.getAttribute('data-selected-feature') : null;
      const initial = fromPath || preselected;
      if (initial) {
        const card = qs(`.feature[data-feature="${CSS.escape(initial)}"]`);
        if (card) selectFeature(card, { skipPush: true });
      }
    } catch (_) { /* no-op */ }
  });

  // Handle back/forward navigation by updating the UI without reload
  window.addEventListener('popstate', function(e) {
    const id = (e.state && e.state.selectedFeature) || parseFeatureFromPath();
    const card = id ? qs(`.feature[data-feature="${CSS.escape(id)}"]`) : null;
    if (card) {
      selectFeature(card, { skipPush: true });
    } else {
      // Clear selection and reset detail panel
      qsa('.feature').forEach(el => {
        el.classList.remove('active');
        el.setAttribute('aria-pressed', 'false');
      });
      const titleEl = qs('[data-feature-title]');
      const descEl = qs('[data-feature-desc]');
      if (titleEl) titleEl.textContent = 'Explore features';
      if (descEl) descEl.textContent = 'Select a feature to learn more.';
    }
  });
})();
