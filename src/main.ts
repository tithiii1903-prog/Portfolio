import './styles/main.css';
import Lenis from 'lenis';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { portfolioContent } from './content';
import { initPreloader } from './preloader';
import { initCursor } from './cursor';
import { initAtmosphere } from './atmosphere';
import { CinemaAudioEngine } from './audio';
import { initScene1Hero } from './scenes/scene1Hero';
import { initScene2Projector } from './scenes/scene2Projector';
import { initScene3Filmstrip } from './scenes/scene3Filmstrip';
import { initScene4Projects } from './scenes/scene4Projects';
import { initScene5Vinyl } from './scenes/scene5Vinyl';
import { initScene6Tablet } from './scenes/scene6Tablet';
import { initScene7Footer } from './scenes/scene7Footer';

gsap.registerPlugin(ScrollTrigger);

document.title = portfolioContent.meta.siteTitle;

const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

// Smooth scroll with Lenis synced to GSAP ScrollTrigger
if (!reducedMotion) {
  const lenis = new Lenis({
    lerp: 0.08,
    smoothWheel: true,
  });

  lenis.on('scroll', ScrollTrigger.update);
  gsap.ticker.add((time) => {
    lenis.raf(time * 1000);
  });
  gsap.ticker.lagSmoothing(0);
}

const audio = new CinemaAudioEngine();

// Initialize core atmosphere & UI
initCursor(reducedMotion);
initAtmosphere(reducedMotion);

// Initialize all 7 scenes
initScene1Hero(reducedMotion);
initScene2Projector(reducedMotion, audio);
initScene3Filmstrip(reducedMotion, audio);
initScene4Projects(reducedMotion, audio);
initScene5Vinyl(reducedMotion, audio);
initScene6Tablet(reducedMotion, audio);
initScene7Footer();

// Preload hero sprite sheet and dismiss preloader
void initPreloader([
  '/assets/character-hero-strip.webp',
  '/assets/character-blink-frame.webp',
  '/assets/projector.webp',
]).then(() => {
  ScrollTrigger.refresh();
});
