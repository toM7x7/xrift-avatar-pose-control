"""Fit compact cubic splines on the audited movements.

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


def spline(spans, samples=481):
    phases = np.linspace(0, spans, samples)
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


def channels(packet):
    # All bundles share one basis and decoder. Mime positions are
    # millimetres. Character pelvis and aerial foot offsets are metres.
    if packet.get('kind') == 'bump':
        base = {'jump', 'boost', 'airspin', 'levitate'}
        assert set(packet['poses']) == base | {'duck-' + m for m in base}
        dim, positions, blend = 26, [23, 24, 25], [0, 7, 12, 13, 18, 19, 22]
        scale = np.full(dim, 100)
        scale[positions] = 100000
    elif packet.get('kind') == 'jet':
        assert set(packet['poses']) == {'dash', 'glide', 'stroke', 'shrug', 'drift'}
        dim = 37
        positions = [j+i for j in (9, 23) for i in (4, 5, 6)]
        blend = [j+i for j in (9, 23) for i in (9, 11, 13)]
        scale = np.full(dim, 100)
        scale[positions] = 25000
    elif packet.get('kind') == 'pulse':
        assert set(packet['poses']) == {'lift', 'sink', 'back', 'soften', 'smile', 'breathe',
                                       'pose', 'stalled', 'rewind', 'land', 'shrug', 'slump'}
        dim, positions, blend = 42, [6, 7, 8], [17, 20, 27, 30, 36, 41]
        scale = np.full(dim, 100)
        scale[positions] = 100000
    elif packet.get('kind') == 'stride':
        assert set(packet['poses']) == {'basic', 'double', 'cross', 'step', 'snag', 'sprint', 'moon', 'alarm', 'windup', 'settle'}
        dim, positions, blend = 41, [6, 7, 8, 16, 17, 18, 28, 29, 30], [22, 34]
        scale = np.full(dim, 100)
        scale[positions] = 24000
    elif packet.get('kind') == 'strings':
        assert set(packet['poses']) == {'shutter', 'up', 'low', 'limp', 'puller', 'puppet', 'tangle', 'drifter', 'beamup'}
        dim, positions, blend = 40, [6, 7, 8, 14, 15, 16, *range(22, 28), 29, 30, 31, 33, 39], [13, 21]
        scale = np.full(dim, 100)
        scale[positions] = 24000
    elif packet.get('kind') == 'comeback':
        assert set(packet['poses']) == {'face', 'evade', 'catch'}
        dim, positions, blend = 26, [6, 7, 8, 14, 15, 16, 22, 23, 24], [13, 21, 25]
        scale = np.full(dim, 100)
        scale[positions] = 24000
    elif packet.get('kind') == 'court':
        assert set(packet['poses']) == {'shot', 'dunk', 'twin', 'comet', 'spike'}
        dim, positions, blend = 22, [6, 7, 8, 14, 15, 16], [13, 21]
        scale = np.full(dim, 100)
        scale[positions] = 24000
    elif packet.get('kind') == 'gravity':
        assert set(packet['poses']) == {'flail', 'sail', 'freeze'}
        dim, positions, blend = 14, [3], [1]
        scale = np.full(dim, 100)
        scale[positions] = 100000
    elif packet.get('kind') == 'invert':
        labels = ('straddle', 'split', 'pedal1', 'pedal2', 'pedal3')
        assert set(packet['poses']) == {'rise', 'press', 'float'} | {
            k + '-' + size for k in labels for size in ('soft', 'normal', 'strong')}
        dim, positions, blend = 8, [6], [7]
        scale = np.full(dim, 100)
        scale[positions] = 100000
    elif packet.get('kind') == 'balance':
        assert set(packet['poses']) == {k + '-' + v for k in ('catch', 'wheel', 'brake')
                                         for v in ('soft', 'normal', 'strong')}
        dim, positions, blend = 24, [0, 1, 2], [22, 23]
        scale = np.full(dim, 100)
        scale[positions] = 100000
    elif packet.get('kind') == 'music':
        modes = ('smooth', 'quick', 'pluck', 'snap', 'cue')
        assert set(packet['poses']) == {f'{m}{b}{n}' for m in modes for b in [3, 4] for n in [1, 2, 3]}
        dim, positions, blend = 28, [10, 11, 12, *range(22, 28)], list(range(9))
        scale = np.full(dim, 100)
        scale[positions] = 45000
    elif packet.get('kind') == 'waltz':
        assert set(packet['poses']) == {'box1', 'box2', 'box3'}
        dim, positions, blend = 20, [5, 6, 15, 16, 17, 18, 19], [0, 1, 2, 3, 4]
        scale = np.full(dim, 100)
        scale[positions] = 100000
    elif packet.get('kind') == 'hero':
        offers = {k + h for k in ('vow', 'offer') for h in ('Short', 'Normal', 'Long')}
        assert set(packet['poses']) == offers | {'vault', 'stare', 'sting', 'burst'}
        dim, positions, blend = 25, [20], [14, 16, 21, 22, 23, 24]
        scale = np.full(dim, 100)
        scale[positions] = 100000
    elif packet.get('kind') == 'sky':
        beats = {k + str(n) for k in ('skybeat', 'floatbeat') for n in range(1, 4)}
        assert set(packet['poses']) == beats | {'spinkick'}
        dim = 27
        # Metres for ankle offsets. The same columns on the free
        # kicking leg encode the swing weight, pitch and bend in radians.
        positions, blend = [10, 11, 12, 19, 20, 21], [24, 25, 26]
        scale = np.full(dim, 100)
        scale[positions] = 14000
    elif packet.get('kind') == 'character':
        repeats = {k + str(n) for k in ['refuse', 'knock'] for n in range(1, 4)}
        assert set(packet['poses']) == repeats | {'plop2', 'comfort2', 'worry2'}
        dim, positions = 36, [0, 1, 2]
        blend = [16, 17, 18, 24, 25, 26, *range(28, 36)]
        scale = np.full(dim, 100)
        scale[positions] = 30000
    else:
        assert len(packet['poses']) == 8
        dim, positions, blend = 29, [0, 1, 2], [16, 17, 18, 24, 25, 26, 28]
        scale = np.full(dim, 100)
    scale[blend] = 10000
    angles = [i for i in range(dim) if i not in positions + blend]
    return positions, angles, blend, scale


def errors(values, positions, angles, blend, scale):
    pos = values[:, positions] * np.where(scale[positions] > 100, 1000, 1)
    return np.array([pos.max(), values[:, angles].max(), values[:, blend].max()])


def train(raw, filename):
    packet = json.loads(raw)
    groups = channels(packet)
    scale = groups[-1]
    curves, selection, cache = {}, {}, {}
    for name, poses in packet['poses'].items():
        y = np.asarray(poses)
        samples = len(y)
        assert samples in (481, 961) and y.shape == (samples, len(scale)) and abs(y[[0, -1]]).max() == 0
        # Double the observation density only for high-curvature actions.
        # Preserve the disjoint odd phases and the original error limits.
        trials = (24, 32, 40, 48, 60, 72, 80, 96, 108, 120, 144, 160, 180, 200, 222)
        if samples == 961:
            trials += (240, 252, 264, 288, 300, 320, 360, 400, 432)
        for spans in trials:
            key = spans, samples
            if key not in cache:
                cache[key] = spline(*key)
            x, proj = cache[key]
            curve = encode(proj @ y[::2], scale)
            err = abs(x @ (decode(curve) / scale) - y)
            def maxima(values):
                return errors(values, *groups)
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
    parser.add_argument('--layer', choices=['mime', 'bump', 'character', 'jet', 'sky', 'hero', 'waltz', 'music', 'balance', 'invert', 'gravity', 'court', 'comeback', 'strings', 'stride', 'pulse'], default='mime')
    args = parser.parse_args()
    repo = Path(__file__).resolve().parents[1]
    data = repo / 'artifacts' / 'air'
    raw = (data / f'{args.layer}-input.json').read_bytes()
    packet = json.loads(raw)
    if packet.get('kind', 'mime') != args.layer:
        raise ValueError('Mismatched teacher packet')
    groups = channels(packet)
    if args.prepare:
        code = Path(__file__).read_text(encoding='utf8').split('def main():', 1)[0]
        encoded = base64.b64encode(zlib.compress(raw, 9))
        if args.layer in {'music', 'strings', 'stride', 'pulse'}:
            # These scores contain long rests and smooth trajectories.
            # Delta-code their exact six-decimal samples for the CPU notebook.
            values = np.rint(np.array(list(packet['poses'].values())) * 1e6).astype('<i4')
            _, width, dimensions = values.shape
            for _ in range(5):
                values[:, 1:] -= values[:, :-1]
            encoded = base64.b64encode(zlib.compress(values.transpose(0, 2, 1).tobytes(), 9))
            code += f"""
