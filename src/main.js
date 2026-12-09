import './styles.css';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import {
  createIcons,
  Download,
  Sprout,
  MoonStar,
  Sun,
  RefreshCw,
  Crosshair,
  Tent,
  Compass,
  Wifi,
  Share2,
  ExternalLink,
} from 'lucide';
import { initBgScene } from './bgScene3d.js';
import { initDiorama3d } from './diorama3d.js';
import { initMiniWorld } from './miniWorld.js';

gsap.registerPlugin(ScrollTrigger);

createIcons({
  icons: {
    Download,
    Sprout,
    MoonStar,
    Sun,
    RefreshCw,
    Crosshair,
    Tent,
    Compass,
    Wifi,
    Share2,
    ExternalLink,
  },
});

const reducedMotion =
  typeof window.matchMedia === 'function' &&
  window.matchMedia('(prefers-reduced-motion: reduce)').matches;

// 1. Borderless Header Scroll Separation
const topbar = document.getElementById('topbar');
function syncTopbar() {
  if (!topbar) return;
  topbar.classList.toggle('scrolled', window.scrollY > 18);
}
window.addEventListener('scroll', syncTopbar, { passive: true });
syncTopbar();

// 2. Initialize 3D WebGL Scenes & Playable Browser Mini-World
initBgScene(document.getElementById('bgCanvas'));
const diorama = initDiorama3d(document.getElementById('dioramaCanvas'));
initMiniWorld({
  canvas: document.getElementById('miniWorldCanvas'),
  stageWrap: document.getElementById('mwStageWrap'),
  dayBadgeEl: document.getElementById('mwDayBadge'),
  dayDateEl: document.getElementById('mwDayDate'),
  clockEl: document.getElementById('mwClock'),
  energyBarEl: document.getElementById('mwEnergyBar'),
  goldEl: document.getElementById('mwGold'),
  posReadoutEl: document.getElementById('mwPosReadout'),
  hotbarBtns: Array.from(document.querySelectorAll('[data-hb]')),
  hotbarLabelEl: document.getElementById('mwHotbarLabel'),
  waterFillEl: document.getElementById('mwWaterFill'),
  joystickZone: document.getElementById('mwJoystickZone'),
  joystickKnob: document.getElementById('mwJoystickKnob'),
  useBtn: document.getElementById('mwUseBtn'),
  useIconEl: document.getElementById('mwUseIcon'),
  interactBtn: document.getElementById('mwInteractBtn'),
  seedInput: document.getElementById('mwSeedInput'),
  newSeedBtn: document.getElementById('mwNewSeedBtn'),
  weatherBtns: Array.from(document.querySelectorAll('[data-weather]')),
  fullscreenBtn: document.getElementById('mwFullscreenBtn'),
  statusEl: document.getElementById('mwStatus'),
});

// 3. Diorama Segmented Radio & Tool Controls
const modeNightBtn = document.getElementById('modeNightBtn');
const modeDayBtn = document.getElementById('modeDayBtn');
const toggleSpinBtn = document.getElementById('toggleSpinBtn');
const resetCamBtn = document.getElementById('resetCamBtn');

if (reducedMotion && toggleSpinBtn) {
  toggleSpinBtn.classList.remove('active');
  toggleSpinBtn.setAttribute('aria-pressed', 'false');
}

function setModeUi(mode) {
  diorama.setLightingMode(mode);
  const isNight = mode !== 'day';
  if (modeNightBtn) {
    modeNightBtn.classList.toggle('active', isNight);
    modeNightBtn.setAttribute('aria-checked', isNight ? 'true' : 'false');
  }
  if (modeDayBtn) {
    modeDayBtn.classList.toggle('active', !isNight);
    modeDayBtn.setAttribute('aria-checked', !isNight ? 'true' : 'false');
  }
}

if (modeNightBtn) modeNightBtn.addEventListener('click', () => setModeUi('night'));
if (modeDayBtn) modeDayBtn.addEventListener('click', () => setModeUi('day'));

if (toggleSpinBtn) {
  toggleSpinBtn.addEventListener('click', () => {
    const spinning = diorama.toggleAutoRotate();
    toggleSpinBtn.classList.toggle('active', spinning);
    toggleSpinBtn.setAttribute('aria-pressed', spinning ? 'true' : 'false');
  });
}

