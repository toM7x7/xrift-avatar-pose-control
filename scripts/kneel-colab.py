"""Bundle five audited reference-rig tracks, or validate the returned fit.

Run export-body-scenes.mjs after checking the teacher frames. Only the
target arrays and their provenance travel with the CPU trainer.
"""
import argparse
import base64
import hashlib
import json
import math
from pathlib import Path
import zlib

ROOT = Path(__file__).resolve().parents[1]
DATA = ROOT / 'artifacts' / 'fullbody'
NAMES = {'collapse', 'dogeza', 'jump', 'stomp', 'wild'}


def targets():
    samples = json.loads((DATA / 'approved.json').read_bytes())
    if set(samples) != NAMES:
        raise ValueError('Unexpected motion set')
    for name, take in samples.items():
        rows = take['rows']
        if (set(take) != {'duration', 'digest', 'rows'}
                or not (0 < take['duration'] <= 10)
                or len(rows) != round(take['duration'] * 360)
                or len(bytes.fromhex(take['digest'])) != 32
                or not all(len(row) == 6 and all(isinstance(v, (int, float))
                    and math.isfinite(v) and abs(v) < 2 for v in row) for row in rows)):
            raise ValueError(name)
    return samples


def prepare(samples):
    trainer = (ROOT / 'scripts/train-body-wrists.py').read_text(encoding='utf8')
    # Pack the input inline and write exclusively to the job output path.
    payload = json.dumps(samples, separators=(',', ':')).encode()
    encoded = base64.b64encode(zlib.compress(payload)).decode()
    marker = "Path('approved.json').read_text()"
    if trainer.count(marker) != 1 or trainer.count("Path('body-wrists.json')") != 1:
        raise ValueError('Check trainer input and output')
    code = 'import zlib, base64\n' + trainer.replace(marker,
        "zlib.decompress(base64.b64decode('" + encoded + "'))")
    code = code.replace("Path('body-wrists.json')", "Path('/content/air-export.json')")
    file = ROOT / 'artifacts/air/colab-kneel.py'
    file.parent.mkdir(exist_ok=True, parents=True)
    compile(code, str(file), 'exec')
    file.write_text(code, encoding='utf8')
    print('input', hashlib.sha256(payload).hexdigest())
    print('packet', file.stat().st_size, hashlib.sha256(file.read_bytes()).hexdigest())


def verify(samples, path):
    model = json.loads(path.read_bytes())
    if set(model) != NAMES:
        raise ValueError('Incomplete fit')
    for name, track in model.items():
        rows = samples[name]['rows']
        c = track['coeff']
        if (set(track) != {'digest', 'coeff'} or track['digest'] != samples[name]['digest']
                or not 2 <= len(c) <= len(rows) // 2
                or not all(len(row) == 6 and all(type(v) is int and abs(v) < 4_000_000
                    for v in row) for row in c)):
            raise ValueError(name)
        # Evaluate all odd and even samples independently of the trainer.
        peaks = [0., 0.]
        for i, row in enumerate(rows):
            x = i * len(c) / len(rows)
            k = math.floor(x)
            s = x-k
            w = [(1-s)**3, 4-6*s*s+3*s**3, 1+3*s+3*s*s-3*s**3, s**3]
            y = [sum(a*c[(k+j-1) % len(c)][m] for j, a in enumerate(w))/6e6
                 for m in range(6)]
            peaks[i % 2] = max(peaks[i % 2], math.dist(y[:3], row[:3])*1000,
                               math.dist(y[3:], row[3:])*1000)
        print(name, len(c), 'train mm', peaks[0], 'held-out mm', peaks[1])
        if max(peaks) >= 1:
            raise ValueError(name + ' exceeds 1 mm')
    print('output', hashlib.sha256(path.read_bytes()).hexdigest())


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--prepare', action='store_true')
    parser.add_argument('--result', type=Path, default=ROOT / 'src/authoring/body-wrists.json')
    args = parser.parse_args()
    source = targets()
    if args.prepare:
        prepare(source)
    else:
        verify(source, args.result)
