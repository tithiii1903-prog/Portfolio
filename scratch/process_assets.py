import os
import glob
from collections import deque
import numpy as np
from PIL import Image, ImageFilter, ImageDraw

OUT_DIR = "public/assets"
os.makedirs(OUT_DIR, exist_ok=True)


def floodfill_bg_mask(arr: np.ndarray, seeds: list[tuple[int, int]], tol: int = 28) -> np.ndarray:
    """Return boolean mask of background pixels connected to seed points."""
    h, w, _ = arr.shape
    visited = np.zeros((h, w), dtype=bool)
    bg = np.zeros((h, w), dtype=bool)
    q = deque()
    for sx, sy in seeds:
        if 0 <= sx < w and 0 <= sy < h and not visited[sy, sx]:
            visited[sy, sx] = True
            q.append((sx, sy))

    # Reference color from first seed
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


def apply_soft_alpha(im: Image.Image, bg_mask: np.ndarray, feather: float = 1.2) -> Image.Image:
    rgba = im.convert("RGBA")
    alpha = (~bg_mask).astype(np.uint8) * 255
    alpha_im = Image.fromarray(alpha, mode="L")
    if feather > 0:
        alpha_im = alpha_im.filter(ImageFilter.GaussianBlur(radius=feather))
        # Tighten slightly to avoid halo
        a_np = np.array(alpha_im, dtype=np.float32)
        a_np = np.clip((a_np - 20.0) * (255.0 / 235.0), 0, 255).astype(np.uint8)
        alpha_im = Image.fromarray(a_np, mode="L")
    rgba.putalpha(alpha_im)
    return rgba


def build_character_sprite():
    print("Building character sprite sheet...")
    files = sorted(glob.glob("scratch/all_frames/f_*.png"))
    # Sample 48 frames evenly across the 240 frames (WebP max width = 16383px)
    indices = np.linspace(0, len(files) - 1, 48, dtype=int)
    fw, fh = 340, 382  # 48 * 340 = 16320px <= 16383px
    sheet = Image.new("RGBA", (fw * len(indices), fh), (0, 0, 0, 0))

    for i, idx in enumerate(indices):
        im = Image.open(files[idx]).convert("RGB")
        # Crop centered around character (x=320..960, y=0..720)
        cropped = im.crop((320, 0, 960, 720))
        arr = np.array(cropped)
        seeds = [(2, 2), (637, 2), (2, 300), (637, 300)]
        bg_mask = floodfill_bg_mask(arr, seeds, tol=22)
        rgba = apply_soft_alpha(cropped, bg_mask, feather=1.0)

        # Smoothly fade out the white desk strip at the bottom (y=650..720)
        r_arr = np.array(rgba)
        for y in range(655, 720):
            t = 1.0 - (y - 655) / 65.0
            r_arr[y, :, 3] = (r_arr[y, :, 3].astype(np.float32) * max(0.0, t)).astype(np.uint8)
        rgba = Image.fromarray(r_arr, mode="RGBA")
        resized = rgba.resize((fw, fh), Image.Resampling.LANCZOS)
        sheet.paste(resized, (i * fw, 0))

        # Save middle-ish idle frame (frame ~24 or frame 0)
        if i == 0:
            rgba.save(os.path.join(OUT_DIR, "character-idle.webp"), "WEBP", quality=90)

    sheet.save(os.path.join(OUT_DIR, "character-sprite.webp"), "WEBP", quality=84, method=4)
    print(f"Saved character-sprite.webp: {sheet.size}, frames={len(indices)}")


def process_filmstrip():
    print("Processing filmstrip...")
    im = Image.open("assets/src/filmstrip.jpg").convert("RGB")
    arr = np.array(im)
    # Find non-white rows
    non_white = np.any(arr < 220, axis=2)
    ys = np.where(non_white.any(axis=1))[0]
    xs = np.where(non_white.any(axis=0))[0]
    crop = im.crop((int(xs.min()), int(ys.min()), int(xs.max()) + 1, int(ys.max()) + 1))
    c_arr = np.array(crop)
    # Make bright white pixels transparent so frames & sprocket holes are see-through
    lum = (0.299 * c_arr[:, :, 0] + 0.587 * c_arr[:, :, 1] + 0.114 * c_arr[:, :, 2])
    alpha = np.clip((245.0 - lum) * (255.0 / 65.0), 0, 255).astype(np.uint8)
    rgba = crop.convert("RGBA")
    rgba.putalpha(Image.fromarray(alpha, mode="L"))
    rgba.save(os.path.join(OUT_DIR, "filmstrip.webp"), "WEBP", quality=92)
    print(f"Saved filmstrip.webp: {rgba.size}")


