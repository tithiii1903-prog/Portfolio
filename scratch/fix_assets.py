import os
import numpy as np
from PIL import Image, ImageFilter
from process_assets import floodfill_bg_mask, apply_soft_alpha, OUT_DIR


def fix_cassette():
    im = Image.open("assets/src/cassette.jpg").convert("RGB")
    rot = im.rotate(20.5, resample=Image.Resampling.BICUBIC, expand=True, fillcolor=(231, 227, 216))
    r_arr = np.array(rot)
    dark = np.mean(r_arr, axis=2) < 120
    ys = np.where(dark[120:650, 350:1150].any(axis=1))[0] + 120
    xs = np.where(dark[120:650, 350:1150].any(axis=0))[0] + 350
    # Stop just at the bottom edge of the cassette shell (trim hanging tape strands)
    c_crop = rot.crop((int(xs.min()) - 4, int(ys.min()) - 4, int(xs.max()) + 4, int(ys.min()) + 390))
    c_arr = np.array(c_crop)
    seeds = [(2, 2), (c_arr.shape[1] - 3, 2), (2, c_arr.shape[0] - 3), (c_arr.shape[1] - 3, c_arr.shape[0] - 3)]
    bg_mask = floodfill_bg_mask(c_arr, seeds, tol=36)
    c_rgba = apply_soft_alpha(c_crop, bg_mask, feather=1.0)
    c_rgba.save(os.path.join(OUT_DIR, "cassette.webp"), "WEBP", quality=92)
    print(f"Fixed cassette.webp: {c_rgba.size}")


def fix_tonearm():
    im = Image.open("assets/src/vinyl.jpg").convert("RGB")
    arm_crop = im.crop((505, 110, 888, 660))
    a_arr = np.array(arm_crop)
    ah, aw, _ = a_arr.shape
    yy_a, xx_a = np.mgrid[:ah, :aw]
    x1, y1, x2, y2 = 345.0, 35.0, 35.0, 495.0
    dx, dy = x2 - x1, y2 - y1
    t = np.clip(((xx_a - x1) * dx + (yy_a - y1) * dy) / (dx * dx + dy * dy), 0.0, 1.0)
    proj_x = x1 + t * dx
    proj_y = y1 + t * dy
    line_dist = np.sqrt((xx_a - proj_x) ** 2 + (yy_a - proj_y) ** 2)
    lum_a = np.mean(a_arr, axis=2)

    # Tighter corridor near headshell, exclude dark vinyl (< 95) in the disc region
    max_d = np.where(t > 0.8, 28, 38)
    in_corridor = line_dist < max_d
    is_outer_white = (lum_a > 236) & (xx_a > 240)
    is_vinyl_dark = (lum_a < 95) & (xx_a < 290)
    arm_fg = in_corridor & (~is_outer_white) & (~is_vinyl_dark)
    arm_alpha_im = Image.fromarray((arm_fg.astype(np.uint8) * 255), mode="L").filter(ImageFilter.GaussianBlur(0.8))
    arm_rgba = arm_crop.convert("RGBA")
    arm_rgba.putalpha(arm_alpha_im)
    arm_rgba.save(os.path.join(OUT_DIR, "tonearm.webp"), "WEBP", quality=92)
    print("Fixed tonearm.webp")


def fix_projector():
    im = Image.open("assets/src/projecter.jpg").convert("RGB")
    proj_crop = im.crop((0, 0, 200, 360)).convert("RGBA")
    p_arr = np.array(proj_crop)
    h, w, _ = p_arr.shape
    yy, xx = np.mgrid[:h, :w]
    # Keep full solid projector body; softly fade right edge (x=175..200) so no hard seam
    alpha = np.ones((h, w), dtype=np.float32) * 255.0
    right_fade = np.clip((198.0 - xx) / 24.0, 0.0, 1.0)
    # Also fade out the faint purple beam cone in x>175, y=180..270
    alpha = alpha * right_fade
    p_arr[:, :, 3] = alpha.astype(np.uint8)
    Image.fromarray(p_arr, mode="RGBA").save(os.path.join(OUT_DIR, "projector.webp"), "WEBP", quality=92)
    print("Fixed projector.webp")


def fix_pencil():
    im = Image.open("assets/src/tablet-desk.jpg").convert("RGB")
    p_crop = im.crop((445, 855, 736, 995))
    # Rotate -15.5 deg so the stylus is level horizontally!
    p_rot = p_crop.rotate(-15.5, resample=Image.Resampling.BICUBIC, expand=True)
    pr_arr = np.array(p_rot)
    h, w, _ = pr_arr.shape
    sat = np.max(pr_arr, axis=2).astype(np.int16) - np.min(pr_arr, axis=2).astype(np.int16)
    lum = np.mean(pr_arr, axis=2)
    # Find the bright white horizontal band of the pencil
    white_band = (lum > 200) & (sat < 26)
    ys = np.where(white_band[30:h-30, 30:w-30].any(axis=1))[0] + 30
    cy = int(np.median(ys)) if len(ys) else h // 2
    yy, xx = np.mgrid[:h, :w]
    is_pencil = white_band & (np.abs(yy - cy) <= 13) & (xx > 18) & (xx < w - 12)
    alpha_im = Image.fromarray((is_pencil.astype(np.uint8) * 255), mode="L").filter(ImageFilter.GaussianBlur(0.8))
    p_rgba = p_rot.convert("RGBA")
    p_rgba.putalpha(alpha_im)
    bbox = p_rgba.getbbox()
    if bbox:
        p_rgba = p_rgba.crop(bbox)
    p_rgba.save(os.path.join(OUT_DIR, "pencil.webp"), "WEBP", quality=92)
    print(f"Fixed pencil.webp: {p_rgba.size}")


if __name__ == "__main__":
    fix_cassette()
    fix_tonearm()
    fix_projector()
    fix_pencil()
