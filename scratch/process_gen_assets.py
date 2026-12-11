import os
from collections import deque
import numpy as np
from PIL import Image, ImageFilter

OUT_DIR = "public/assets"
BRAIN_DIR = r"C:\Users\chouh\.gemini\antigravity\brain\fdd72583-71f4-4bf0-9d19-1355905320ab"
os.makedirs(OUT_DIR, exist_ok=True)


def floodfill_bg_mask(arr: np.ndarray, seeds: list[tuple[int, int]], tol: int = 24) -> np.ndarray:
    h, w, _ = arr.shape
    visited = np.zeros((h, w), dtype=bool)
    bg = np.zeros((h, w), dtype=bool)
    q = deque()
    for sx, sy in seeds:
        if 0 <= sx < w and 0 <= sy < h and not visited[sy, sx]:
            visited[sy, sx] = True
            q.append((sx, sy))

    ref = arr[seeds[0][1], seeds[0][0], :3].astype(np.int16)
    rgb = arr[:, :, :3].astype(np.int16)
    diff = np.max(np.abs(rgb - ref), axis=2)

    while q:
        x, y = q.popleft()
        if diff[y, x] <= tol:
            bg[y, x] = True
            for nx, ny in ((x - 1, y), (x + 1, y), (x, y - 1), (x, y + 1)):
                if 0 <= nx < w and 0 <= ny < h and not visited[ny, nx]:
                    visited[ny, nx] = True
                    q.append((nx, ny))
    return bg


def apply_soft_alpha(im: Image.Image, bg_mask: np.ndarray, feather: float = 1.0) -> Image.Image:
    rgba = im.convert("RGBA")
    alpha = (~bg_mask).astype(np.uint8) * 255
    alpha_im = Image.fromarray(alpha, mode="L")
    if feather > 0:
        alpha_im = alpha_im.filter(ImageFilter.GaussianBlur(radius=feather))
        a_np = np.array(alpha_im, dtype=np.float32)
        a_np = np.clip((a_np - 16.0) * (255.0 / 239.0), 0, 255).astype(np.uint8)
        alpha_im = Image.fromarray(a_np, mode="L")
    rgba.putalpha(alpha_im)
    return rgba


def process_projector():
    im = Image.open(os.path.join(BRAIN_DIR, "gen_projector_1797011762772.jpg")).convert("RGB")
    arr = np.array(im)
    h, w, _ = arr.shape
    seeds = [(4, 4), (w - 5, 4), (4, h - 5), (w - 5, h - 5)]
    bg = floodfill_bg_mask(arr, seeds, tol=22)
    rgba = apply_soft_alpha(im, bg, feather=1.0)
    bbox = rgba.getbbox()
    if bbox:
        rgba = rgba.crop(bbox)
    rgba.save(os.path.join(OUT_DIR, "projector.webp"), "WEBP", quality=94)
    pw, ph = rgba.size
    print(f"projector.webp: {rgba.size}")

    # Extract front (right) reel and rear (left) reel centered on their axles
    # In gen_projector cropped: rear reel center ~(14.5%, 24.5%), front reel center ~(61.5%, 22%)
    def extract_reel(cx_pct: float, cy_pct: float, r_pct: float, out_name: str):
        cx, cy, r = int(pw * cx_pct), int(ph * cy_pct), int(pw * r_pct)
        crop = rgba.crop((cx - r, cy - r, cx + r, cy + r))
        c_arr = np.array(crop)
        yy, xx = np.ogrid[:c_arr.shape[0], :c_arr.shape[1]]
        mid = c_arr.shape[0] / 2.0
        dist = np.sqrt((xx - mid) ** 2 + (yy - mid) ** 2)
        c_arr[:, :, 3] = np.minimum(c_arr[:, :, 3], (np.clip((r - 2 - dist) * 1.5, 0, 1) * 255).astype(np.uint8))
        Image.fromarray(c_arr, mode="RGBA").save(os.path.join(OUT_DIR, out_name), "WEBP", quality=92)
        print(f"Saved {out_name}: {crop.size}")

    extract_reel(0.148, 0.242, 0.145, "projector-reel-rear.webp")
    extract_reel(0.618, 0.215, 0.185, "projector-reel-front.webp")


def process_cassette():
    im = Image.open(os.path.join(BRAIN_DIR, "gen_cassette_1797011759420.jpg")).convert("RGB")
    arr = np.array(im)
    h, w, _ = arr.shape
    seeds = [(4, 4), (w - 5, 4), (4, h - 5), (w - 5, h - 5)]
    bg = floodfill_bg_mask(arr, seeds, tol=24)
    rgba = apply_soft_alpha(im, bg, feather=1.0)
    bbox = rgba.getbbox()
    if bbox:
        rgba = rgba.crop(bbox)
    rgba.save(os.path.join(OUT_DIR, "cassette.webp"), "WEBP", quality=94)
    cw, ch = rgba.size
    print(f"cassette.webp: {rgba.size}")

    # Extract circular hub from left reel (~34.5% x, 54% y, r ~ 8.8% cw)
    hx, hy, hr = int(cw * 0.345), int(ch * 0.545), int(cw * 0.088)
    hub = rgba.crop((hx - hr, hy - hr, hx + hr, hy + hr))
    h_arr = np.array(hub)
    yy, xx = np.ogrid[:h_arr.shape[0], :h_arr.shape[1]]
    mid = h_arr.shape[0] / 2.0
    dist = np.sqrt((xx - mid) ** 2 + (yy - mid) ** 2)
    h_arr[:, :, 3] = (np.clip((hr - 1 - dist) * 1.5, 0, 1) * 255).astype(np.uint8)
    Image.fromarray(h_arr, mode="RGBA").save(os.path.join(OUT_DIR, "cassette-hub.webp"), "WEBP", quality=92)
    print(f"cassette-hub.webp: {hub.size}")


