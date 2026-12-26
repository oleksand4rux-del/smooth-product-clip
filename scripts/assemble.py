"""python assemble.py <shots dir> clip.mp4 [--crf 24] [--max-mb 8]   averages sub-frames, encodes, writes the poster, checks the result
python assemble.py <shots dir> --sheet sheet.jpg                    contact sheet of whatever was captured
Needs: pip install av opencv-python numpy"""
import argparse, collections, glob, json, os, re, sys
from concurrent.futures import ThreadPoolExecutor
from fractions import Fraction
import cv2, numpy as np
p = argparse.ArgumentParser(); p.add_argument("shots"); p.add_argument("out", nargs="?"); p.add_argument("--crf", type=int, default=24); p.add_argument("--max-mb", type=float, default=8); p.add_argument("--sheet"); a = p.parse_args()
cv2.setNumThreads(1); info = json.load(open(os.path.join(a.shots, "clip.json"))); FPS = info["fps"]; W, H = info["out"]
G = collections.defaultdict(list)
for f in sorted(glob.glob(os.path.join(a.shots, "f_*_*.jpg"))): G[int(re.search(r"f_(\d+)_", os.path.basename(f))[1])].append(f)
keys = sorted(G)
def frame(k):  # light adds up linearly, so average in linear light: bright edges keep their weight in the blur
    if len(G[k]) == 1: im = cv2.imread(G[k][0])
    else: im = ((sum((cv2.imread(f).astype(np.float32) / 255) ** 2.2 for f in G[k]) / len(G[k])) ** (1 / 2.2) * 255 + .5).clip(0, 255).astype(np.uint8)
    return im if im.shape[1::-1] == (W, H) else cv2.resize(im, (W, H), interpolation=cv2.INTER_AREA)
def frames(ks):
    with ThreadPoolExecutor(6) as ex:
        for i in range(0, len(ks), 24): yield from ex.map(frame, ks[i:i + 24])
if a.sheet:
    cols = min(4, len(keys)) if W >= H else min(6, len(keys)); w = 2000 // cols; r = []
    for k, im in zip(keys, frames(keys)):
        im = cv2.resize(im, (w, round(w * H / W)), interpolation=cv2.INTER_AREA); cv2.putText(im, f"{k / FPS:.2f}s", (8, im.shape[0] - 10), 0, .6, (255, 255, 255), 4); cv2.putText(im, f"{k / FPS:.2f}s", (8, im.shape[0] - 10), 0, .6, (0, 0, 200), 2); r.append(im)
    r += [np.full_like(r[0], 255)] * (-len(r) % cols); cv2.imwrite(a.sheet, np.vstack([np.hstack(r[i:i + cols]) for i in range(0, len(r), cols)])); print("sheet", a.sheet); sys.exit()
if not a.out: p.error("give an output .mp4 or --sheet")
if len(keys) != info["frames"]: sys.exit(f"{len(keys)} of {info['frames']} frames captured: render all of them first")
import av
def encode(crf):
    c = av.open(a.out, "w", options={"movflags": "+faststart"}); s = c.add_stream("libx264", rate=FPS); s.width, s.height, s.pix_fmt, s.time_base = W, H, "yuv420p", Fraction(1, FPS); n = info["frames"]
    # one keyframe: periodic keyframes redraw fine texture and show as a pulse in still holds
    s.options = {"crf": str(crf), "preset": "slow", "profile": "high", "g": str(n), "x264-params": f"colorprim=bt709:transfer=bt709:colormatrix=bt709:range=tv:keyint={n}:scenecut=0"}
    small = []
    for i, im in enumerate(frames(keys)):
        small.append(cv2.resize(im, (W // 4, H // 4), interpolation=cv2.INTER_AREA).astype(np.int16)); v = av.VideoFrame.from_ndarray(im, format="bgr24").reformat(format="yuv420p", dst_colorspace="ITU709", dst_color_range="MPEG"); v.pts = i; v.time_base = Fraction(1, FPS)
        for q in s.encode(v): c.mux(q)
    for q in s.encode(): c.mux(q)
    c.close(); return small, os.path.getsize(a.out) / 1e6
crf = a.crf
while True:
    small, mb = encode(crf); print(f"crf {crf}: {mb:.2f} MB")
    if mb <= a.max_mb or crf >= 30: break
    crf += 2
poster = re.sub(r"\.mp4$", "", a.out) + "-poster.webp"; cv2.imwrite(poster, frame(0), [cv2.IMWRITE_WEBP_QUALITY, 86])
d = np.array([np.abs(small[i] - small[i - 1]).mean() for i in range(len(small))])  # d[0] is the loop seam: last frame to first
near = max(d[1:4].max(), d[-3:].max(), .05); jump = [(round(i / FPS, 2), round(float(d[i]), 1)) for i in range(4, len(d) - 4) if d[i] > 2.5 and d[i] > 3 * np.median(d[i - 4:i + 5])]
c = av.open(a.out); s = c.streams.video[0]; got = sum(1 for _ in c.decode(s))
print(f"{s.width}x{s.height} {float(s.average_rate):g} fps {got} frames {s.codec_context.pix_fmt}, poster {os.path.basename(poster)}")
print("loop", "ok" if d[0] <= 2 * near else f"SEAM: last to first differs {d[0]:.2f}, neighbours {near:.2f}"); print("hitches", "none" if not jump else f"look at these seconds (time, change): {jump}")
if got != info["frames"]: sys.exit("frame count is wrong")
if mb > a.max_mb: print(f"still over {a.max_mb} MB: shorten the clip, lower the size or simplify the moving background")
