interface DustMote {
  x: number;
  y: number;
  r: number;
  vx: number;
  vy: number;
  alpha: number;
  blur: number;
}

export function initAtmosphere(reducedMotion: boolean): void {
  // 1. Film Grain (~12fps re-seed)
  const turb = document.getElementById('film-grain-turbulence');
  if (turb && !reducedMotion) {
    let seed = 1;
    setInterval(() => {
      seed = (seed % 97) + 1;
      turb.setAttribute('seed', String(seed));
    }, 84);
  }

  // 2. Dust Particles Canvas
  const canvas = document.getElementById('dust-canvas') as HTMLCanvasElement | null;
  if (canvas && !reducedMotion) {
    const ctx = canvas.getContext('2d');
    if (ctx) {
      const isMobile = window.innerWidth < 768;
      const count = isMobile ? 26 : 64;
      const motes: DustMote[] = [];

      const resize = () => {
        canvas.width = window.innerWidth;
        canvas.height = window.innerHeight;
      };
      resize();
      window.addEventListener('resize', resize);

      for (let i = 0; i < count; i++) {
        motes.push({
          x: Math.random() * canvas.width,
          y: Math.random() * canvas.height,
          r: 0.7 + Math.random() * 1.9,
          vx: (Math.random() - 0.5) * 0.22,
          vy: -0.08 - Math.random() * 0.24,
          alpha: 0.14 + Math.random() * 0.36,
          blur: Math.random() > 0.7 ? 1.5 : 0,
        });
      }

      const drawDust = () => {
        ctx.clearRect(0, 0, canvas.width, canvas.height);

        // Check if projector beam is currently visible on screen to make dust sparkle inside it
        const beam = document.getElementById('projection-beam');
        const beamRect = beam ? beam.getBoundingClientRect() : null;
        const beamActive =
          beamRect && beamRect.bottom > 0 && beamRect.top < window.innerHeight && beamRect.width > 10;

        for (const m of motes) {
          m.x += m.vx;
          m.y += m.vy;
          if (m.y < -10) m.y = canvas.height + 10;
          if (m.x < -10) m.x = canvas.width + 10;
          if (m.x > canvas.width + 10) m.x = -10;

          let alpha = m.alpha;
          if (
            beamActive &&
            beamRect &&
            m.x >= beamRect.left &&
            m.x <= beamRect.right &&
            m.y >= beamRect.top &&
            m.y <= beamRect.bottom
          ) {
            alpha = Math.min(0.9, alpha * 2.4);
          }

          ctx.save();
          if (m.blur > 0) ctx.filter = `blur(${m.blur}px)`;
          ctx.beginPath();
          ctx.arc(m.x, m.y, m.r, 0, Math.PI * 2);
          ctx.fillStyle = `rgba(244, 237, 225, ${alpha.toFixed(3)})`;
          ctx.fill();
          ctx.restore();
        }
        requestAnimationFrame(drawDust);
      };
      requestAnimationFrame(drawDust);
    }
  }

  // 3. Desktop Mouse Parallax (±4deg tilt, ±12px shift)
  const isMobile = window.innerWidth < 768;
  if (!isMobile && !reducedMotion) {
    const targets = Array.from(document.querySelectorAll<HTMLElement>('[data-parallax]'));
    let mx = 0;
    let my = 0;
    let cx = 0;
    let cy = 0;

    window.addEventListener('mousemove', (e) => {
      mx = (e.clientX / window.innerWidth) * 2 - 1; // -1..1
      my = (e.clientY / window.innerHeight) * 2 - 1;
    });

    const updateParallax = () => {
      cx += (mx - cx) * 0.07;
      cy += (my - cy) * 0.07;
      for (const el of targets) {
        const depth = parseFloat(el.dataset.parallax || '1');
        const tx = cx * 12 * depth;
        const ty = cy * 12 * depth;
        const rx = -cy * 4 * depth;
        const ry = cx * 4 * depth;
        el.style.transform = `perspective(1000px) translate3d(${tx.toFixed(2)}px, ${ty.toFixed(2)}px, 0) rotateX(${rx.toFixed(2)}deg) rotateY(${ry.toFixed(2)}deg)`;
      }
      requestAnimationFrame(updateParallax);
    };
    requestAnimationFrame(updateParallax);
  }

  // 4. Letterbox reveal on scroll
  let scrollTimer: number | undefined;
  window.addEventListener(
    'scroll',
    () => {
      if (window.scrollY > 24) {
        document.body.classList.add('is-scrolling');
      } else {
        document.body.classList.remove('is-scrolling');
      }
      window.clearTimeout(scrollTimer);
      scrollTimer = window.setTimeout(() => {
        if (window.scrollY <= 24) document.body.classList.remove('is-scrolling');
      }, 400);
    },
    { passive: true },
  );
}
