export function initCursor(reducedMotion: boolean): void {
  const root = document.getElementById('cursor-root');
  const dot = document.getElementById('cursor-dot');
  const halo = document.getElementById('cursor-halo');
  const canvas = document.getElementById('cursor-trail-canvas') as HTMLCanvasElement | null;

  const isTouch = window.matchMedia('(hover: none), (pointer: coarse)').matches;
  if (!root || !dot || !halo || !canvas || isTouch || reducedMotion) {
    if (root) root.style.display = 'none';
    return;
  }

  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const resize = () => {
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
  };
  resize();
  window.addEventListener('resize', resize);

  let targetX = window.innerWidth / 2;
  let targetY = window.innerHeight / 2;
  let haloX = targetX;
  let haloY = targetY;

  const trail: Array<{ x: number; y: number }> = [];
  const MAX_TRAIL = 10;

  window.addEventListener('mousemove', (e) => {
    targetX = e.clientX;
    targetY = e.clientY;
    dot.style.transform = `translate3d(${targetX}px, ${targetY}px, 0)`;

    const targetEl = e.target as HTMLElement | null;
    const isInteractive = Boolean(targetEl?.closest('a, button, .interactive, [role="button"]'));
    root.classList.toggle('is-hover', isInteractive);
  });

  const tick = () => {
    haloX += (targetX - haloX) * 0.16;
    haloY += (targetY - haloY) * 0.16;
    halo.style.transform = `translate3d(${haloX}px, ${haloY}px, 0)`;

    trail.unshift({ x: targetX, y: targetY });
    if (trail.length > MAX_TRAIL) trail.pop();

    ctx.clearRect(0, 0, canvas.width, canvas.height);
    for (let i = 1; i < trail.length; i++) {
      const p = trail[i];
      const alpha = (1 - i / MAX_TRAIL) * 0.28;
      const radius = (1 - i / MAX_TRAIL) * 3.5;
      ctx.beginPath();
      ctx.arc(p.x, p.y, radius, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(230, 201, 137, ${alpha.toFixed(3)})`;
      ctx.fill();
    }

    requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
}