def process_postcard():
    print("Processing postcard-paper...")
    im = Image.open("assets/src/postcard-paper.jpeg").convert("RGB")
    arr = np.array(im)
    seeds = [(5, 5), (arr.shape[1] - 5, 5), (5, arr.shape[0] - 5), (arr.shape[1] - 5, arr.shape[0] - 5)]
    bg_mask = floodfill_bg_mask(arr, seeds, tol=18)
    rgba = apply_soft_alpha(im, bg_mask, feather=1.0)
    bbox = rgba.getbbox()
    if bbox:
        rgba = rgba.crop(bbox)
    rgba.save(os.path.join(OUT_DIR, "postcard-paper.webp"), "WEBP", quality=92)
    print(f"Saved postcard-paper.webp: {rgba.size}")


def process_vinyl_and_tonearm():
    print("Processing vinyl & tonearm...")
    im = Image.open("assets/src/vinyl.jpg").convert("RGB")
    arr = np.array(im)
    h, w, _ = arr.shape

    # 1. Extract tonearm from the right side by floodfilling white background, then masking the arm
    # Tonearm sits in roughly x > 500, y in 110..660. Let's save a clean circular vinyl disc first!
    # Find vinyl disc bounding box (leftmost, topmost, bottommost dark pixels)
    dark = np.mean(arr, axis=2) < 180
    # Left edge of disc is around x=15, top around y=18, bottom around y=812
    ys_left = np.where(dark[:, :450].any(axis=1))[0]
    xs_top = np.where(dark[:400, :500].any(axis=0))[0]
    cx = 414
    cy = (int(ys_left.min()) + int(ys_left.max())) // 2
    radius = (int(ys_left.max()) - int(ys_left.min())) // 2 - 2

    # Build clean circular vinyl by mirroring/cloning the clean left half onto any tonearm-occluded right pixels?
    # Even simpler & photorealistic: keep the real vinyl disc, and for the tonearm region on the right,
    # copy the symmetric opposite side (180-deg rotated) ONLY where the chrome tonearm sits, so the disc spins cleanly without a baked-in tonearm!
    disc_size = radius * 2 + 16
    disc = Image.new("RGBA", (disc_size, disc_size), (0, 0, 0, 0))
    crop_box = (cx - radius - 8, cy - radius - 8, cx + radius + 8, cy + radius + 8)
    disc_rgb = im.crop(crop_box).convert("RGBA")
    d_arr = np.array(disc_rgb)

    # Circular alpha mask
    yy, xx = np.ogrid[:disc_size, :disc_size]
    center = disc_size // 2
    dist = np.sqrt((xx - center) ** 2 + (yy - center) ** 2)
    circ_alpha = np.clip((radius - dist) * 1.5, 0, 1) * 255.0

    # Replace the chrome tonearm pixels on the right side (x > center + 60) with rotated groove texture from opposite side
    rot_arr = np.rot90(d_arr, 2)
    # Tonearm is bright chrome/silver (high brightness & low saturation) inside the disc on the right half
    bright_arm = (np.mean(d_arr[:, :, :3], axis=2) > 105) & (dist > 125) & (xx > center + 40)
    # Dilate bright_arm slightly to cover the arm shadow
    arm_mask_im = Image.fromarray((bright_arm.astype(np.uint8) * 255), mode="L").filter(ImageFilter.MaxFilter(15))
    arm_mask_im = arm_mask_im.filter(ImageFilter.GaussianBlur(3.0))
    arm_blend = (np.array(arm_mask_im, dtype=np.float32) / 255.0)[:, :, None]
    d_arr[:, :, :3] = (d_arr[:, :, :3] * (1.0 - arm_blend) + rot_arr[:, :, :3] * arm_blend).astype(np.uint8)
    d_arr[:, :, 3] = circ_alpha.astype(np.uint8)
    disc = Image.fromarray(d_arr, mode="RGBA")
    disc.save(os.path.join(OUT_DIR, "vinyl.webp"), "WEBP", quality=92)
    print(f"Saved vinyl.webp: {disc.size}")

    # 2. Extract tonearm from vinyl.jpg (x=505..888, y=110..660)
    arm_crop = im.crop((505, 110, 888, 660))
    a_arr = np.array(arm_crop)
    # Tonearm is bright metallic silver against either white outer bg or dark black vinyl
    # Keep pixels that are silver/chrome along the diagonal from top-right (335, 35) to bottom-left (40, 495)
    ah, aw, _ = a_arr.shape
    yy_a, xx_a = np.mgrid[:ah, :aw]
    # Distance to line segment from (345, 35) to (35, 495)
    x1, y1, x2, y2 = 345.0, 35.0, 35.0, 495.0
    dx, dy = x2 - x1, y2 - y1
    t = np.clip(((xx_a - x1) * dx + (yy_a - y1) * dy) / (dx * dx + dy * dy), 0.0, 1.0)
    proj_x = x1 + t * dx
    proj_y = y1 + t * dy
    line_dist = np.sqrt((xx_a - proj_x) ** 2 + (yy_a - proj_y) ** 2)

    lum_a = np.mean(a_arr, axis=2)
    # Inside white outer area, tonearm is darker than 240; inside black vinyl area, tonearm is brighter than 55
    in_corridor = line_dist < 44
    is_outer_white = (lum_a > 238) & (xx_a > 240)
    is_vinyl_dark = (lum_a < 58) & (xx_a < 290)
    arm_fg = in_corridor & (~is_outer_white) & (~is_vinyl_dark)
    arm_alpha_im = Image.fromarray((arm_fg.astype(np.uint8) * 255), mode="L").filter(ImageFilter.GaussianBlur(0.8))
    arm_rgba = arm_crop.convert("RGBA")
    arm_rgba.putalpha(arm_alpha_im)
    arm_rgba.save(os.path.join(OUT_DIR, "tonearm.webp"), "WEBP", quality=92)
    print(f"Saved tonearm.webp: {arm_rgba.size}")


