# Aadhi on the first page. Takes the college's own drawing (a small transparent PNG), enlarges it without halos into
# src/assets/aadhi.webp, and samples it into the dots of src/data/points.ts. The campus dots in that file are kept.
#   python3 tools/aadhi.py aadhi-256.png        needs opencv-python and numpy
import base64, re, sys
import cv2, numpy as np

im = cv2.imread(sys.argv[1], cv2.IMREAD_UNCHANGED).astype(np.float32); a = im[..., 3:] / 255; p = 6
rgb = im[..., :3] * a + np.array([62, 192, 248], np.float32) * (1 - a)  # his gold outline carries on under the clear part
rgb = cv2.bilateralFilter(rgb, 5, 11, 1.6)

def sharpen(I, amount, sigma, w):  # never brighter or darker than what is next to it, so no halo
    k = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (w, w))
    return np.minimum(np.maximum(I + amount * (I - cv2.GaussianBlur(I, (0, 0), sigma)), cv2.erode(I, k)), cv2.dilate(I, k))
def grow(I):
    I = cv2.copyMakeBorder(I, p, p, p, p, cv2.BORDER_REPLICATE)
    I = cv2.GaussianBlur(cv2.resize(I, None, fx=8, fy=8, interpolation=cv2.INTER_CUBIC), (0, 0), 3.2)
    for s in ((1.6, 7, 9), (1.6, 6, 9), (1.4, 5, 7), (1.2, 4, 7)): I = sharpen(I, *s)
    return I[p * 8:-p * 8, p * 8:-p * 8].clip(0, 255)
C = grow(rgb).astype(np.uint8)
for _ in range(3): C = cv2.bilateralFilter(C, 15, 22, 9)
big = np.dstack([C, grow(a[..., 0] * 255)]).astype(np.uint8); N = big.shape[0]
cv2.imwrite("src/assets/aadhi.webp", cv2.resize(big, (1100, 1100), interpolation=cv2.INTER_AREA), [cv2.IMWRITE_WEBP_QUALITY, 88])

src = open("src/data/points.ts").read(); n = int(re.search(r"COUNT = (\d+)", src)[1]); raw = base64.b64decode(re.search(r'DATA = "([^"]+)"', src)[1])
inside = big[..., 3] > 140
def grid(g):
    out = []
    for r, y in enumerate(np.arange(g / 2, N, g * .866)):
        x = np.arange(g / 2 + (r % 2) * g / 2, N, g); m = inside[int(y), np.minimum(x.astype(int), N - 1)]; out.append(np.c_[x[m], np.full(m.sum(), y)])
    return np.vstack(out)
lo, hi = 6., 14.
for _ in range(40):
    g = (lo + hi) / 2
    if len(grid(g)) > n: lo = g
    else: hi = g
q = grid(lo); q = q[np.random.default_rng(4).permutation(len(q))[:n]]
c = cv2.GaussianBlur(big[..., :3], (0, 0), 2)[q[:, 1].astype(int), q[:, 0].astype(int)][:, ::-1]
data = np.round(np.c_[q[:, 0] / N * 2 - 1, 1 - q[:, 1] / N * 2] * 32767).astype("<i2").tobytes() + c.astype(np.uint8).tobytes() + raw[n * 7:]
open("src/data/points.ts", "w").write(src[:src.index("export const COUNT")] + 'export const COUNT = %d\nexport const DATA = "%s"\n' % (n, base64.b64encode(data).decode()))
