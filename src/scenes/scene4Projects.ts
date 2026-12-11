import gsap from 'gsap';
import { portfolioContent } from '../content';
import type { CinemaAudioEngine } from '../audio';

export function initScene4Projects(reducedMotion: boolean, audio: CinemaAudioEngine): void {
  const deck = document.getElementById('postcard-deck');
  const counterEl = document.getElementById('postcard-counter');
  if (!deck) return;

  const projects = portfolioContent.projects;

  projects.forEach((proj, idx) => {
    const card = document.createElement('article');
    card.className = 'postcard-card';
    card.dataset.index = String(idx);
    card.style.zIndex = String(projects.length - idx);

    const thumbHtml = proj.thumbnail
      ? `<img src="${proj.thumbnail}" alt="${proj.title} preview" class="w-full h-full object-cover" loading="lazy" />`
      : `<div class="postcard-thumb-placeholder">
           <span class="font-medium uppercase tracking-wider text-[10px]">Missing Asset</span>
           <span class="mt-1 opacity-75">/public/assets/project-${idx + 1}.jpg</span>
         </div>`;

    const tagsHtml = proj.tags.map((t) => `<span class="postcard-tag">${t}</span>`).join('');

    card.innerHTML = `
      <div class="postcard-stamp" aria-hidden="true">
        <span>AIR</span>
        <span>MAIL</span>
        <span>${proj.year}</span>
      </div>
      <div class="postcard-postmark" aria-hidden="true">${proj.postmarkCity}</div>
      <div class="postcard-thumb-frame">${thumbHtml}</div>
      <div class="postcard-body">
        <h3 class="postcard-title">${proj.title}</h3>
        <p class="postcard-desc">${proj.description}</p>
        <div class="postcard-tags">${tagsHtml}</div>
        <div class="postcard-actions">
          <a href="${proj.liveUrl}" target="_blank" rel="noopener noreferrer" class="btn-ink magnetic interactive">Live Link</a>
          <a href="${proj.sourceUrl}" target="_blank" rel="noopener noreferrer" class="btn-outline-sepia magnetic interactive">Source Code</a>
        </div>
        <span class="postcard-handwritten">${proj.handwrittenNote}</span>
      </div>
    `;
    deck.appendChild(card);
  });

  // Magnetic pull on buttons
  if (!reducedMotion && window.innerWidth >= 768) {
    deck.querySelectorAll<HTMLElement>('.magnetic').forEach((btn) => {
      btn.addEventListener('mousemove', (e) => {
        const r = btn.getBoundingClientRect();
        const dx = (e.clientX - (r.left + r.width / 2)) * 0.22;
        const dy = (e.clientY - (r.top + r.height / 2)) * 0.22;
        btn.style.transform = `translate3d(${dx.toFixed(1)}px, ${dy.toFixed(1)}px, 0)`;
      });
      btn.addEventListener('mouseleave', () => {
        btn.style.transform = '';
      });
    });
  }

  if (reducedMotion) return;

  // Spinning cassette hubs (paused off-screen)
  const hubL = document.getElementById('cassette-hub-left');
  const hubR = document.getElementById('cassette-hub-right');
  const spinL = hubL ? gsap.to(hubL, { rotation: 360, duration: 3.6, ease: 'none', repeat: -1, paused: true }) : null;
  const spinR = hubR ? gsap.to(hubR, { rotation: 360, duration: 3.6, ease: 'none', repeat: -1, paused: true }) : null;

  // Magnetic tape continuous flow + gentle morphing
  const p1 = document.getElementById('tape-path-1');
  const p1Hi = document.getElementById('tape-path-1-hi');
  const p2 = document.getElementById('tape-path-2');
  const p2Hi = document.getElementById('tape-path-2-hi');

  let active = false;
  let phase = 0;

  const animateTape = () => {
    if (active && p1 && p1Hi && p2 && p2Hi) {
      phase += 0.018;
      const w1 = Math.sin(phase) * 28;
      const w2 = Math.cos(phase * 0.85) * 32;
      const d1 = `M 255 545 C 340 ${690 + w1}, 580 ${780 - w2}, 860 ${720 + w1} C 1100 ${670 + w2}, 1340 ${640 - w1}, 1390 470`;
      const d2 = `M 285 540 C 370 ${650 - w2}, 620 ${740 + w1}, 910 ${680 - w2} C 1140 ${630 - w1}, 1310 ${590 + w2}, 1365 440`;
      p1.setAttribute('d', d1);
      p1Hi.setAttribute('d', d1);
      p2.setAttribute('d', d2);
      p2Hi.setAttribute('d', d2);
      p1Hi.style.strokeDashoffset = String((-phase * 40).toFixed(1));
      p2Hi.style.strokeDashoffset = String((-phase * 34).toFixed(1));
    }
    requestAnimationFrame(animateTape);
  };
  requestAnimationFrame(animateTape);

  // Stacked card scroll progression
  const cards = Array.from(deck.querySelectorAll<HTMLElement>('.postcard-card'));
  const isMobile = window.innerWidth < 768;

  const tl = gsap.timeline({
    scrollTrigger: {
      trigger: '#scene-4',
      start: 'top top',
      end: isMobile ? '+=150%' : '+=250%',
      pin: true,
      scrub: 1,
      onEnter: () => {
        active = true;
        spinL?.play();
        spinR?.play();
        audio.setActiveScene('tape');
      },
      onEnterBack: () => {
        active = true;
        spinL?.play();
        spinR?.play();
        audio.setActiveScene('tape');
      },
      onLeave: () => {
        active = false;
        spinL?.pause();
        spinR?.pause();
      },
      onLeaveBack: () => {
        active = false;
        spinL?.pause();
        spinR?.pause();
      },
      onUpdate: (self) => {
        if (!counterEl) return;
        const idx = Math.min(projects.length - 1, Math.floor(self.progress * projects.length));
        counterEl.textContent = `0${idx + 1} / 0${projects.length}`;
      },
    },
  });

  // Subtle initial deck stack offsets
  cards.forEach((c, i) => {
    if (i > 0) {
      gsap.set(c, { y: i * 10, scale: 1 - i * 0.03, rotation: i * 1.4 });
    }
  });

  // Flip/slide each card away as scroll progresses
  cards.forEach((c, i) => {
    if (i < cards.length - 1) {
      const startAt = (i + 0.3) / projects.length;
      tl.to(
        c,
        {
          yPercent: -115,
          xPercent: 12,
          rotation: -8,
          opacity: 0,
          duration: 0.25,
          ease: 'expo.inOut',
        },
        startAt,
      );
    }
  });

  // Out-transition: coil inward toward vinyl
  tl.to('#magnetic-tape-svg', { scale: 0.45, opacity: 0, ease: 'expo.inOut' }, 0.85);
}
