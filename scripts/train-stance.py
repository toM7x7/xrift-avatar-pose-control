"""Fit a small lateral placement residual. No per-clip or per-emotion intercept."""
import json
import numpy as np

a = np.asarray(NUMERIC, dtype=np.float64)
family, clip = a[:, 0], a[:, 1]
target, features = a[:, 2], a[:, 3:]
assert np.isfinite(a).all() and len(np.unique(family)) == 8
assert len(np.unique(clip)) == 18
assert features.shape[1] == 18

def solve(rows, reg):
    # Equal influence per sequence, not per frame.
    durations = np.bincount(clip[rows].astype(int))
    w = 1.0 / durations[clip[rows].astype(int)]
    x, y = features[rows], target[rows]
    penalty = np.eye(features.shape[1]) * reg
    penalty[0, 0] = 0.0
    return np.linalg.solve((w * x.T) @ x + penalty, x.T @ (w * y))

def score(diff):
    means = [np.abs(diff[clip == k]).mean() for k in np.unique(clip)]
    return dict(mae=round(float(np.mean(means)), 4),
                tail=round(float(np.percentile(np.abs(diff), 95)), 4),
                peak=round(float(np.abs(diff).max()), 4))

def cross_validate(reg):
    estimate = np.empty(len(a))
    for k in np.unique(family):
        m = family == k
        estimate[m] = features[m] @ solve(~m, reg)
    return dict(reg=reg, **score(target - estimate))

trials = [cross_validate(r) for r in [.0001, .001, .01, .05, .25, 1.0]]
pick = min(trials, key=lambda v: v['mae'] + .25 * v['tail'])
coef = solve(np.ones(len(a), dtype=bool), pick['reg'])
print('frames', len(a), 'uncorrected', score(target), 'grouped', pick)
result = dict(rows=len(a), original=score(target), trials=trials, best=pick,
              beta=np.round(coef, 6).tolist())
with open('stance-export.json', 'w', encoding='ascii') as file:
    json.dump(result, file, separators=(',', ':'), allow_nan=False)
