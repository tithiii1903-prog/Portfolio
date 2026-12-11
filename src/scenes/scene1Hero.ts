import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { portfolioContent } from '../content';

const clamp = (v: number, min: number, max: number) => Math.max(min, Math.min(max, v));

export function initScene1Hero(reducedMotion: boolean): void {
  const eyebrow = document.getElementById('hero-eyebrow');
  const title = document.getElementById('hero-title');
  const subtitle = document.getElementById('hero-subtitle');
  const scrollText = document.getElementById('hero-scroll-text');

  if (eyebrow) eyebrow.textContent = portfolioContent.hero.eyebrow;
  if (title) title.textContent = portfolioContent.hero.headline;
  if (subtitle) subtitle.textContent = portfolioContent.hero.subheadline;
  if (scrollText) scrollText.textContent = portfolioContent.hero.scrollPrompt;

  const canvas = document.getElementById('hero-sprite-canvas') as HTMLCanvasElement | null;
  const avatarWrap = document.getElementById('hero-avatar-wrap');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  // Single 33-frame sprite sheet (496×558 per frame = 16368px total width)
  // 0 = Far Left, 16 = Center Eye Contact (Idle), 32 = Far Right
  const FRAME_COUNT = 33;
  const IDLE_FRAME = 16;
  const W = 496;
  const H = 558;

  const sheet = new Image();
  sheet.src = '/assets/character-hero-strip.webp';

  const blinkImg = new Image();
  blinkImg.src = '/assets/character-blink-frame.webp';

  const smileImg = new Image();
  smileImg.src = '/assets/character-smile-frame.webp';

  let smileAlpha = 0;

  const drawFrame = (pos: number, isBlinking: boolean, smileBlend: number) => {
    if (!sheet.complete || sheet.naturalWidth === 0) return;

    ctx.clearRect(0, 0, W, H);

    if (isBlinking && blinkImg.complete && blinkImg.naturalWidth > 0) {
      ctx.drawImage(blinkImg, 0, 0, W, H);
      return;
    }

    const clamped = clamp(pos, 0, FRAME_COUNT - 1);
    const i = Math.floor(clamped);
    const f = clamped - i;

    ctx.drawImage(sheet, i * W, 0, W, H, 0, 0, W, H);
    if (f > 0.005 && i + 1 < FRAME_COUNT) {
      ctx.globalAlpha = f;
      ctx.drawImage(sheet, (i + 1) * W, 0, W, H, 0, 0, W, H);
      ctx.globalAlpha = 1;
    }

    if (smileBlend > 0.01 && smileImg.complete && smileImg.naturalWidth > 0) {
      ctx.globalAlpha = clamp(smileBlend, 0, 1);
      ctx.drawImage(smileImg, 0, 0, W, H);
      ctx.globalAlpha = 1;
    }
  };

  sheet.onload = () => drawFrame(IDLE_FRAME, false, 0);

  if (!reducedMotion) {
    let target = IDLE_FRAME;
    let pos = IDLE_FRAME;
    let vel = 0;

    let targetY = 0;
    let pitchPos = 0;
    let pitchVel = 0;

    let following = false;
    let idleTime = 0;
    let restTimer: number | undefined;
    let lastDrawKey = '';

    const returnToCenter = () => {
      following = false;
      target = IDLE_FRAME;
      targetY = 0;
    };

    const updatePointer = (clientX: number, clientY: number) => {
      following = true;
      idleTime = 0;

      // Return to straight-ahead center gaze when cursor rests for 1.6s
      window.clearTimeout(restTimer);
      restTimer = window.setTimeout(returnToCenter, 1600);

      const rect = canvas.getBoundingClientRect();
      const headX = rect.left + rect.width * 0.5;
      const headY = rect.top + rect.height * 0.34;

      const x = clamp((clientX - headX) / Math.max(160, window.innerWidth * 0.45), -1, 1);
      const y = clamp((clientY - headY) / Math.max(120, window.innerHeight * 0.45), -1, 1);

      const u = clamp(x / 0.82, -1, 1);
      const eased = Math.sign(u) * (1 - (1 - Math.abs(u)) ** 1.6);

      target =
        eased < 0
          ? IDLE_FRAME + eased * IDLE_FRAME
          : IDLE_FRAME + eased * (FRAME_COUNT - 1 - IDLE_FRAME);

      targetY = y;
    };

    window.addEventListener('mousemove', (e) => updatePointer(e.clientX, e.clientY), { passive: true });
    window.addEventListener('pointermove', (e) => updatePointer(e.clientX, e.clientY), { passive: true });
    document.addEventListener('mouseleave', returnToCenter);

    let lastTime = performance.now();
    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;

      // When scrolled, keep face looking straight and smiling
      const effectiveTarget = smileAlpha > 0.15 ? IDLE_FRAME : target;
      const effectiveTargetY = smileAlpha > 0.15 ? 0 : targetY;

      const k = following && smileAlpha <= 0.15 ? 170 : 55;
      const c = 2 * Math.sqrt(k);
      vel += (k * (effectiveTarget - pos) - c * vel) * dt;
      pos += vel * dt;

      const kP = following && smileAlpha <= 0.15 ? 110 : 50;
      const cP = 2 * Math.sqrt(kP);
      pitchVel += (kP * (effectiveTargetY - pitchPos) - cP * pitchVel) * dt;
      pitchPos += pitchVel * dt;

      // Clean 140ms idle blink every 3.6s when resting at center
      let isBlinking = false;
      if (!following && smileAlpha < 0.1 && Math.abs(pos - IDLE_FRAME) < 0.35) {
        idleTime += dt;
        const mod = idleTime % 3.6;
        isBlinking = mod > 3.45;
      } else {
        idleTime = 0;
      }

      const drawKey = `${pos.toFixed(3)}|${isBlinking ? 1 : 0}|${smileAlpha.toFixed(2)}`;
      if (drawKey !== lastDrawKey) {
        lastDrawKey = drawKey;
        drawFrame(pos, isBlinking, smileAlpha);
      }

      if (avatarWrap) {
        const rotX = (-pitchPos * 6.5).toFixed(2);
        const shiftY = (pitchPos * 5).toFixed(2);
        avatarWrap.style.transform = `perspective(1000px) translate3d(0, ${shiftY}px, 0) rotateX(${rotX}deg)`;
      }

      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }

  // ScrollTrigger Pinned Hero
  if (!reducedMotion) {
    const isMobile = window.innerWidth < 768;
    const tl = gsap.timeline({
      scrollTrigger: {
        trigger: '#scene-1',
        start: 'top top',
        end: isMobile ? '+=90%' : '+=150%',
        pin: true,
        scrub: 1,
        onUpdate: (self) => {
          // Smoothly smile when scrolled
          smileAlpha = clamp(self.progress * 3.5, 0, 1);
        },
      },
    });

    tl.to('.hero-typography', { y: -40, opacity: 0.15, ease: 'power3.out' }, 0)
      .to('#hero-avatar-wrap', { scale: 1.06, opacity: 0.25, ease: 'expo.inOut' }, 0.15)
      .to('#hero-scroll-cue', { opacity: 0, y: 12 }, 0);
  } else {
    ScrollTrigger.refresh();
  }
}
