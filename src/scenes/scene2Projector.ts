import gsap from 'gsap';
import { portfolioContent } from '../content';
import type { CinemaAudioEngine } from '../audio';

export function initScene2Projector(reducedMotion: boolean, audio: CinemaAudioEngine): void {
  const titleEl = document.getElementById('projector-title');
  const yearsEl = document.getElementById('projector-years');
  const introEl = document.getElementById('projector-intro');

  if (titleEl) titleEl.textContent = portfolioContent.projector.title;
  if (yearsEl) yearsEl.textContent = portfolioContent.projector.yearRange;
  if (introEl) introEl.textContent = portfolioContent.projector.intro;

  if (reducedMotion) return;

  const frontReel = document.getElementById('projector-reel-front');
  const rearReel = document.getElementById('projector-reel-rear');
  const screenEl = document.getElementById('projection-screen');
  const rippleDisp = document.getElementById('screen-ripple-disp');

  // Continuous reel rotation (pauses when off-screen)
  const frontSpin = frontReel
    ? gsap.to(frontReel, { rotation: 360, duration: 4.2, ease: 'none', repeat: -1, paused: true })
    : null;
  const rearSpin = rearReel
    ? gsap.to(rearReel, { rotation: 360, duration: 3.3, ease: 'none', repeat: -1, paused: true })
    : null;

  // Lamp warm-up flicker when entering Scene 2
  const playWarmup = () => {
    if (!screenEl) return;
    gsap
      .timeline()
      .set(screenEl, { opacity: 0.15 })
      .to(screenEl, { opacity: 0.85, duration: 0.08 })
      .to(screenEl, { opacity: 0.25, duration: 0.07 })
      .to(screenEl, { opacity: 0.92, duration: 0.09 })
      .to(screenEl, { opacity: 0.55, duration: 0.08 })
      .to(screenEl, { opacity: 1, duration: 0.35, ease: 'power3.out' });
  };

  const isMobile = window.innerWidth < 768;
  const tl = gsap.timeline({
    scrollTrigger: {
      trigger: '#scene-2',
      start: 'top top',
      end: isMobile ? '+=100%' : '+=150%',
      pin: true,
      scrub: 1,
      onEnter: () => {
        frontSpin?.play();
        rearSpin?.play();
        playWarmup();
        audio.setActiveScene('projector');
      },
      onEnterBack: () => {
        frontSpin?.play();
        rearSpin?.play();
        audio.setActiveScene('projector');
      },
      onLeave: () => {
        frontSpin?.pause();
        rearSpin?.pause();
      },
      onLeaveBack: () => {
        frontSpin?.pause();
        rearSpin?.pause();
      },
    },
  });

  // Camera glides past beam toward screen; projector slides off-left
  tl.to('#projector-rig', { xPercent: -45, opacity: 0.25, ease: 'expo.inOut' }, 0)
    .to('#projection-beam', { opacity: 0.12, scaleX: 1.35, ease: 'expo.inOut' }, 0)
    .to('#projection-screen-wrap', { scale: isMobile ? 1.05 : 1.18, x: isMobile ? 0 : '-12vw', ease: 'power3.out' }, 0)
    // Out-transition: film ripple + compress into horizontal band
    .to(
      { val: 0 },
      {
        val: 34,
        duration: 0.25,
        onUpdate: function () {
          rippleDisp?.setAttribute('scale', String(Math.round(this.targets()[0].val)));
        },
      },
      0.7,
    )
    .to('#projection-screen-wrap', { scaleY: 0.24, scaleX: 1.32, opacity: 0.15, ease: 'expo.inOut' }, 0.78);
}
