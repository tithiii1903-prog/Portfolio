import gsap from 'gsap';
import { portfolioContent } from '../content';
import type { CinemaAudioEngine } from '../audio';

export function initScene5Vinyl(reducedMotion: boolean, audio: CinemaAudioEngine): void {
  const labelCircle = document.getElementById('vinyl-label-circle');
  const captionEl = document.getElementById('vinyl-caption-text');
  const discWrap = document.getElementById('vinyl-disc-wrap');
  const lightbox = document.getElementById('certificate-lightbox');
  const lightboxBody = document.getElementById('lightbox-body');
  const lightboxClose = document.getElementById('lightbox-close');
  const lightboxBackdrop = document.getElementById('lightbox-backdrop');

  const cert = portfolioContent.certificate;
  if (captionEl) {
    captionEl.textContent = `${cert.title} · ${cert.issuer} · ${cert.year}`;
  }

  if (labelCircle) {
    const foil = labelCircle.querySelector('.vinyl-label-foil');
    if (cert.image) {
      const img = document.createElement('img');
      img.src = cert.image;
      img.alt = `${cert.title} certificate`;
      img.className = 'w-full h-full object-cover';
      labelCircle.prepend(img);
    } else {
      const ph = document.createElement('div');
      ph.className = 'text-[9px] leading-tight text-[#33271a] font-medium px-1';
      ph.innerHTML = `<div class="uppercase tracking-wider text-[8px] opacity-70">Certificate</div><div class="font-semibold mt-0.5">${cert.title}</div>`;
      labelCircle.prepend(ph);
    }
    if (foil) labelCircle.appendChild(foil);
  }

  // Lightbox Open/Close
  const openLightbox = () => {
    if (!lightbox || !lightboxBody) return;
    lightboxBody.innerHTML = cert.image
      ? `<img src="${cert.image}" alt="${cert.title}" class="w-full rounded border border-[#C9A45C]/30" />
         <p class="mt-4 text-center font-serif text-xl">${cert.title} · ${cert.issuer} (${cert.year})</p>`
      : `<div class="border border-dashed border-[#C9A45C]/50 rounded-lg p-10 text-center bg-[#0B0A09]/60">
           <p class="text-xs uppercase tracking-[0.25em] text-[#C9A45C]">Missing Certificate Asset</p>
           <p class="mt-3 text-lg font-serif text-[#F4EDE1]">${cert.title}</p>
           <p class="mt-1 text-sm text-[#BDB3A3]">${cert.issuer} · ${cert.year}</p>
           <p class="mt-4 text-xs text-[#BDB3A3]/75">Add your image to <code class="text-[#E6C989]">/public/assets/certificate.png</code> and set <code class="text-[#E6C989]">certificate.image</code> in <code class="text-[#E6C989]">src/content.ts</code>.</p>
         </div>`;
    lightbox.classList.add('is-open');
    lightbox.setAttribute('aria-hidden', 'false');
  };

  const closeLightbox = () => {
    if (!lightbox) return;
    lightbox.classList.remove('is-open');
    lightbox.setAttribute('aria-hidden', 'true');
  };

  discWrap?.addEventListener('click', openLightbox);
  discWrap?.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      openLightbox();
    }
  });
  lightboxClose?.addEventListener('click', closeLightbox);
  lightboxBackdrop?.addEventListener('click', closeLightbox);
  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') closeLightbox();
  });

  if (reducedMotion || !discWrap) return;

  // 33 1/3 RPM spin (~1.8s per turn = 0.55 turns/sec)
  const spin = gsap.to(discWrap, {
    rotation: 360,
    duration: 1.82,
    ease: 'none',
    repeat: -1,
    paused: true,
  });

  // Hover slows record nearly to a stop so certificate can be read
  discWrap.addEventListener('mouseenter', () => {
    gsap.to(spin, { timeScale: 0.06, duration: 0.6, ease: 'power3.out' });
  });
  discWrap.addEventListener('mouseleave', () => {
    gsap.to(spin, { timeScale: 1, duration: 0.8, ease: 'power3.out' });
  });

  const isMobile = window.innerWidth < 768;
  const tl = gsap.timeline({
    scrollTrigger: {
      trigger: '#scene-5',
      start: 'top top',
      end: isMobile ? '+=100%' : '+=150%',
      pin: true,
      scrub: 1,
      onEnter: () => {
        spin.timeScale(0.2);
        spin.play();
        gsap.to(spin, { timeScale: 1, duration: 1.2, ease: 'power3.out' });
        audio.setActiveScene('vinyl');
      },
      onEnterBack: () => {
        spin.play();
        audio.setActiveScene('vinyl');
      },
      onLeave: () => spin.pause(),
      onLeaveBack: () => spin.pause(),
    },
  });

  // Tonearm lowers onto record, camera orbits/tilts slightly, then dissolves out
  tl.to('#tonearm-wrap', { rotation: -2, duration: 0.3, ease: 'back.out(1.4)' }, 0.05)
    .to('#vinyl-orbit-wrap', { rotateX: 24, rotateZ: 8, ease: 'power2.inOut' }, 0.2)
    .to('#vinyl-turntable', { opacity: 0.15, filter: 'blur(8px)', ease: 'expo.inOut' }, 0.8);
}