def process_cassette():
    print("Processing cassette & hubs...")
    im = Image.open("assets/src/cassette.jpg").convert("RGB")
    # Cassette is tilted ~+20.5 deg clockwise in the upper right; rotate -20.5 deg to level it
    rot = im.rotate(20.5, resample=Image.Resampling.BICUBIC, expand=True, fillcolor=(231, 227, 216))
    # Find the dark cassette body in the rotated image
    r_arr = np.array(rot)
    # Crop roughly where the cassette body sits (upper-right quadrant)
    # Let's locate dark pixels in y=100..650, x=350..1150
    dark = np.mean(r_arr, axis=2) < 120
    ys = np.where(dark[120:650, 350:1150].any(axis=1))[0] + 120
    xs = np.where(dark[120:650, 350:1150].any(axis=0))[0] + 350
    pad = 8
    c_crop = rot.crop((int(xs.min()) - pad, int(ys.min()) - pad, int(xs.max()) + pad, int(ys.max()) + pad))
    c_arr = np.array(c_crop)
    # Floodfill light background from corners
    seeds = [(2, 2), (c_arr.shape[1] - 3, 2), (2, c_arr.shape[0] - 3), (c_arr.shape[1] - 3, c_arr.shape[0] - 3)]
    bg_mask = floodfill_bg_mask(c_arr, seeds, tol=36)
    c_rgba = apply_soft_alpha(c_crop, bg_mask, feather=1.0)
    c_rgba.save(os.path.join(OUT_DIR, "cassette.webp"), "WEBP", quality=92)
    print(f"Saved cassette.webp: {c_rgba.size}")

    # Extract a circular hub from the right reel (brighter/clearer) or left reel
    cw, ch = c_rgba.size
    # In a standard leveled cassette, left hub is ~29.5% x, 41% y; right hub is ~70.5% x, 41% y
    hx, hy = int(cw * 0.295), int(ch * 0.415)
    hr = int(cw * 0.088)
    hub_crop = c_rgba.crop((hx - hr, hy - hr, hx + hr, hy + hr))
    h_arr = np.array(hub_crop)
    hyy, hxx = np.ogrid[:h_arr.shape[0], :h_arr.shape[1]]
    hc = h_arr.shape[0] / 2.0
    hdist = np.sqrt((hxx - hc) ** 2 + (hyy - hc) ** 2)
    h_alpha = np.clip((hr - hdist) * 1.5, 0, 1) * 255.0
    h_arr[:, :, 3] = h_alpha.astype(np.uint8)
    hub_im = Image.fromarray(h_arr, mode="RGBA")
    hub_im.save(os.path.join(OUT_DIR, "cassette-hub.webp"), "WEBP", quality=92)
    print(f"Saved cassette-hub.webp: {hub_im.size}")


