"""Fit a periodic multi-output ridge regressor to eight item motion tracks.
Run after sample-item-motion.mjs with tracks.json in the working directory.
"""
import hashlib
import json
from pathlib import Path
import numpy as np

tracks = json.loads(Path("tracks.json").read_text(encoding="utf-8"))
names = ["stretch", "swing", "sidebend", "fold", "hoist", "push", "alternate", "ride"]
assert list(tracks) == names
# Sine and cosine pairs ensure both position and speed close at the seam.
# More damping at high harmonics suppresses sharp changes in acceleration.
n = 264
h = np.arange(1, 19)
angles = (2*np.pi/n)*np.arange(n)[:, None]*h
x = np.column_stack([np.ones(n), np.sin(angles), np.cos(angles)])
reg = np.diag(np.r_[0., h**4, h**4])*0.0003
keep = np.arange(n) % 4 != 1
weights = {}
for name, rows in tracks.items():
    y = np.array(rows)
    extended = name in ("push", "alternate", "ride")
    assert y.shape == (n, 16 if extended else 12) and np.isfinite(y).all()
    a, b = x[keep], y[keep]
    w = np.linalg.solve(a.T@a + reg, a.T@b).round(6)
    err = np.abs(x[~keep]@w - y[~keep])
    mm = err[:, [2, 3, 4, 8, 9, 10, 11] + ([14, 15] if extended else [])]*1000
    deg = err[:, [0, 1, 5, 6, 7] + ([12, 13] if extended else [])]
    print("METRIC", name, "mm mean/max", round(mm.mean(), 4), round(mm.max(), 4),
          "deg mean/max", round(deg.mean(), 4), round(deg.max(), 4))
    assert mm.max() < 5 and deg.max() < .5
    weights[name] = np.rint(w*1e6).astype(int).tolist()
model = dict(harmonics=len(h), scale=1000000, tracks=weights)
raw = json.dumps(model, separators=(",", ":")).encode()
Path("motion-items-v1.json").write_bytes(raw)
print("MODEL", len(raw), hashlib.sha256(raw).hexdigest())
print("CLI_TRAIN_OK", len(names)*int(keep.sum()), len(names)*int((~keep).sum()))