def process_vinyl_and_tonearm():
    im = Image.open(os.path.join(BRAIN_DIR, "gen_vinyl_1797011775328.jpg")).convert("RGB")
    arr = np.array(im)
    h, w, _ = arr.shape

    # Left portion has the vinyl disc (x < 0.72*w)
    dark = np.mean(arr[:, :int(w * 0.72)], axis=2) < 120
    ys = np.where(dark.any(axis=1))[0]
    xs = np.where(dark.any(axis=0))[0]
    cx = (int(xs.min()) + int(xs.max())) // 2
    cy = (int(ys.min()) + int(ys.max())) // 2
    r = max(int(xs.max()) - int(xs.min()), int(ys.max()) - int(ys.min())) // 2

    disc_crop = im.crop((cx - r - 4, cy - r - 4, cx + r + 4, cy + r + 4)).convert("RGBA")
    d_arr = np.array(disc_crop)
    yy, xx = np.ogrid[:d_arr.shape[0], :d_arr.shape[1]]
    mid = d_arr.shape[0] / 2.0
    dist = np.sqrt((xx - mid) ** 2 + (yy - mid) ** 2)
    d_arr[:, :, 3] = (np.clip((r - dist) * 1.5, 0, 1) * 255).astype(np.uint8)
    Image.fromarray(d_arr, mode="RGBA").save(os.path.join(OUT_DIR, "vinyl.webp"), "WEBP", quality=94)
    print(f"vinyl.webp: {disc_crop.size}")

    # Right portion has the tonearm (x >= 0.70*w)
    arm_crop = im.crop((int(w * 0.70), int(h * 0.08), int(w * 0.96), int(h * 0.76)))
    a_arr = np.array(arm_crop)
    ah, aw, _ = a_arr.shape
    seeds = [(4, 4), (aw - 5, 4), (4, ah - 5), (aw - 5, ah - 5)]
    bg = floodfill_bg_mask(a_arr, seeds, tol=22)
    arm_rgba = apply_soft_alpha(arm_crop, bg, feather=0.9)
    bbox = arm_rgba.getbbox()
    if bbox:
        arm_rgba = arm_rgba.crop(bbox)
    arm_rgba.save(os.path.join(OUT_DIR, "tonearm.webp"), "WEBP", quality=94)
    print(f"tonearm.webp: {arm_rgba.size}")


def process_postcard():
    im = Image.open(os.path.join(BRAIN_DIR, "gen_postcard_1797011771612.jpg")).convert("RGB")
    # Crop to the postcard paper + subtle shadow (~x: 24%..76%, y: 22%..78%)
    w, h = im.size
    crop = im.crop((int(w * 0.245), int(h * 0.225), int(w * 0.755), int(h * 0.775)))
    crop.save(os.path.join(OUT_DIR, "postcard-paper.webp"), "WEBP", quality=94)
    print(f"postcard-paper.webp: {crop.size}")


def process_tablet_and_pencil():
    im = Image.open(os.path.join(BRAIN_DIR, "gen_tablet_desk_1797011760563.jpg")).convert("RGB")
    im.save(os.path.join(OUT_DIR, "tablet-desk.webp"), "WEBP", quality=94)
    w, h = im.size
    print(f"tablet-desk.webp: {im.size}")

    # Pencil rests at bottom right (x: 53%..85%, y: 78%..93%)
    p_crop = im.crop((int(w * 0.53), int(h * 0.78), int(w * 0.85), int(h * 0.93)))
    p_rot = p_crop.rotate(-14.0, resample=Image.Resampling.BICUBIC, expand=True)
    pr_arr = np.array(p_rot)
    ph, pw, _ = pr_arr.shape
    sat = np.max(pr_arr, axis=2).astype(np.int16) - np.min(pr_arr, axis=2).astype(np.int16)
    lum = np.mean(pr_arr, axis=2)
    white_band = (lum > 195) & (sat < 28)
    ys = np.where(white_band[int(ph * 0.25):int(ph * 0.75), int(pw * 0.15):int(pw * 0.85)].any(axis=1))[0] + int(ph * 0.25)
    cy = int(np.median(ys)) if len(ys) else ph // 2
    yy, xx = np.mgrid[:ph, :pw]
    is_pencil = white_band & (np.abs(yy - cy) <= int(ph * 0.12))
    alpha_im = Image.fromarray((is_pencil.astype(np.uint8) * 255), mode="L").filter(ImageFilter.GaussianBlur(0.8))
    p_rgba = p_rot.convert("RGBA")
    p_rgba.putalpha(alpha_im)
    bbox = p_rgba.getbbox()
    if bbox:
        p_rgba = p_rgba.crop(bbox)
    p_rgba.save(os.path.join(OUT_DIR, "pencil.webp"), "WEBP", quality=94)
    print(f"pencil.webp: {p_rgba.size}")


if __name__ == "__main__":
    process_projector()
    process_cassette()
    process_vinyl_and_tonearm()
    process_postcard()
    process_tablet_and_pencil()
    print("All generated studio assets processed!")
