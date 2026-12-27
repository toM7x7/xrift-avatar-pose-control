"""Grouped selection, ridge readout and fixed-point export. No text or logs from the site."""
import json
import numpy as np

def train(data):
    n, k = len(data['x']), data['classes']
    y = np.array(data['y'])
    groups = np.array(data['folds'])
    kind = np.array(data['kind'])
    # Dense transient training matrix. The web service only keeps one
    # small integer row for each retained term (no support sentences).
    x = np.zeros((n, len(kind)), dtype=np.float64)
    for p, items in enumerate(data['x']):
        for col, value in items:
            x[p, col] = value
    target = np.eye(k)[y] - 1 / k
    samples = np.arange(n)
    def fit(idx, scale, reg):
        count = (x[idx] > 0).sum(axis=0)
        keep = np.flatnonzero((count >= np.where(kind < 3, 1, 2)) & ((kind > 0) | (scale > 0)))
        # Penalise particles & common fragments. Unseen test terms cannot
        # affect either the denominator or the feature selection.
        amplitude = np.where(kind[keep] == 0, scale, 1 / np.sqrt(1 + count[keep] / 18))
        b = x[idx][:, keep] * amplitude
        b /= np.maximum(np.linalg.norm(b, axis=1, keepdims=True), 0.001)
        w = b.T @ np.linalg.solve(b @ b.T + np.eye(len(idx)) * reg, target[idx])
        return keep, amplitude, w

    def assess(scale, reg):
        out = np.zeros_like(target)
        for i in np.unique(groups):
            keep, a, w = fit(samples[groups != i], scale, reg)
            z = x[groups == i][:, keep] * a
            out[groups == i] = z @ w / np.maximum(np.linalg.norm(z, axis=1, keepdims=True), .001)
        best = np.argsort(-out, axis=1)
        good = (best[:, 0] == y) & (out.max(axis=1) > 0)
        two = (best[:, :2] == y[:, None]).any(axis=1) & (out.max(axis=1) > 0)
        return dict(scale=scale, reg=reg, first=int(good.sum()), top2=int(two.sum()),
                    byClass=np.bincount(y[good], minlength=k).tolist())
    trials = [assess(a, b) for a, b in [(0, .4), (.65, .4), (1., .4), (1.35, .4), (1., .1), (1., 1.6)]]
    best = max(trials, key=lambda t: (t['first'], t['top2']))
    keep, a, w = fit(samples, best['scale'], best['reg'])
    gain = 125 / abs(w).max()
    q = np.round(w * gain).astype(np.int8)
    pred = x[:, keep] * a
    flips = int(np.sum(np.argmax(pred @ w, axis=1) != np.argmax(pred @ q, axis=1)))
    print('nuance', n, len(keep), 'ablation', trials[0]['first'], 'selected', best, 'quantization_changes', flips)
    return dict(rows=n, trials=trials, best=best, flips=flips, keep=keep.tolist(),
                scale=np.round(a * 1000).astype(int).tolist(), gain=round(gain, 6), weights=q.tolist())

if __name__ == '__main__':
    with open('nuance-export.json', 'w', encoding='ascii') as file:
        json.dump(train(NUMERIC), file, separators=(',', ':'))
