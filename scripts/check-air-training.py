"""Exercise both Japanese model exports on tiny synthetic data, without a network."""
from importlib.util import spec_from_file_location, module_from_spec
from pathlib import Path
from types import SimpleNamespace
import base64
import json
import numpy as np

spec = spec_from_file_location('training', Path(__file__).with_name('train-air.py'))
lab = module_from_spec(spec)
spec.loader.exec_module(lab)
lab.hf_hub_download = lambda *args, **kwargs: 'synthetic'
words = '白赤青黄緑紺黒金銀紫橙虹太陽日空地喜驚沈飛風車輪雨雪上空鳥雲丸雫'

class Tiny:
    @staticmethod
    def from_file(path):
        return Tiny()

    def to_str(self):
        return json.dumps({'model': {'vocab': list(words)}})

    def encode(self, text, add_special_tokens=False):
        return SimpleNamespace(ids=[words.index(c) for c in text])

lab.Tokenizer = Tiny
lab.load_file = lambda _: {'E': np.random.default_rng(42).normal(size=(len(words), 7))}
families = []
for key, start in [('a', '喜沈'), ('b', '沈喜'), ('ground', '白雲')]:
    for token in '赤青黄緑紺':
        families.append([key, token+start, start+token])
for order in (False, True):
    model, tuning = lab.fit_captions(families, ['金銀', '風車'], {'a': [[1., 0.]], 'b': [[0., 1.]]},
                                     {}, [[0, 1]]*32, joint=True, pool=True, blend_detectors=True,
                                     use_order=order)
    assert model.get('order', 0) == 2*order
    rows = (1+2*order)*len(words)+len(model['grams'])
    assert len(base64.b64decode(model['weights'])) == rows*2
    assert len(base64.b64decode(model['scale'])) == rows*2
    assert len(tuning['development']) == 30
    json.dumps([model, tuning], allow_nan=False)
    print('checked order', order, 'rows', rows)