if (resetCamBtn) {
  resetCamBtn.addEventListener('click', () => diorama.resetCamera());
}

// 4. GSAP Scroll Choreography (disabled under prefers-reduced-motion)
if (!reducedMotion) {
  gsap.from('.hero-inner > *', {
    y: 18,
    opacity: 0,
    duration: 0.55,
    stagger: 0.08,
    ease: 'power2.out',
    clearProps: 'transform,opacity',
  });

  gsap.utils.toArray('.reveal-up').forEach((el) => {
    gsap.from(el, {
      scrollTrigger: {
        trigger: el,
        start: 'top 90%',
        once: true,
      },
      y: 20,
      opacity: 0,
      duration: 0.5,
      ease: 'power2.out',
      clearProps: 'transform,opacity',
    });
  });
}

// 5. Subtle 3D Pointer Tilt on Hero Stage & Cast Cards (desktop fine-pointer)
const finePointer =
  !reducedMotion &&
  window.matchMedia &&
  window.matchMedia('(pointer: fine)').matches;

if (finePointer) {
  const bindTilt = (el, maxDeg) => {
    el.addEventListener('pointermove', (e) => {
      const rect = el.getBoundingClientRect();
      const nx = (e.clientX - rect.left) / Math.max(1, rect.width) - 0.5;
      const ny = (e.clientY - rect.top) / Math.max(1, rect.height) - 0.5;
      el.style.transform = `rotateY(${(nx * maxDeg).toFixed(2)}deg) rotateX(${(-ny * maxDeg).toFixed(2)}deg)`;
    });
    el.addEventListener('pointerleave', () => {
      el.style.transform = '';
    });
  };

  const heroShowcase = document.getElementById('heroShowcase');
  if (heroShowcase) bindTilt(heroShowcase, 6);
  document.querySelectorAll('.tilt-card').forEach((card) => bindTilt(card, 6));
}

// 6. Sticky Mobile Bottom Download Bar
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

// 7. Swipe Carousel Pagination Dots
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

// 8. Screenshot Lightbox
const lightbox = document.getElementById('lightbox');
const lightboxImg = document.getElementById('lightboxImg');
const lightboxCaption = document.getElementById('lightboxCaption');
const lightboxClose = document.getElementById('lightboxClose');

function closeLightbox() {
  if (!lightbox || !lightboxImg) return;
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

// 9. Sanctuary OST Audio Player
const ostToggle = document.getElementById('ostToggle');
const ostAudio = document.getElementById('ostAudio');
if (ostToggle && ostAudio) {
  ostAudio.volume = 0.35;
  ostToggle.addEventListener('click', async () => {
    if (ostAudio.paused) {
      try {
        await ostAudio.play();
        ostToggle.classList.add('playing');
        ostToggle.setAttribute('aria-pressed', 'true');
      } catch {
        ostToggle.classList.remove('playing');
      }
    } else {
      ostAudio.pause();
      ostToggle.classList.remove('playing');
      ostToggle.setAttribute('aria-pressed', 'false');
    }
  });
}

// 10. Copy SHA-256 & Share Link
function flashLabel(btn, tempText) {
  const span = btn.querySelector('span') || btn;
  const orig = span.textContent;
  span.textContent = tempText;
  setTimeout(() => {
    span.textContent = orig;
  }, 1800);
}

const copyShaBtn = document.getElementById('copyShaBtn');
const sha256Text = document.getElementById('sha256Text');
if (copyShaBtn && sha256Text) {
  copyShaBtn.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(sha256Text.textContent.trim());
      flashLabel(copyShaBtn, 'Copied');
    } catch {
      flashLabel(copyShaBtn, 'Copy failed');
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
          title: 'Moonveil Sanctuary v1.4.4 Alpha for Android',
          text: 'Download Moonveil Sanctuary v1.4.4 Alpha APK for Android.',
          url,
        });
        return;
      } catch {
        // fall back to clipboard
      }
    }
    try {
      await navigator.clipboard.writeText(url);
      flashLabel(sharePageBtn, 'Link copied');
    } catch {
      flashLabel(sharePageBtn, 'Copied');
    }
  });
}
