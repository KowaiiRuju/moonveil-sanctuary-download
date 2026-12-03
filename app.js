(() => {
  // 1. Sticky bottom download bar on mobile once hero CTA scrolls out of view
  const heroCta = document.getElementById('heroCta');
  const stickyBar = document.getElementById('stickyBar');
  if (heroCta && stickyBar && 'IntersectionObserver' in window) {
    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        const show = !entry.isIntersecting && entry.boundingClientRect.top < 0;
        stickyBar.classList.toggle('visible', show);
        stickyBar.setAttribute('aria-hidden', show ? 'false' : 'true');
      },
      { threshold: 0.1 }
    );
    observer.observe(heroCta);
  }

  // 2. Sync pagination dots with horizontal screenshot carousel on mobile
  const carousel = document.getElementById('screenshotCarousel');
  const dotsWrap = document.getElementById('carouselDots');
  if (carousel && dotsWrap) {
    const dots = Array.from(dotsWrap.querySelectorAll('.dot'));
    const cards = Array.from(carousel.querySelectorAll('.shot-card'));
    carousel.addEventListener(
      'scroll',
      () => {
        if (!cards.length) return;
        const center = carousel.scrollLeft + carousel.clientWidth / 2;
        let activeIdx = 0;
        let minDist = Infinity;
        cards.forEach((card, idx) => {
          const cardCenter = card.offsetLeft + card.offsetWidth / 2;
          const dist = Math.abs(center - cardCenter);
          if (dist < minDist) {
            minDist = dist;
            activeIdx = idx;
          }
        });
        dots.forEach((d, i) => d.classList.toggle('active', i === activeIdx));
      },
      { passive: true }
    );
  }

  // 3. Screenshot Lightbox
  const lightbox = document.getElementById('lightbox');
  const lightboxImg = document.getElementById('lightboxImg');
  const lightboxCaption = document.getElementById('lightboxCaption');
  const lightboxClose = document.getElementById('lightboxClose');

  function closeLightbox() {
    if (!lightbox) return;
    lightbox.hidden = true;
    lightboxImg.src = '';
  }

  document.querySelectorAll('.shot-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      if (!lightbox || !lightboxImg) return;
      lightboxImg.src = btn.dataset.full || '';
      lightboxImg.alt = btn.dataset.caption || 'Gameplay screenshot';
      if (lightboxCaption) lightboxCaption.textContent = btn.dataset.caption || '';
      lightbox.hidden = false;
    });
  });

  if (lightboxClose) lightboxClose.addEventListener('click', closeLightbox);
  if (lightbox) {
    lightbox.addEventListener('click', (e) => {
      if (e.target === lightbox) closeLightbox();
    });
  }
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') closeLightbox();
  });

  // 4. Copy SHA-256 & Share Download Link
  function flashLabel(btn, tempText) {
    const orig = btn.textContent;
    btn.textContent = tempText;
    setTimeout(() => {
      btn.textContent = orig;
    }, 1800);
  }

  const copyShaBtn = document.getElementById('copyShaBtn');
  const sha256Text = document.getElementById('sha256Text');
  if (copyShaBtn && sha256Text) {
    copyShaBtn.addEventListener('click', async () => {
      try {
        await navigator.clipboard.writeText(sha256Text.textContent.trim());
        flashLabel(copyShaBtn, 'Copied!');
      } catch {
        flashLabel(copyShaBtn, 'Select & Copy');
      }
    });
  }

  const sharePageBtn = document.getElementById('sharePageBtn');
  if (sharePageBtn) {
    sharePageBtn.addEventListener('click', async () => {
      const url = window.location.href;
      if (navigator.share) {
        try {
          await navigator.share({
            title: 'Moonveil Sanctuary v1.4.4 Alpha (Android)',
            text: 'Download Moonveil Sanctuary v1.4.4 Alpha APK for Android!',
            url,
          });
          return;
        } catch {
          // fall through to clipboard
        }
      }
      try {
        await navigator.clipboard.writeText(url);
        flashLabel(sharePageBtn, 'Link Copied!');
      } catch {
        flashLabel(sharePageBtn, 'Copied!');
      }
    });
  }
})();
