import gsap from 'gsap';
import { portfolioContent, type SkillItem } from '../content';
import type { CinemaAudioEngine } from '../audio';

const SKILL_ICONS: Record<SkillItem['icon'], string> = {
  react: '<circle cx="12" cy="12" r="2.2"/><ellipse cx="12" cy="12" rx="9" ry="3.8" transform="rotate(30 12 12)"/><ellipse cx="12" cy="12" rx="9" ry="3.8" transform="rotate(-30 12 12)"/>',
  nextjs: '<circle cx="12" cy="12" r="9"/><path d="M9 16V8l7 9V8"/>',
  js: '<rect x="4" y="4" width="16" height="16" rx="2"/><path d="M10 10v5a2 2 0 0 1-2 2M14 14.5c.5.8 2 .8 2.5 0 .4-.7-.2-1.3-1.2-1.6-1-.3-1.5-.9-1.1-1.6.5-.8 1.9-.8 2.3 0"/>',
  ts: '<rect x="4" y="4" width="16" height="16" rx="2"/><path d="M7 10h5M9.5 10v6M14 14.5c.5.8 2 .8 2.5 0 .4-.7-.2-1.3-1.2-1.6-1-.3-1.5-.9-1.1-1.6.5-.8 1.9-.8 2.3 0"/>',
  node: '<polygon points="12 3 20 7.5 20 16.5 12 21 4 16.5 4 7.5"/><circle cx="12" cy="12" r="2.5"/>',
  python: '<path d="M12 4c-3 0-4 1.5-4 3.5V9h5v1H7.5C5.5 10 4 11.5 4 14s1.5 4 3.5 4H9v-2.5c0-1.5 1.2-2.5 3-2.5h3c1.5 0 2.5-1 2.5-2.5V7.5C17.5 5.5 15.5 4 12 4z"/>',
  design: '<path d="M4 20l4.5-1 9.5-9.5a2.1 2.1 0 0 0-3-3L5.5 16 4 20z"/><path d="M13.5 7.5l3 3"/>',
  gsap: '<path d="M4 17c3-9 6-9 8-4s5 5 8-6"/><circle cx="12" cy="12" r="1.5"/>',
  three: '<polygon points="12 3 21 18 3 18"/><line x1="12" y1="3" x2="12" y2="18"/>',
  tailwind: '<path d="M4 10c1.5-3 4-4 6.5-2.5 2.5 1.5 4.5 1 6-1.5M7 16c1.5-3 4-4 6.5-2.5 2.5 1.5 4.5 1 6-1.5"/>',
  api: '<rect x="3" y="6" width="6" height="12" rx="1.5"/><rect x="15" y="6" width="6" height="12" rx="1.5"/><path d="M9 12h6"/>',
  figma: '<circle cx="14" cy="12" r="2.5"/><path d="M11.5 4.5H9a2.5 2.5 0 0 0 0 5h2.5v-5zM11.5 9.5H9a2.5 2.5 0 0 0 0 5h2.5v-5zM11.5 14.5H9a2.5 2.5 0 1 0 2.5 2.5v-2.5z"/>',
};

export function initScene3Filmstrip(reducedMotion: boolean, audio: CinemaAudioEngine): void {
  const track = document.getElementById('filmstrip-track');
  if (!track) return;

  const skills = portfolioContent.skills;
  // Group into segments of 3 frames each (matching filmstrip.webp's 3-frame strip), then duplicate for seamless loop
  const buildSegments = () => {
    const frag = document.createDocumentFragment();
    for (let i = 0; i < skills.length; i += 3) {
      const seg = document.createElement('div');
      seg.className = 'filmstrip-segment';
      for (let j = 0; j < 3; j++) {
        const skill = skills[(i + j) % skills.length];
        const cell = document.createElement('div');
        cell.className = 'skill-cell';
        cell.innerHTML = `
          <svg viewBox="0 0 24 24" fill="none" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            ${SKILL_ICONS[skill.icon]}
          </svg>
          <span>${skill.name}</span>
        `;
        seg.appendChild(cell);
      }
      frag.appendChild(seg);
    }
    return frag;
  };

  track.appendChild(buildSegments());
  track.appendChild(buildSegments()); // Duplicate for infinite loop

  if (reducedMotion) return;

  // Infinite loop moving LEFT TO RIGHT + subtle 24fps vertical jitter + scroll velocity boost
  let xOffset: number | null = null;
  let scrollBoost = 0;
  let active = false;
  let lastJitter = 0;
  let jitterY = 0;

  const tick = (now: number) => {
    if (active) {
      const halfWidth = track.scrollWidth / 2;
      if (halfWidth > 0) {
        if (xOffset === null) xOffset = -halfWidth;
        xOffset += 0.85 + scrollBoost;
        scrollBoost *= 0.92;
        if (xOffset >= 0) xOffset -= halfWidth;
      }

      if (now - lastJitter > 42) {
        lastJitter = now;
        jitterY = (Math.random() - 0.5) * 2.2; // 1-2px @ ~24fps
      }
      const x = xOffset ?? 0;
      track.style.transform = `rotateX(8deg) translate3d(${x.toFixed(2)}px, ${jitterY.toFixed(2)}px, 0)`;
    }
    requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);

  const isMobile = window.innerWidth < 768;
  const tl = gsap.timeline({
    scrollTrigger: {
      trigger: '#scene-3',
      start: 'top top',
      end: isMobile ? '+=110%' : '+=180%',
      pin: true,
      scrub: 1,
      onEnter: () => {
        active = true;
        audio.setActiveScene('film');
      },
      onEnterBack: () => {
        active = true;
        audio.setActiveScene('film');
      },
      onLeave: () => {
        active = false;
      },
      onLeaveBack: () => {
        active = false;
      },
      onUpdate: (self) => {
        scrollBoost = Math.min(8, Math.abs(self.getVelocity()) / 320);
      },
    },
  });

  // Out-transition: strip curls in 3D perspective toward cassette
  tl.to(
    '#filmstrip-perspective-wrap',
    {
      rotateY: 32,
      scaleX: 0.45,
      scaleY: 0.25,
      opacity: 0.15,
      transformOrigin: 'right center',
      ease: 'expo.inOut',
    },
    0.72,
  );
}
