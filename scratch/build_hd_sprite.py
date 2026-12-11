import os
import glob
from collections import deque
import numpy as np
from PIL import Image, ImageFilter

OUT_DIR = "public/assets"
os.makedirs(OUT_DIR, exist_ok=True)


def floodfill_white_bg(arr: np.ndarray, tol: int = 16) -> np.ndarray:
    h, w, _ = arr.shape
    visited = np.zeros((h, w), dtype=bool)
    bg = np.zeros((h, w), dtype=bool)
    q = deque()
    seeds = [(2, 2), (w - 3, 2), (2, 260), (w - 3, 260)]
    for sx, sy in seeds:
        visited[sy, sx] = True
        q.append((sx, sy))

    rgb = arr[:, :, :3].astype(np.int16)
    diff = np.max(255 - rgb, axis=2)
    while q:
        x, y = q.popleft()
        if diff[y, x] <= tol:
            bg[y, x] = True
            for nx, ny in ((x - 1, y), (x + 1, y), (x, y - 1), (x, y + 1)):
                if 0 <= nx < w and 0 <= ny < h and not visited[ny, nx]:
                    visited[ny, nx] = True
                    q.append((nx, ny))
    return bg


def main():
    files = sorted(glob.glob("scratch/all_frames/f_*.png"))
    # Continuous Left-to-Center-to-Right gaze arc: frames 43..82 (40 consecutive frames!)
    # Frame 43 = Far Left, Frame 62 = Center/Front (Idle), Frame 82 = Far Right
    indices = list(range(43, 83))
    fw, fh = 640, 720
    frames_per_strip = 16  # 3 strips: 16, 16, 8

    for strip_idx in range(3):
        chunk = indices[strip_idx * frames_per_strip : (strip_idx + 1) * frames_per_strip]
        strip = Image.new("RGBA", (fw * len(chunk), fh), (0, 0, 0, 0))
        for i, idx in enumerate(chunk):
            im = Image.open(files[idx]).convert("RGB")
            cropped = im.crop((320, 0, 960, 720))
            arr = np.array(cropped)
            bg_mask = floodfill_white_bg(arr, tol=16)
            alpha = (~bg_mask).astype(np.uint8) * 255
            alpha_im = Image.fromarray(alpha, mode="L").filter(ImageFilter.GaussianBlur(0.8))

            rgba = cropped.convert("RGBA")
            rgba.putalpha(alpha_im)

            # Smooth bottom desk fade (y=660..720)
            r_arr = np.array(rgba)
            for y in range(660, 720):
                t = 1.0 - (y - 660) / 60.0
                r_arr[y, :, 3] = (r_arr[y, :, 3].astype(np.float32) * max(0.0, t)).astype(np.uint8)
            rgba = Image.fromarray(r_arr, mode="RGBA")
            strip.paste(rgba, (i * fw, 0))

        out_path = os.path.join(OUT_DIR, f"character-strip-{strip_idx}.webp")
        strip.save(out_path, "WEBP", quality=92, method=4)
        print(f"Saved {out_path}: {strip.size} ({len(chunk)} frames)")


if __name__ == "__main__":
    main()