def process_projector():
    print("Processing projector & reels...")
    im = Image.open("assets/src/projecter.jpg").convert("RGB")
    # Left side has the projector (x=0..225, y=0..360)
    proj_crop = im.crop((0, 0, 225, 360))
    p_arr = np.array(proj_crop)
    # Dark room background around projector is very dark (< 22)
    lum = np.mean(p_arr, axis=2)
    seeds = [(2, 2), (222, 2), (222, 357), (222, 180)]
    bg_mask = floodfill_bg_mask(p_arr, seeds, tol=22)
    p_rgba = apply_soft_alpha(proj_crop, bg_mask, feather=1.5)
    p_rgba.save(os.path.join(OUT_DIR, "projector.webp"), "WEBP", quality=92)
    print(f"Saved projector.webp: {p_rgba.size}")

    # Extract front reel (x=18..142, y=6..196) and de-elliptify or keep as clean elliptical-masked reel
    # Center of front reel in projecter.jpg is roughly (80, 101), rx=61, ry=94
    reel_crop = proj_crop.crop((18, 6, 142, 196))
    # Stretch horizontally to circularize so CSS rotate() spins a true circle, then container applies scaleX(0.65) for perspective!
    reel_circ = reel_crop.resize((190, 190), Image.Resampling.LANCZOS)
    rc_arr = np.array(reel_circ.convert("RGBA"))
    ryy, rxx = np.ogrid[:190, :190]
    rdist = np.sqrt((rxx - 95.0) ** 2 + (ryy - 95.0) ** 2)
    ralpha = np.clip((92.0 - rdist) * 1.5, 0, 1) * 255.0
    rc_arr[:, :, 3] = ralpha.astype(np.uint8)
    Image.fromarray(rc_arr, mode="RGBA").save(os.path.join(OUT_DIR, "projector-reel.webp"), "WEBP", quality=92)
    print("Saved projector-reel.webp: (190, 190)")


def process_tablet_and_pencil():
    print("Processing tablet-desk & pencil...")
    im = Image.open("assets/src/tablet-desk.jpg").convert("RGB")
    im.save(os.path.join(OUT_DIR, "tablet-desk.webp"), "WEBP", quality=92)

    # Extract white pencil from bottom right (x=445..736, y=855..995)
    p_crop = im.crop((445, 855, 736, 995))
    # Rotate ~13.5 deg clockwise so pencil is horizontal for easy GSAP animation
    p_rot = p_crop.rotate(13.5, resample=Image.Resampling.BICUBIC, expand=True)
    pr_arr = np.array(p_rot)
    # White stylus is bright (> 200) and low-saturation compared to warm oak desk
    sat = np.max(pr_arr, axis=2).astype(np.int16) - np.min(pr_arr, axis=2).astype(np.int16)
    lum = np.mean(pr_arr, axis=2)
    is_pencil = (lum > 188) & (sat < 36)
    # Keep largest connected component or central band (y in 45..115)
    h, w = is_pencil.shape
    yy, xx = np.mgrid[:h, :w]
    is_pencil = is_pencil & (yy > 40) & (yy < 120) & (xx > 12) & (xx < w - 12)
    alpha_im = Image.fromarray((is_pencil.astype(np.uint8) * 255), mode="L").filter(ImageFilter.GaussianBlur(0.8))
    p_rgba = p_rot.convert("RGBA")
    p_rgba.putalpha(alpha_im)
    bbox = p_rgba.getbbox()
    if bbox:
        p_rgba = p_rgba.crop(bbox)
    p_rgba.save(os.path.join(OUT_DIR, "pencil.webp"), "WEBP", quality=92)
    print(f"Saved pencil.webp: {p_rgba.size}")


if __name__ == "__main__":
    build_character_sprite()
    process_filmstrip()
    process_postcard()
    process_vinyl_and_tonearm()
    process_cassette()
    process_projector()
    process_tablet_and_pencil()
    print("All assets processed successfully!")
