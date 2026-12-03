(() => {
  const catalog = window.BTF_CATALOG;
  if (!catalog || !Array.isArray(catalog.videos)) return;

  const videos = catalog.videos;
  const pageMode = document.body.dataset.page || 'home';

  const CATEGORY_META = [
    {
      name: 'Wedding & Celebrations',
      desc: 'Short films, Haldi & Sangeet highlights, Engagement reels, and family milestone celebrations.',
      sampleId: '1OzHaOYSc9qxHjtnddZ2XTelL0mo9QSCg',
    },
    {
      name: 'Vertical Reels',
      desc: 'High-retention 9:16 social edits crafted for crisp mobile storytelling and beat-synced pacing.',
      sampleId: '1_UXQPJunZEc1ZfeuVJayYPxUbhQ3l6px',
    },
    {
      name: 'Cinema & Highlights',
      desc: 'Widescreen 21:9 & 16:9 event highlights, festival edits, and editorial cinema cuts.',
      sampleId: '1m8oxK9B33bvyT-CfiAKQNN8AtGesw3GW',
    },
    {
      name: 'Commercial & Brand',
      desc: 'Automotive launches, retail shop promos, and kinetic brand storytelling.',
      sampleId: '1gOCSC12vMiVVajNSRd3tWCHVHLbiFV-B',
    },
    {
      name: 'Pre-Wedding & Travel',
      desc: 'Udaipur architectural demo reels and intimate couple cinema.',
      sampleId: '1B_qy11WZcjguSTpRRWFC5H3BXD-zoQnm',
    },
    {
      name: 'All',
      label: 'All Productions',
      desc: 'Screen every single film, highlight, commercial cut, and vertical reel in one place.',
      sampleId: '1-QGLOGwQozFWnt0vyuGXiM4yFbWDXsY7',
    },
  ];

  const featuredOrder = [
    '1-QGLOGwQozFWnt0vyuGXiM4yFbWDXsY7', // Short Film — Final Master
    '1B_qy11WZcjguSTpRRWFC5H3BXD-zoQnm', // Udaipur — Destination Demo Reel
    '1cGd5zuSzPeD6R6DGg2cP97cmnHxK9p8O', // Vinay & Rajvi — Celebration Highlight
    '1OzHaOYSc9qxHjtnddZ2XTelL0mo9QSCg', // Saurabh — Wedding Highlight
    '1BMkdjV03I2Dm1zX2qPpNTuxHzkGtAX2c', // Divya & Ankit — Baby Shower Highlight
    '1gOCSC12vMiVVajNSRd3tWCHVHLbiFV-B', // Kia Automotive Showcase — Master
  ];

  const featuredVideos = videos
    .filter((v) => v.featured)
    .sort((a, b) => {
      const ia = featuredOrder.indexOf(a.id);
      const ib = featuredOrder.indexOf(b.id);
      return (ia === -1 ? 99 : ia) - (ib === -1 ? 99 : ib);
    })
    .slice(0, 6);

  const heroDeck = featuredVideos.slice(0, 4);

  const state = {
    category: 'All',
    format: 'all',
    search: '',
    sort: 'curated',
    view: 'grid',
    filtered: [...videos],
    activeHeroIndex: 0,
    modalPlaylist: [...videos],
    modalIndexInFiltered: 0,
  };

  // Shared helpers
  function pad(n, width = 2) {
    return String(n).padStart(width, '0');
  }

  function formatSize(mb) {
    if (!mb) return 'HD';
    return mb >= 1024 ? `${(mb / 1024).toFixed(2)} GB` : `${mb} MB`;
  }

  function escapeHtml(str) {
    return String(str)
      .replaceAll('&', '&amp;')
      .replaceAll('<', '&lt;')
      .replaceAll('>', '&gt;')
      .replaceAll('"', '&quot;')
      .replaceAll("'", '&#39;');
  }

  function attachThumbFallback(img, video) {
    if (!img || !video) return;
    let stage = 0;
    img.addEventListener('error', () => {
      stage += 1;
      if (stage === 1) {
        img.src = `https://lh3.googleusercontent.com/d/${video.id}=w800`;
      } else {
        const parent = img.parentElement;
        if (parent && !parent.querySelector('.thumb-fallback')) {
          const fb = document.createElement('div');
          fb.className = 'thumb-fallback';
          fb.textContent = `${video.title}\n(${video.aspect})`;
          parent.appendChild(fb);
        }
        img.style.opacity = '0';
      }
    });
  }

  // Live SMPTE Scroll Timecode (both pages)
  const smpteClock = document.getElementById('smpteClock');
  const scrollProgress = document.getElementById('scrollProgress');
  function updateTimecode() {
    if (!smpteClock || !scrollProgress) return;
    const doc = document.documentElement;
    const maxScroll = Math.max(1, doc.scrollHeight - window.innerHeight);
    const ratio = Math.min(1, Math.max(0, window.scrollY / maxScroll));
    scrollProgress.style.width = `${(ratio * 100).toFixed(1)}%`;

    const totalFrames = Math.round(ratio * 24 * videos.length);
    const ff = totalFrames % 24;
    const totalSec = Math.floor(totalFrames / 24);
    const ss = totalSec % 60;
    const mm = Math.floor(totalSec / 60) % 60;
    smpteClock.textContent = `01:${pad(mm)}:${pad(ss)}:${pad(ff)}`;
  }
  window.addEventListener('scroll', updateTimecode, { passive: true });
  updateTimecode();

  // Shared Screening Room Modal
  const dialog = document.getElementById('screeningDialog');
  const dialogStage = document.getElementById('dialogStage');
  const iframeLoader = document.getElementById('iframeLoader');
  const screeningIframe = document.getElementById('screeningIframe');
  const modalIndex = document.getElementById('modalIndex');
  const modalTitle = document.getElementById('modalTitle');
  const modalFilename = document.getElementById('modalFilename');
  const modalDriveLink = document.getElementById('modalDriveLink');
  const modalMeta = document.getElementById('modalMeta');
  const closeDialogBtn = document.getElementById('closeDialogBtn');
  const prevVideoBtn = document.getElementById('prevVideoBtn');
  const nextVideoBtn = document.getElementById('nextVideoBtn');

  function openVideoModal(video, playlistOverride = null) {
    if (!video || !dialog) return;
    const list = playlistOverride || (pageMode === 'archive' ? state.filtered : featuredVideos);
    let idx = list.findIndex((x) => x.id === video.id);
    if (idx === -1) {
      state.modalPlaylist = videos;
      idx = Math.max(0, videos.findIndex((x) => x.id === video.id));
    } else {
      state.modalPlaylist = list;
    }
    state.modalIndexInFiltered = idx;
    loadModalVideo(state.modalPlaylist[state.modalIndexInFiltered]);

    if (!dialog.open) {
      dialog.showModal();
    }
  }

  function loadModalVideo(video) {
    if (!video) return;
    const list = state.modalPlaylist;
    const pos = state.modalIndexInFiltered + 1;
    modalIndex.textContent = `#${pad(video.index, 3)} · ${pos} of ${list.length}`;
    modalTitle.textContent = video.title;
    modalFilename.textContent = `${video.filename} · ${video.category}`;
    modalDriveLink.href = video.driveUrl;
    dialogStage.dataset.orientation = video.orientation;

    modalMeta.innerHTML = [
      video.category,
      `${video.aspect} (${video.orientation})`,
      formatSize(video.sizeMB),
      ...video.tags.filter((t) => !t.includes('16') && !t.includes('21')),
    ]
      .map((label) => `<span class="mono-tag">${escapeHtml(label)}</span>`)
      .join('');

    iframeLoader.classList.remove('is-hidden');
    screeningIframe.src = video.previewUrl;
    prevVideoBtn.disabled = list.length <= 1;
    nextVideoBtn.disabled = list.length <= 1;
  }

  function stepModal(delta) {
    const list = state.modalPlaylist;
    if (!list.length) return;
    state.modalIndexInFiltered = (state.modalIndexInFiltered + delta + list.length) % list.length;
    loadModalVideo(list[state.modalIndexInFiltered]);
  }

  function closeModal() {
    if (dialog && dialog.open) {
      dialog.close();
    }
    if (screeningIframe) screeningIframe.src = 'about:blank';
  }

  if (dialog) {
    screeningIframe.addEventListener('load', () => {
      if (screeningIframe.src && screeningIframe.src !== 'about:blank') {
        iframeLoader.classList.add('is-hidden');
      }
    });
    closeDialogBtn.addEventListener('click', closeModal);
    prevVideoBtn.addEventListener('click', () => stepModal(-1));
    nextVideoBtn.addEventListener('click', () => stepModal(1));
    dialog.addEventListener('click', (e) => {
      if (e.target === dialog) closeModal();
    });
    dialog.addEventListener('close', () => {
      screeningIframe.src = 'about:blank';
    });
    document.addEventListener('keydown', (e) => {
      if (!dialog.open) return;
      if (e.key === 'ArrowLeft') {
        e.preventDefault();
        stepModal(-1);
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        stepModal(1);
      }
    });
  }

  // ========================
  // HOME PAGE INITIALIZATION
  // ========================
  function initHomePage() {
    const navTotalCount = document.getElementById('navTotalCount');
    const statTotal = document.getElementById('statTotal');
    const statLandscape = document.getElementById('statLandscape');
    const statPortrait = document.getElementById('statPortrait');
    const statCollections = document.getElementById('statCollections');

    const landscapeCount = videos.filter((v) => v.orientation === 'landscape').length;
    const portraitCount = videos.filter((v) => v.orientation === 'portrait').length;
    const categoryCount = new Set(videos.map((v) => v.category)).size;

    if (navTotalCount) navTotalCount.textContent = videos.length;
    if (statTotal) statTotal.textContent = videos.length;
    if (statLandscape) statLandscape.textContent = landscapeCount;
    if (statPortrait) statPortrait.textContent = portraitCount;
    if (statCollections) statCollections.textContent = categoryCount;

    // Hero Deck
    const heroThumb = document.getElementById('heroThumb');
    const heroBadge = document.getElementById('heroBadge');
    const heroMetaTag = document.getElementById('heroMetaTag');
    const heroCategory = document.getElementById('heroCategory');
    const heroTitle = document.getElementById('heroTitle');
    const heroSubtitle = document.getElementById('heroSubtitle');
    const heroPlayBtn = document.getElementById('heroPlayBtn');
    const heroMonitorPlay = document.getElementById('heroMonitorPlay');
    const heroDeckTabs = document.getElementById('heroDeckTabs');

    function renderHero(index) {
      state.activeHeroIndex = index;
      const v = heroDeck[index];
      if (!v) return;
      heroThumb.src = v.thumb || '';
      heroThumb.alt = v.title;
      heroBadge.textContent = v.badge || v.category;
      heroMetaTag.textContent = `${v.aspect} · ${formatSize(v.sizeMB)}`;
      heroCategory.textContent = v.category;
      heroTitle.textContent = v.title;
      heroSubtitle.textContent = v.subtitle;

      heroDeckTabs.querySelectorAll('.deck-tab').forEach((btn, idx) => {
        const active = idx === index;
        btn.classList.toggle('is-active', active);
        btn.setAttribute('aria-selected', String(active));
      });
    }

    if (heroDeckTabs && heroDeck.length) {
      attachThumbFallback(heroThumb, heroDeck[0]);
      heroDeckTabs.innerHTML = heroDeck
        .map(
          (v, i) => `
        <button type="button" class="deck-tab${i === 0 ? ' is-active' : ''}" role="tab" aria-selected="${i === 0}" data-hero-idx="${i}">
          <small>REEL 0${i + 1} · ${escapeHtml(v.aspect)}</small>
          <span>${escapeHtml(v.title)}</span>
        </button>`
        )
        .join('');

      heroDeckTabs.addEventListener('click', (e) => {
        const btn = e.target.closest('.deck-tab');
        if (!btn) return;
        renderHero(Number(btn.dataset.heroIdx));
      });
      heroPlayBtn.addEventListener('click', () => openVideoModal(heroDeck[0], featuredVideos));
      heroMonitorPlay.addEventListener('click', () => openVideoModal(heroDeck[state.activeHeroIndex], featuredVideos));
      renderHero(0);
    }

    // 6 Best Selected Works
    const featuredGrid = document.getElementById('featuredGrid');
    if (featuredGrid) {
      featuredGrid.innerHTML = featuredVideos
        .map(
          (v) => `
        <article class="feat-card" tabindex="0" data-video-id="${v.id}" aria-label="Play ${escapeHtml(v.title)}">
          <div class="feat-media" data-orientation="${v.orientation}">
            ${v.orientation === 'portrait' ? `<img class="feat-media-bg" src="${v.thumb}" alt="" loading="lazy" decoding="async" aria-hidden="true" />` : ''}
            <img class="feat-media-fg" src="${v.thumb}" alt="${escapeHtml(v.title)}" loading="lazy" decoding="async" />
            <span class="card-play-badge" aria-hidden="true">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor"><path d="M8 5v14l11-7z"/></svg>
            </span>
          </div>
          <div class="feat-body">
            <div class="card-topline">
              <span>${escapeHtml(v.badge || v.category)}</span>
              <span>${escapeHtml(v.aspect)} · ${formatSize(v.sizeMB)}</span>
            </div>
            <h3>${escapeHtml(v.title)}</h3>
            <p>${escapeHtml(v.subtitle)}</p>
          </div>
        </article>`
        )
        .join('');

      featuredGrid.querySelectorAll('.feat-card').forEach((card) => {
        const vid = videos.find((x) => x.id === card.dataset.videoId);
        card.querySelectorAll('img').forEach((img) => attachThumbFallback(img, vid));
        card.addEventListener('click', () => openVideoModal(vid, featuredVideos));
        card.addEventListener('keydown', (e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            openVideoModal(vid, featuredVideos);
          }
        });
      });
    }

    // Category Showcase Cards -> Link to archive.html?category=...
    const categoryCards = document.getElementById('categoryCards');
    if (categoryCards) {
      categoryCards.innerHTML = CATEGORY_META.map((meta) => {
        const count = meta.name === 'All' ? videos.length : videos.filter((v) => v.category === meta.name).length;
        const sample = videos.find((v) => v.id === meta.sampleId) || videos[0];
        const href = `archive.html?category=${encodeURIComponent(meta.name)}`;
        const title = meta.label || meta.name;
        return `
          <a class="cat-card" href="${href}">
            ${sample && sample.thumb ? `<img class="cat-card-bg" src="${sample.thumb}" alt="" loading="lazy" decoding="async" aria-hidden="true" />` : ''}
            <div class="cat-card-scrim" aria-hidden="true"></div>
            <div class="cat-card-content">
              <div class="cat-card-top">
                <span class="mono-tag">${count} CUTS</span>
                <span class="mono-tag">CATEGORY &nearr;</span>
              </div>
              <h3>${escapeHtml(title)}</h3>
              <p>${escapeHtml(meta.desc)}</p>
              <span class="cat-card-cta">Open ${escapeHtml(title)} &rarr;</span>
            </div>
          </a>`;
      }).join('');
    }

    // Journey Play Buttons
    document.querySelectorAll('.journey-play-btn[data-play-id]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const vid = videos.find((v) => v.id === btn.dataset.playId);
        if (vid) openVideoModal(vid, videos);
      });
    });

    // Booking Form
    const bookingForm = document.getElementById('bookingForm');
    const sendEmailBtn = document.getElementById('sendEmailBtn');
    const formFeedback = document.getElementById('formFeedback');
    if (bookingForm) {
      const buildBrief = () => {
        const fd = new FormData(bookingForm);
        return [
          'BEYOND THE FRAME — EDITING BRIEF',
          `Client / Studio: ${fd.get('name') || 'Not specified'}`,
          `Contact: ${fd.get('email') || 'Not specified'}`,
          `Category: ${fd.get('category')}`,
          `Aspect Ratio: ${fd.get('aspect')}`,
          `Notes: ${fd.get('notes') || 'Project inquiry'}`,
        ].join('\n');
      };

      bookingForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        const brief = buildBrief();
        try {
          await navigator.clipboard.writeText(brief);
          formFeedback.textContent = 'Brief copied to clipboard — ready to paste into email or WhatsApp.';
        } catch {
          formFeedback.textContent = 'Brief prepared! Send your inquiry to creative.beyondtheframe@gmail.com.';
        }
      });

      if (sendEmailBtn) {
        sendEmailBtn.addEventListener('click', () => {
          const fd = new FormData(bookingForm);
          const subject = encodeURIComponent(`Editing Inquiry — ${fd.get('category') || 'Beyond The Frame'}`);
          const body = encodeURIComponent(buildBrief());
          window.location.href = `mailto:creative.beyondtheframe@gmail.com?subject=${subject}&body=${body}`;
        });
      }
    }

    // Client Reviews Carousel
    const reviewsSection = document.getElementById('reviews');
    const reviewsTrack = document.getElementById('reviewsTrack');
    const reviewsDots = document.getElementById('reviewsDots');
    const reviewsPrevBtn = document.getElementById('reviewsPrevBtn');
    const reviewsNextBtn = document.getElementById('reviewsNextBtn');

    if (reviewsTrack && reviewsDots) {
      const cards = Array.from(reviewsTrack.querySelectorAll('.review-card'));
      let currentSlide = 0;
      let autoTimer = null;

      const getPerView = () => {
        if (window.innerWidth <= 680) return 1;
        if (window.innerWidth <= 1024) return 2;
        return 3;
      };

      const getMaxIndex = () => Math.max(0, cards.length - getPerView());

      function renderDots() {
        const totalPositions = getMaxIndex() + 1;
        reviewsDots.innerHTML = Array.from({ length: totalPositions }, (_, idx) => {
          const active = idx === currentSlide;
          return `<button type="button" class="review-dot${active ? ' is-active' : ''}" role="tab" aria-selected="${active}" aria-label="Review slide ${idx + 1}" data-slide="${idx}"></button>`;
        }).join('');
      }

      function goToSlide(idx) {
        const maxIdx = getMaxIndex();
        if (maxIdx === 0) {
          currentSlide = 0;
        } else {
          currentSlide = ((idx % (maxIdx + 1)) + (maxIdx + 1)) % (maxIdx + 1);
        }
        const firstCard = cards[0];
        const gap = parseFloat(getComputedStyle(reviewsTrack).gap || '18');
        const stepPx = firstCard ? firstCard.getBoundingClientRect().width + gap : 0;
        reviewsTrack.style.transform = `translate3d(-${(currentSlide * stepPx).toFixed(2)}px, 0, 0)`;

        reviewsDots.querySelectorAll('.review-dot').forEach((dot, dIdx) => {
          const active = dIdx === currentSlide;
          dot.classList.toggle('is-active', active);
          dot.setAttribute('aria-selected', String(active));
        });
      }

      function startAuto() {
        if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
        stopAuto();
        autoTimer = window.setInterval(() => goToSlide(currentSlide + 1), 5500);
      }

      function stopAuto() {
        if (autoTimer) {
          clearInterval(autoTimer);
          autoTimer = null;
        }
      }

      reviewsPrevBtn.addEventListener('click', () => {
        goToSlide(currentSlide - 1);
        startAuto();
      });

      reviewsNextBtn.addEventListener('click', () => {
        goToSlide(currentSlide + 1);
        startAuto();
      });

      reviewsDots.addEventListener('click', (e) => {
        const dot = e.target.closest('.review-dot');
        if (!dot) return;
        goToSlide(Number(dot.dataset.slide));
        startAuto();
      });

      let dragStartX = null;
      reviewsTrack.addEventListener('pointerdown', (e) => {
        dragStartX = e.clientX;
      });
      reviewsTrack.addEventListener('pointerup', (e) => {
        if (dragStartX === null) return;
        const dx = e.clientX - dragStartX;
        dragStartX = null;
        if (Math.abs(dx) > 45) {
          goToSlide(currentSlide + (dx < 0 ? 1 : -1));
          startAuto();
        }
      });

      if (reviewsSection) {
        reviewsSection.addEventListener('mouseenter', stopAuto);
        reviewsSection.addEventListener('mouseleave', startAuto);
        reviewsSection.addEventListener('focusin', stopAuto);
        reviewsSection.addEventListener('focusout', startAuto);
      }

      window.addEventListener('resize', () => {
        renderDots();
        goToSlide(Math.min(currentSlide, getMaxIndex()));
      });

      renderDots();
      goToSlide(0);
      startAuto();
    }
  }

  // ===========================
  // ARCHIVE PAGE INITIALIZATION
  // ===========================
  function initArchivePage() {
    const archiveHeading = document.getElementById('archiveHeading');
    const archiveSubtitle = document.getElementById('archiveSubtitle');
    const categoryTabs = document.getElementById('categoryTabs');
    const searchInput = document.getElementById('searchInput');
    const clearSearchBtn = document.getElementById('clearSearchBtn');
    const formatFilter = document.getElementById('formatFilter');
    const sortSelect = document.getElementById('sortSelect');
    const viewSwitcher = document.getElementById('viewSwitcher');
    const resultsStatus = document.getElementById('resultsStatus');
    const resetFiltersBtn = document.getElementById('resetFiltersBtn');
    const archiveGrid = document.getElementById('archiveGrid');
    const emptyState = document.getElementById('emptyState');
    const emptyResetBtn = document.getElementById('emptyResetBtn');

    const params = new URLSearchParams(window.location.search);
    const categories = ['All', 'Wedding & Celebrations', 'Vertical Reels', 'Cinema & Highlights', 'Commercial & Brand', 'Pre-Wedding & Travel'];
    const requestedCat = params.get('category');
    if (requestedCat && categories.includes(requestedCat)) {
      state.category = requestedCat;
    }

    function updateHeaderBanner() {
      const meta = CATEGORY_META.find((m) => m.name === state.category);
      const label = state.category === 'All' ? 'All Productions' : state.category;
      if (archiveHeading) archiveHeading.textContent = label;
      if (archiveSubtitle && meta) archiveSubtitle.textContent = meta.desc;
      document.title = `${label} — Beyond The Frame`;
    }

    function setView(view) {
      state.view = view;
      archiveGrid.dataset.view = view;
      viewSwitcher.querySelectorAll('.seg-btn').forEach((b) => {
        b.classList.toggle('is-active', b.dataset.view === view);
      });
    }

    function resetAllFilters() {
      state.category = 'All';
      state.format = 'all';
      state.search = '';
      state.sort = 'curated';
      searchInput.value = '';
      clearSearchBtn.hidden = true;
      sortSelect.value = 'curated';
      categoryTabs.querySelectorAll('.cat-pill').forEach((p) => {
        const active = p.dataset.cat === 'All';
        p.classList.toggle('is-active', active);
        p.setAttribute('aria-selected', String(active));
      });
      formatFilter.querySelectorAll('.seg-btn').forEach((b) => {
        b.classList.toggle('is-active', b.dataset.format === 'all');
      });
      setView('grid');
      if (window.history && window.history.replaceState) {
        window.history.replaceState(null, '', 'archive.html?category=All');
      }
      applyFilters();
    }

    function applyFilters() {
      let list = videos.filter((v) => {
        if (state.category !== 'All' && v.category !== state.category) return false;
        if (state.format !== 'all' && v.orientation !== state.format) return false;
        if (state.search) {
          const hay = `${v.title} ${v.filename} ${v.category} ${v.tags.join(' ')}`.toLowerCase();
          if (!hay.includes(state.search)) return false;
        }
        return true;
      });

      if (state.sort === 'size-desc') {
        list = [...list].sort((a, b) => b.sizeMB - a.sizeMB);
      } else if (state.sort === 'title-asc') {
        list = [...list].sort((a, b) => a.title.localeCompare(b.title));
      } else {
        list = [...list].sort((a, b) => Number(b.featured) - Number(a.featured) || a.index - b.index);
      }

      state.filtered = list;
      updateHeaderBanner();

      const isFiltered = state.category !== 'All' || state.format !== 'all' || state.search !== '';
      resetFiltersBtn.hidden = !isFiltered;
      resultsStatus.innerHTML = `Showing <strong>${list.length}</strong> of <strong>${videos.length}</strong> videos`;
      renderArchive();
    }

    function renderArchive() {
      const list = state.filtered;
      if (list.length === 0) {
        archiveGrid.innerHTML = '';
        emptyState.hidden = false;
        return;
      }
      emptyState.hidden = true;

      if (state.view === 'list') {
        archiveGrid.innerHTML = list
          .map(
            (v) => `
          <article class="index-row" tabindex="0" data-video-id="${v.id}">
            <span class="index-num">#${pad(v.index, 3)}</span>
            ${v.thumb
              ? `<img class="index-thumb" src="${v.thumb}" alt="" loading="lazy" decoding="async" />`
              : `<span class="index-thumb" style="display:grid;place-items:center;font-family:var(--font-mono);font-size:0.65rem;color:var(--ink-dim);">${escapeHtml(v.aspect)}</span>`
            }
            <div class="index-main">
              <strong>${escapeHtml(v.title)}</strong>
              <small>${escapeHtml(v.filename)}</small>
            </div>
            <span class="index-cat">${escapeHtml(v.category)}</span>
            <span class="index-aspect">${escapeHtml(v.aspect)}</span>
            <span class="index-size">${formatSize(v.sizeMB)}</span>
            <span class="index-play">Screen</span>
          </article>`
          )
          .join('');
      } else {
        archiveGrid.innerHTML = list
          .map(
            (v) => `
          <article class="video-card" tabindex="0" data-video-id="${v.id}" aria-label="Play ${escapeHtml(v.title)}">
            <div class="video-thumb" data-orientation="${v.orientation}">
              ${v.thumb
                ? `${v.orientation === 'portrait' ? `<img class="video-thumb-bg" src="${v.thumb}" alt="" loading="lazy" decoding="async" aria-hidden="true" />` : ''}
                   <img class="video-thumb-fg" src="${v.thumb}" alt="${escapeHtml(v.title)}" loading="lazy" decoding="async" />`
                : `<div class="thumb-fallback">${escapeHtml(v.title)}\n(${escapeHtml(v.aspect)})</div>`
              }
              <div class="thumb-badges">
                <span class="mono-tag">#${pad(v.index, 3)}</span>
                <span class="mono-tag">${escapeHtml(v.aspect)}</span>
              </div>
              <span class="card-play-badge" aria-hidden="true">
                <svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor"><path d="M8 5v14l11-7z"/></svg>
              </span>
            </div>
            <div class="video-body">
              <div class="card-topline">
                <span>${escapeHtml(v.category)}</span>
                <span>${escapeHtml(v.aspect)}</span>
              </div>
              <h3 class="video-title">${escapeHtml(v.title)}</h3>
              <p class="video-file" title="${escapeHtml(v.filename)}">${escapeHtml(v.filename)}</p>
              <div class="video-footer">
                <span>${escapeHtml(v.mime.replace('video/', '').toUpperCase())}</span>
                <span>${formatSize(v.sizeMB)}</span>
              </div>
            </div>
          </article>`
          )
          .join('');
      }

      archiveGrid.querySelectorAll('[data-video-id]').forEach((card) => {
        const vid = videos.find((x) => x.id === card.dataset.videoId);
        card.querySelectorAll('img').forEach((img) => attachThumbFallback(img, vid));
        card.addEventListener('click', () => openVideoModal(vid, state.filtered));
        card.addEventListener('keydown', (e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            openVideoModal(vid, state.filtered);
          }
        });
      });
    }

    // Build category tabs
    categoryTabs.innerHTML = categories
      .map((cat) => {
        const count = cat === 'All' ? videos.length : videos.filter((v) => v.category === cat).length;
        const active = cat === state.category;
        return `<button type="button" class="cat-pill${active ? ' is-active' : ''}" role="tab" aria-selected="${active}" data-cat="${escapeHtml(cat)}">${escapeHtml(cat)} <span>${count}</span></button>`;
      })
      .join('');

    categoryTabs.addEventListener('click', (e) => {
      const btn = e.target.closest('.cat-pill');
      if (!btn) return;
      state.category = btn.dataset.cat;
      categoryTabs.querySelectorAll('.cat-pill').forEach((p) => {
        const active = p === btn;
        p.classList.toggle('is-active', active);
        p.setAttribute('aria-selected', String(active));
      });
      if (state.category === 'Vertical Reels') {
        setView('reels');
      } else if (state.view === 'reels' && state.format !== 'portrait') {
        setView('grid');
      }
      if (window.history && window.history.replaceState) {
        window.history.replaceState(null, '', `archive.html?category=${encodeURIComponent(state.category)}`);
      }
      applyFilters();
    });

    formatFilter.addEventListener('click', (e) => {
      const btn = e.target.closest('.seg-btn');
      if (!btn) return;
      state.format = btn.dataset.format;
      formatFilter.querySelectorAll('.seg-btn').forEach((b) => b.classList.toggle('is-active', b === btn));
      if (state.format === 'portrait' && state.view === 'grid') {
        setView('reels');
      } else if (state.format === 'landscape' && state.view === 'reels') {
        setView('grid');
      }
      applyFilters();
    });

    sortSelect.addEventListener('change', () => {
      state.sort = sortSelect.value;
      applyFilters();
    });

    viewSwitcher.addEventListener('click', (e) => {
      const btn = e.target.closest('.seg-btn');
      if (!btn) return;
      setView(btn.dataset.view);
      renderArchive();
    });

    searchInput.addEventListener('input', () => {
      state.search = searchInput.value.trim().toLowerCase();
      clearSearchBtn.hidden = state.search.length === 0;
      applyFilters();
    });

    clearSearchBtn.addEventListener('click', () => {
      searchInput.value = '';
      state.search = '';
      clearSearchBtn.hidden = true;
      applyFilters();
      searchInput.focus();
    });

    resetFiltersBtn.addEventListener('click', resetAllFilters);
    emptyResetBtn.addEventListener('click', resetAllFilters);

    if (state.category === 'Vertical Reels') {
      setView('reels');
    }
    applyFilters();
  }

  if (pageMode === 'archive') {
    initArchivePage();
  } else {
    initHomePage();
  }
})();
