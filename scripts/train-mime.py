"""Fit compact cubic splines on the audited physical mimes.

Only numerical teacher channels and an inventory checksum are needed.
Force zero velocity at both ends. Hold out every second phase, and
evaluate again after quantizing and sharing coincident channels.
"""
import base64
import hashlib
import json
import zlib
from pathlib import Path

import numpy as np
from scipy.interpolate import BSpline
from scipy.linalg import null_space


def checksum(raw):
    return hashlib.sha256(raw).hexdigest()


def spline(spans):
    phases = np.linspace(0, spans, 481)
    basis = BSpline(np.arange(-3, spans+4), np.eye(spans+3), 3)
    free = null_space(np.vstack((basis([0, spans]), basis([0, spans], nu=1))))
    x = basis(phases)
    return x, free @ np.linalg.pinv(x[::2] @ free)


def encode(x, scale):
    integers = np.rint(x * scale)
    assert abs(integers).max() < 32767
    rows, indices = np.unique(integers.astype('<i2').T, axis=0, return_inverse=True)
    width = len(x)
    return dict(width=width, indices=indices.ravel().tolist(),
                data=base64.b64encode(rows.astype('<i2').tobytes()).decode('ascii'))


def decode(curve):
    raw = base64.b64decode(curve['data'], validate=True)
    rows = np.frombuffer(raw, dtype='<i2').reshape(-1, curve['width'])
    return rows[curve['indices']].T


def train(raw, filename):
    packet = json.loads(raw)
    assert len(packet['poses']) == 8
    positions = [0, 1, 2]
    blend = [16, 17, 18, 24, 25, 26, 28]
    angles = [i for i in range(29) if i not in positions + blend]
    scale = np.full(29, 100)
    scale[blend] = 10000
    curves, selection, cache = {}, {}, {}
    for name, poses in packet['poses'].items():
        y = np.asarray(poses)
        assert y.shape == (481, 29) and abs(y[[0, -1]]).max() == 0
        for spans in (24, 32, 40, 48, 60, 72, 80, 96, 108, 120, 144, 160):
            if spans not in cache:
                cache[spans] = spline(spans)
            x, proj = cache[spans]
            curve = encode(proj @ y[::2], scale)
            err = abs(x @ (decode(curve) / scale) - y)
            def maxima(values):
                return np.array([values[:, mask].max() for mask in (positions, angles, blend)])
            if np.all(maxima(err) < [.36, .22, .002]):
                break
        else:
            raise RuntimeError(name + ' could not be reproduced')
        metrics = dict(spans=spans, heldout=maxima(err[1::2]).tolist(),
                       all=maxima(err).tolist())
        print('curve', name, spans, maxima(err[1::2]), flush=True)
        selection[name] = metrics
        curves[name] = curve

    result = dict(input=checksum(raw), selection=selection, curves=curves)
    Path(filename).write_text(json.dumps(result, separators=(',', ':')), encoding='utf8')
    print('packed bytes', Path(filename).stat().st_size, result['input'], flush=True)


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
    raw = (data / 'mime-input.json').read_bytes()
    if args.prepare:
        code = Path(__file__).read_text(encoding='utf8').split('def main():', 1)[0]
        encoded = base64.b64encode(zlib.compress(raw, 9))
        code += "\ntrain(zlib.decompress(base64.b64decode(" + repr(encoded) + ")), 'air-export.json')\n"
        dest = data / 'colab-mime-poses.py'
        compile(code, str(dest), 'exec')
        dest.write_text(code, encoding='utf8')
        print(checksum(raw), dest.stat().st_size, checksum(dest.read_bytes()))
    elif args.fit:
        train(raw, args.fit)
    else:
        if not args.result:
            parser.error('specify --prepare, --fit or --result')
        result = json.loads(args.result.read_bytes())
        poses = json.loads(raw)['poses']
        if result['input'] != checksum(raw) or poses.keys() != result['curves'].keys():
            raise ValueError('Teachers changed')
        model = dict(input=checksum(raw), curves=result['curves'])
        for name, curve in model['curves'].items():
            x, _ = spline(curve['width'] - 3)
            scale = np.full(29, 100)
            scale[[16, 17, 18, 24, 25, 26, 28]] = 10000
            error = abs(x @ (decode(curve) / scale) - np.array(poses[name]))
            assert np.all(error[:, :3] < .36)
            assert np.all(error[:, scale == 10000] < .002)
            assert np.all(error[:, (scale == 100) & (np.arange(29) >= 3)] < .22)
        if args.out:
            args.out.write_text(json.dumps(model, separators=(',', ':')) + '\n', encoding='utf8')
        elif json.loads((repo / 'src/authoring/mime-poses.json').read_bytes()) != model:
            raise ValueError('Result differs from browser model')
        print(checksum(raw), len(model['curves']), 'curves verified')


if __name__ == '__main__':
    main()
