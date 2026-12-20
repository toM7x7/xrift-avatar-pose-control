"""Prepare one audited CPU job or compare returned weights offline.

Explicit inputs only. The CLI never starts Colab, uploads a file or changes a
shipped model. Keep the generated Python file and training exports in artifacts/.
"""
import argparse
import base64
import hashlib
import json
from pathlib import Path
import zlib

ROOT = Path(__file__).resolve().parents[1]
DATA = ROOT / 'artifacts' / 'air'
HEADS = {'air': ('', 'air-model'), 'endings': ('-endings', 'air-ending-model'),
         'reactions': ('-reactions', 'reaction-model'), 'signals': ('-signals', 'signal-model'),
         'mime': ('-mime', 'mime-model'), 'contact': ('-contact', 'contact-model'),
         'character': ('-character', 'character-model'),
         'jet': ('-jet', 'jet-model'), 'sky': ('-sky', 'sky-model'),
         'cast': ('-cast', 'cast-model'), 'hero': ('-hero', 'hero-model'),
         'waltz': ('-waltz', 'waltz-model'), 'music': ('-music', 'music-model'),
         'balance': ('-balance', 'balance-model'), 'invert': ('-invert', 'invert-model'),
         'court': ('-court', 'court-model'), 'strings': ('-strings', 'strings-model'),
         'stride': ('-stride', 'stride-model'), 'pulse': ('-pulse', 'pulse-model'),
         'episode': ('-episode', 'episode-model')}
FIELDS = ['families', 'negatives', 'trajectories', 'definitions', 'features']


def digest(obj):
    return hashlib.sha256(json.dumps(obj, sort_keys=True).encode()).hexdigest()


def read(path):
    return json.loads(path.read_text(encoding='utf8'))


def inputs(name):
    suffix, _ = HEADS[name]
    packet = read(DATA / ('approved' + suffix + '.json'))
    expected = set(FIELDS) | ({'poses'} if name == 'air' else {'task'})
    if set(packet) != expected or packet.get('task', 'air') != name:
        raise ValueError('Unexpected fields in training input')
    return packet


def compare(data, result):
    if result['text']['checksum'] != digest([data[k] for k in FIELDS]):
        raise ValueError('Captions, features or motion teachers do not match')
    if 'poses' in data and result['poses']['checksum'] != digest(data['poses']):
        raise ValueError('Pose teacher mismatch')
    if [*data['trajectories'], 'ground'] != result['text']['labels']:
        raise ValueError('Class order changed')


def prepare(name, packet, joint, pool, order=False):
    source = (ROOT / 'scripts/train-air.py').read_text(encoding='utf8')
    code, marker, _ = source.partition("if __name__ == '__main__':")
    if not marker:
        raise ValueError('No entry point in train-air.py')
    payload = json.dumps(packet, ensure_ascii=False, separators=(',', ':')).encode()
    encoded = base64.b64encode(zlib.compress(payload)).decode()
    path = DATA / ('colab-' + name + '.py')
    code += "\ntrain(json.loads(__import__('zlib').decompress(base64.b64decode('" + encoded + "'))), joint=" + repr(joint) + ", pool=" + repr(pool) + ", order=" + repr(order) + ")\n"
    compile(code, str(path), 'exec')
    path.write_text(code, encoding='utf8')
    print('Prepared locally', path, path.stat().st_size)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('job', choices=HEADS)
    parser.add_argument('--prepare', action='store_true')
    parser.add_argument('--joint', action='store_true', help='joint ranker and detector selection during training')
    parser.add_argument('--pool', action='store_true', help='compare averaged linear rankers in addition to single models')
    parser.add_argument('--result', type=Path, help='optional downloaded air-export.json')
    parser.add_argument('--order', action='store_true', help='learn word order and middle versus ending')
    args = parser.parse_args()
    data = inputs(args.job)
    print(args.job, 'input', digest([data[k] for k in FIELDS]))
    if args.prepare:
        prepare(args.job, data, args.joint, args.pool, args.order)
        return
    _, model = HEADS[args.job]
    published = dict(text=read(ROOT / 'service' / (model + '.json')),
                     poses=read(ROOT / 'src/authoring/air-poses.json') if 'poses' in data else None)
    compare(data, published)
    if args.result:
        returned = read(args.result)
        compare(data, returned)
        if any(returned[k] != published[k] for k in ('poses', 'text')):
            raise ValueError('Returned model differs from the one in the service')
        print('Returned model matches')
    print('Input verified')


if __name__ == '__main__':
    main()