packet = {repr({k: v for k, v in packet.items() if k != 'poses'})}
packed = zlib.decompress(base64.b64decode({repr(encoded)}))
values = np.frombuffer(packed, dtype='<i4').reshape(-1, {dimensions}, {width})
for _ in range(5):
    values = np.cumsum(values, axis=2, dtype='<i4')
samples = values.transpose(0, 2, 1)
def number(n):
    return format(int(n)/1e6, '.6f').rstrip('0').rstrip('.')
def rows(item):
    return '[' + ','.join('[' + ','.join(map(number, row)) + ']' for row in item) + ']'
pairs = [json.dumps(k) + ':' + rows(v) for k, v in zip({list(packet['poses'])!r}, samples)]
raw = ('{{"kind":"{args.layer}","poses":{{' + ','.join(pairs) + '}},"source":' + json.dumps(packet['source']) + '}}').encode()
assert checksum(raw) == {checksum(raw)!r}
train(raw, 'air-export.json')
"""
        else:
            code += "\ntrain(zlib.decompress(base64.b64decode(" + repr(encoded) + ")), 'air-export.json')\n"
        dest = data / f'colab-{args.layer}-poses.py'
        compile(code, str(dest), 'exec')
        dest.write_text(code, encoding='utf8')
        print(checksum(raw), dest.stat().st_size, checksum(dest.read_bytes()))
    elif args.fit:
        train(raw, args.fit)
    else:
        if not args.result:
            parser.error('specify --prepare, --fit or --result')
        result = json.loads(args.result.read_bytes())
        poses = packet['poses']
        if result['input'] != checksum(raw) or poses.keys() != result['curves'].keys():
            raise ValueError('Teachers changed')
        model = dict(input=checksum(raw), curves=result['curves'])
        for name, curve in model['curves'].items():
            x, _ = spline(curve['width'] - 3, len(poses[name]))
            scale = groups[-1]
            error = abs(x @ (decode(curve) / scale) - np.array(poses[name]))
            if not np.all(errors(error, *groups) < [.36, .22, .002]):
                raise ValueError(f'Teacher deviation in {name}')
        if args.out:
            args.out.write_text(json.dumps(model, separators=(',', ':')) + '\n', encoding='utf8')
        elif json.loads((repo / f'src/authoring/{args.layer}-poses.json').read_bytes()) != model:
            raise ValueError('Result differs from browser model')
        print(checksum(raw), len(model['curves']), 'curves verified')


if __name__ == '__main__':
    main()
