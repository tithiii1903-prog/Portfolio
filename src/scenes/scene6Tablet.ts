import gsap from 'gsap';
import { portfolioContent } from '../content';
import type { CinemaAudioEngine } from '../audio';

export function initScene6Tablet(reducedMotion: boolean, audio: CinemaAudioEngine): void {
  const canvas = document.getElementById('tablet-draw-canvas') as HTMLCanvasElement | null;
  const clearBtn = document.getElementById('tablet-clear-btn');
  const sendBtn = document.getElementById('tablet-send-btn');
  const nameInput = document.getElementById('tablet-name-input') as HTMLInputElement | null;
  const statusEl = document.getElementById('tablet-status');
  const demoSvg = document.getElementById('demo-handwriting-svg');
  const demoPath = document.getElementById('demo-handwriting-path') as SVGPathElement | null;
  const sentPlane = document.getElementById('sent-plane-svg');
  const pencil = document.getElementById('tablet-pencil');

  if (nameInput) nameInput.placeholder = portfolioContent.feedback.placeholderName;
  if (!canvas) return;

  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const resizeCanvas = () => {
    const rect = canvas.getBoundingClientRect();
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = Math.max(1, Math.floor(rect.width * dpr));
    canvas.height = Math.max(1, Math.floor(rect.height * dpr));
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.strokeStyle = '#F4EDE1';
    ctx.lineWidth = 2.4;
  };
  resizeCanvas();
  window.addEventListener('resize', resizeCanvas);

  let drawing = false;
  let hasDrawn = false;
  let lastPt: { x: number; y: number } | null = null;

  const getPt = (e: PointerEvent) => {
    const r = canvas.getBoundingClientRect();
    return { x: e.clientX - r.left, y: e.clientY - r.top };
  };

  canvas.addEventListener('pointerdown', (e) => {
    if (!hasDrawn && demoSvg) {
      gsap.to(demoSvg, { opacity: 0, duration: 0.25 });
    }
    hasDrawn = true;
    drawing = true;
    lastPt = getPt(e);
    canvas.setPointerCapture(e.pointerId);
  });

  canvas.addEventListener('pointermove', (e) => {
    if (!drawing || !lastPt) return;
    const pt = getPt(e);
    const midX = (lastPt.x + pt.x) / 2;
    const midY = (lastPt.y + pt.y) / 2;
    ctx.beginPath();
    ctx.moveTo(lastPt.x, lastPt.y);
    ctx.quadraticCurveTo(lastPt.x, lastPt.y, midX, midY);
    ctx.stroke();
    lastPt = pt;
  });

  const endDraw = () => {
    drawing = false;
    lastPt = null;
  };
  canvas.addEventListener('pointerup', endDraw);
  canvas.addEventListener('pointercancel', endDraw);

  clearBtn?.addEventListener('click', () => {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    if (statusEl) statusEl.textContent = '';
    if (sentPlane) gsap.set(sentPlane, { opacity: 0, x: 0, y: 0 });
  });

  sendBtn?.addEventListener('click', async () => {
    const pngData = canvas.toDataURL('image/png');
    const senderName = nameInput?.value.trim() || 'Anonymous';
    if (statusEl) statusEl.textContent = 'Sending...';

    if (portfolioContent.feedback.endpoint) {
      try {
        await fetch(portfolioContent.feedback.endpoint, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ name: senderName, drawingPng: pngData }),
        });
      } catch {
        // Still show gentle confirmation in UI
      }
    }

    // Ink fades into paper-plane line
    gsap.to(canvas, { opacity: 0.15, duration: 0.35 });
    if (sentPlane) {
      gsap.fromTo(
        sentPlane,
        { opacity: 0, x: -20, y: 12, scale: 0.85 },
        { opacity: 1, x: 18, y: -12, scale: 1, duration: 0.8, ease: 'power3.out' },
      );
    }
    if (statusEl) statusEl.textContent = 'Note sent ✓';
  });

  if (reducedMotion) return;

  // Auto-demo on scroll-in
  let demoPlayed = false;
  const runDemo = () => {
    if (demoPlayed || hasDrawn || !demoPath || !pencil) return;
    demoPlayed = true;
    const len = demoPath.getTotalLength();
    gsap.set(demoPath, { strokeDasharray: len, strokeDashoffset: len });

    gsap
      .timeline()
      .to(pencil, { left: '30%', top: '42%', rotation: -28, duration: 0.7, ease: 'power3.out' })
      .to(demoPath, { strokeDashoffset: 0, duration: 1.8, ease: 'power1.inOut' })
      .to(pencil, { left: '66%', top: '40%', duration: 1.8, ease: 'power1.inOut' }, '<')
      .to(pencil, { left: '60%', top: '78%', rotation: -16, duration: 0.7, ease: 'power3.inOut' });
  };

  const isMobile = window.innerWidth < 768;
  gsap.timeline({
    scrollTrigger: {
      trigger: '#scene-6',
      start: 'top top',
      end: isMobile ? '+=100%' : '+=150%',
      pin: true,
      scrub: 1,
      onEnter: () => {
        runDemo();
        audio.setActiveScene('ink');
      },
      onEnterBack: () => {
        audio.setActiveScene('ink');
      },
    },
  });
}
