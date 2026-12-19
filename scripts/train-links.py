"""Predict one scene boundary, including the option of no consequence.

Export the already numbered character features using export-links.mjs.
This file also prepares an isolated CPU job. No user strings, photos,
network calls or language model downloads are required.
"""
import base64
import hashlib
import json
import zlib
from pathlib import Path

import numpy as np
from scipy.optimize import minimize
from scipy.sparse import csr_matrix


def checksum(raw):
    return hashlib.sha256(raw).hexdigest()


class Segments:
    def __init__(self, packet):
        data, cols = packet['data'], packet['size']
        self.primary = np.arange(len(data)) < packet.get('primary', len(data))
        self.folds = np.array([row[0] for row in data])
        self.target = np.array([row[1] for row in data])
        # Blank is always the first choice. Its score stays at zero.
        spans = [[[]] + row[2] for row in data]
        sizes = np.array([len(span) for span in spans])
        self.first = sizes.cumsum() - sizes
        self.group = np.repeat(np.arange(len(data)), sizes)
        self.index = self.target + self.first
        offsets = [0]
        indices = []
        for span in spans:
            for active in span:
                indices.extend(active)
                offsets.append(len(indices))
        self.x = csr_matrix((np.ones(len(indices)), indices, offsets),
                            shape=(len(offsets) - 1, cols))
        self.cols = cols

    def fit(self, keep, penalty):
        # The loss normalizes over all possible cuts of one sentence.
        weights = keep * np.where(self.target == 0, 1., 2.)
        weights *= np.where(self.primary, 1., 0.55)

        def loss(w):
            scores = self.x @ w
            high = np.maximum.reduceat(scores, self.first)
            exp = np.exp(scores - high[self.group])
            denom = np.add.reduceat(exp, self.first)
            diff = exp / denom[self.group]
            diff[self.index] -= 1
            gradient = self.x.T @ (diff * weights[self.group])
            cost = (np.log(denom) + high - scores[self.index]) @ weights
            return cost + 0.5 * penalty * (w @ w), gradient + penalty * w
        result = minimize(loss, np.zeros(self.cols), jac=True, method='L-BFGS-B',
                          options={'maxiter': 180, 'ftol': 1e-9})
        if not np.isfinite(result.fun) or not np.isfinite(result.x).all():
            raise ValueError('Nonfinite boundary fit')
        return result.x

    def measure(self, scores, blank):
        updated = scores.copy()
        updated[self.first] = blank
        high = np.maximum.reduceat(updated, self.first)
        winner = np.minimum.reduceat(np.where(updated == high[self.group],
                                   np.arange(len(updated)), len(updated)), self.first)
        ok = winner == self.index
        yes = (self.target > 0) & self.primary
        no = (self.target == 0) & self.primary
        return dict(exact=int(np.sum(ok & yes)), positive=int(yes.sum()),
                    skipped=int(np.sum(ok & no)), negative=int(no.sum()),
                    wrong=int(np.sum(yes & ~ok & (winner != self.first))))


def quantized(w, dead):
    # Sparse signed bytes. Threshold only after scaling the complete row.
    scale = abs(w).max() / 127
    q = np.rint(w / scale).astype(np.int8)
    q[np.abs(q) < dead] = 0
    return q, scale


def train(raw, destination):
    packet = json.loads(raw)
    segments = Segments(packet)
    trials = []
    for penalty in (0.12, 0.6, 2.5):
        by_fold = []
        for fold in sorted(set(segments.folds)):
            held = segments.folds == fold
            by_fold.append((held, segments.fit(~held, penalty)))
        for dead in (1, 3, 6):
            logits = np.zeros(len(segments.group))
            used = 0
            for held, w in by_fold:
                q, scale = quantized(w, dead)
                used += np.count_nonzero(q)
                ix = held[segments.group]
                logits[ix] = segments.x[ix] @ (q * scale)
            for blank in (0., 0.8, 1.6, 2.4, 3.2):
                c = segments.measure(logits, blank)
                # Wrong splits also drop controls in the setup. Count those
                # separately from asking the regular command parser to act.
                loss = c['positive'] - c['exact'] + 1.5 * (c['negative'] - c['skipped']) + c['wrong']
                trials.append(dict(penalty=penalty, dead=dead, blank=blank,
                                   kept=round(used / len(by_fold)), loss=loss, **c))
    choice = min(trials, key=lambda c: (c['loss'] + 0.008 * c['kept'], -c['blank']))
    print('CV selected', choice, flush=True)
    weights = segments.fit(np.ones(len(segments.target)), choice['penalty'])
    q, scale = quantized(weights, choice['dead'])
    active = [[i, int(v)] for i, v in enumerate(q) if v]
    result = dict(input=checksum(raw), words=packet['words'], scale=scale,
                  selection=choice, active=active, trials=trials)
    Path(destination).write_text(json.dumps(result, separators=(',', ':')), encoding='utf8')
    print('Nonzero link features', len(active), checksum(raw), flush=True)


def main():
    import argparse
    parser = argparse.ArgumentParser()
    parser.add_argument('--prepare', action='store_true')
    parser.add_argument('--result', type=Path)
    parser.add_argument('--out', type=Path)
    parser.add_argument('--fit', type=Path)
    args = parser.parse_args()
    repo = Path(__file__).resolve().parents[1]
    data = repo / 'artifacts' / 'air'
    raw = (data / 'link-input.json').read_bytes()
    if args.prepare:
        code = Path(__file__).read_text(encoding='utf8').split('def main():', 1)[0]
        encoded = base64.b64encode(zlib.compress(raw, 9))
        code += "\ntrain(zlib.decompress(base64.b64decode(" + repr(encoded) + ")), 'air-export.json')\n"
        dest = data / 'colab-links.py'
        compile(code, str(dest), 'exec')
        dest.write_text(code, encoding='utf8')
        print(checksum(raw), dest.stat().st_size, checksum(dest.read_bytes()))
    elif args.fit:
        train(raw, args.fit)
    else:
        if not args.result:
            parser.error('specify --prepare, --fit or --result')
        result = json.loads(args.result.read_bytes())
        names = (data / 'link-keys.json').read_bytes()
        if result['input'] != checksum(raw) or result['words'] != checksum(names):
            raise ValueError('Scene features changed')
        keys = json.loads(names)
        active = result['active']
        if not all(0 <= i < len(keys) and 0 < abs(v) <= 127 for i, v in active):
            raise ValueError('Corrupt boundary weights')
        model = dict(checksum=checksum(raw), scale=result['scale'], blank=result['selection']['blank'],
                     keys=[keys[i] for i, v in active],
                     weights=base64.b64encode(bytes(v & 255 for i, v in active)).decode())
        if args.out:
            args.out.write_text(json.dumps(model, ensure_ascii=False, separators=(',', ':')) + '\n', encoding='utf8')
        elif json.loads((repo / 'service' / 'link-model.json').read_bytes()) != model:
            raise ValueError('Result differs from browser model')
        print(checksum(raw), len(model['keys']), result['selection'])


if __name__ == '__main__':
    main()
