"""Colab CPU. Fit ridge regression from solved trajectories to gesture classes.
Run scripts/export-critic.mjs first. Never supply photos or user VRMs.
"""
import json
from pathlib import Path
import numpy as np

def train(rows):
    labels = sorted(set(r['label'] for r in rows))
    def matrix(mode):
        items = [r for r in rows if r['mode']==mode]
        x = np.array([r['x'] for r in items], dtype=float)
        return x / np.maximum(1.,np.linalg.norm(x,axis=1,keepdims=True)), np.array([labels.index(r['label']) for r in items])
    x,y=matrix('original')
    assert x.shape[1]==216 and len(set(y))==len(labels)
    # Dual ridge solution, no bias. Quantize before evaluating speed variants.
    # Equal mass per class so repeated transition beats cannot drown out
    # rare poses. Penalize each sample by the frequency of its class.
    penalty = .02 * np.diag(np.bincount(y)[y])
    coef = x.T @ np.linalg.solve(x@x.T + penalty,np.eye(len(labels))[y])
    w=np.rint(coef.T*10000).astype(int)
    for mode in ['original','slow','fast']:
        a,b=matrix(mode)
        pred=(a@w.T).argmax(axis=1)
        print(mode,int(sum(pred==b)),len(b),[(labels[t],labels[p]) for p,t in zip(pred,b) if p!=t])
    model=dict(labels=labels,weights=w.tolist(),scale=10000)
    Path('actor-critic.json').write_text(json.dumps(model,separators=(',',':'))+'\n',encoding='utf8')
if __name__=='__main__':
    train(json.loads(Path('critic-approved.json').read_text()))
