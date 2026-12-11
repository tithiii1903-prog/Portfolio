# Analog Cinema — Scroll-Driven Portfolio

A single-page, scroll-driven cinematic portfolio built with **Vite**, **TypeScript**, **Tailwind CSS**, **Lenis**, and **GSAP + ScrollTrigger**.

## 1. Running Locally

```bash
npm install
npm run dev
```

Build for production:

```bash
npm run build
npm run preview
```

## 2. Editing Content

All editable copy—name, role, skills, projects, certificate metadata, social links, and feedback endpoint—lives in [`src/content.ts`](src/content.ts).

## 3. Swapping Assets

Processed layered WebP assets live in `/public/assets/`:

- `character-sprite.webp` (48-frame horizontal sprite sheet extracted from `assets/src/character-animation.mp4` via FFmpeg)
- `projector.webp` & `projector-reel.webp`
- `filmstrip.webp`
- `cassette.webp` & `cassette-hub.webp`
- `postcard-paper.webp`
- `vinyl.webp` & `tonearm.webp`
- `tablet-desk.webp` & `pencil.webp`

### Adding Missing Optional Assets

- **Project thumbnails**: Drop `project-1.jpg`, `project-2.jpg`, `project-3.jpg` into `/public/assets/` and set `thumbnail: '/assets/project-1.jpg'` in `src/content.ts`.
- **Certificate label**: Drop `certificate.png` into `/public/assets/` and set `certificate.image: '/assets/certificate.png'` in `src/content.ts`.
- **Scene Audio (optional, off by default)**: Drop `ambient.mp3`, `projector.mp3`, `film.mp3`, `tape.mp3`, `vinyl.mp3`, and `ink.mp3` into `/public/audio/`.

## 4. Adjusting Pivot Points & Tablet Screen Corners

All rotating pivots and perspective overlays are exposed as CSS custom properties in `:root` inside [`src/styles/main.css`](src/styles/main.css):

```css
/* Projector & Cassette Pivots */
--reel-front-x: 40%;
--reel-front-y: 28%;
--reel-rear-x: 82%;
--reel-rear-y: 37%;

--cassette-hub-left-x: 29.5%;
--cassette-hub-left-y: 41.5%;
--cassette-hub-right-x: 70.5%;
--cassette-hub-right-y: 41.5%;

--tonearm-pivot-x: 86%;
--tonearm-pivot-y: 12%;

/* Tablet Screen Overlay Alignment */
--tablet-screen-left: 22.8%;
--tablet-screen-top: 25.4%;
--tablet-screen-width: 53.6%;
--tablet-screen-height: 55.2%;
--tablet-screen-rotate: -2.2deg;
--tablet-screen-skew-y: -2.6deg;
```

## 5. Deploying to Vercel or Netlify

### Vercel
1. Push this repository to GitHub/GitLab.
2. Import the project in Vercel.
3. Build command: `npm run build`, Output directory: `dist`.

### Netlify
1. Connect your repository in Netlify.
2. Build command: `npm run build`, Publish directory: `dist`.
