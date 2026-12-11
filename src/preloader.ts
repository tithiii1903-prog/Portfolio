export function initPreloader(assetUrls: string[]): Promise<void> {
  const preloader = document.getElementById('preloader');
  const bar = document.getElementById('preloader-bar');
  if (!preloader || !bar) return Promise.resolve();

  let loaded = 0;
  const total = Math.max(1, assetUrls.length);

  const updateBar = () => {
    const pct = Math.min(100, Math.round((loaded / total) * 100));
    bar.style.width = `${pct}%`;
  };

  const loadImage = (url: string) =>
    new Promise<void>((resolve) => {
      const img = new Image();
      img.onload = () => {
        loaded += 1;
        updateBar();
        resolve();
      };
      img.onerror = () => {
        loaded += 1;
        updateBar();
        resolve();
      };
      img.src = url;
    });

  // Ensure preloader never blocks indefinitely
  const timeout = new Promise<void>((resolve) => setTimeout(resolve, 4500));

  return Promise.race([Promise.all(assetUrls.map(loadImage)).then(() => undefined), timeout]).then(
    () => {
      bar.style.width = '100%';
      setTimeout(() => {
        preloader.classList.add('is-done');
        preloader.setAttribute('aria-hidden', 'true');
      }, 220);
    },
  );
}
