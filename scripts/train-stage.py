"""Colab CPU. Learn two motion distributions from scene families.
Run from repo root or inject only the original data rows into a Colab cell.
The Japanese static embedding is frozen. Only the two heads are trained.
"""
import base64, json, hashlib, os, unicodedata
from pathlib import Path
import numpy as np
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.model_selection import GroupShuffleSplit
from scipy.linalg import solve
from huggingface_hub import hf_hub_download
from safetensors.numpy import load_file
from tokenizers import Tokenizer

def load_rows():
    return sum([json.loads(Path('scripts/director-'+part+'.json').read_text(encoding='utf8')) for part in ('stories','figures')],[])

def load_anchors():
    return json.loads(Path("scripts/stage-anchors.json").read_text(encoding="utf8"))

def train_director(rows, anchors):
    revision = '95b3d9c80a7ccf604e2b5daee7b1b3eed6b1a9d3'
    def get(name):
        return hf_hub_download('hotchpotch/static-embedding-japanese',
                               '0_StaticEmbedding/'+name, revision=revision)
    tok=Tokenizer.from_file(get('tokenizer.json'))
    vocab=json.loads(tok.to_str())['model']['vocab']
    E=next(iter(load_file(get('model.safetensors')).values()))[:len(vocab)]
    def indices(text):
        return tok.encode(text,add_special_tokens=False).ids
    labels=sorted(set(k for row in rows for plan in row['plans'] for k in plan.split('-')))
    num=len(labels)
    assert num>10
    strings,targets,group=[],[],[]
    assert len(set(r['id'] for r in rows))==len(rows)
    for row in rows:
        for text in row['texts']:
            strings.append(unicodedata.normalize('NFKC',text).lower().strip())
            targets.append([[labels.index(plan.split('-')[i]) for i in (0,-1)] for plan in row['plans']])
            group.append(row['id'])
    scene_count=len(strings)
    assert set(anchors)==set(labels)
    for key, cues in anchors.items():
        for cue in cues:
            strings.append(unicodedata.normalize('NFKC',cue).lower().strip())
            targets.append([[labels.index(key)]*2]*3)
    assert len(set(strings))==len(strings)
    T=np.array(targets)
    def compose(credit):
        result=np.zeros((len(strings),num*2))
        for i in (0,1):
            for j,weight in enumerate((1,credit,credit)):
                result[np.arange(len(strings)),i*num+T[:,j,i]]+=weight
        return result/(1+2*credit)
    def mean(ids):
        return np.mean(E[ids],axis=0)
    X=np.vstack([mean(indices(t)) for t in strings]).astype(float)
    def features(ix):
        vec=TfidfVectorizer(analyzer='char',ngram_range=(1,3),min_df=2,binary=True,sublinear_tf=False)
        vec.fit([strings[i] for i in ix])
        return vec,vec.transform(strings)
    def kernels(ix,M):
        # Standardize the semantic and character features on the fit rows.
        avg=X[ix].mean(axis=0)
        delta=X-avg
        scale=(delta[ix]**2).sum()/len(ix)
        return delta@delta[ix].T/scale, (M@M[ix].T).toarray(), avg, scale
    def accuracy(pred,ix):
        order=pred.reshape(len(ix),2,num).argsort(axis=2)[:,:,::-1]
        hit=T[ix,0,:]==order[:,:,0]
        top3=(T[ix,0,:,None]==order[:,:,:3]).any(axis=2)
        allowed=(T[ix]==order[:,None,:,0]).any(axis=1)
        return [float(hit[:,1].mean()),float(hit[:,0].mean()),float(hit.all(axis=1).mean()),
                float(top3.mean()),float(allowed.mean())]
    ss=GroupShuffleSplit(n_splits=3,test_size=.2,random_state=327)
    trial={}
    for fit,dev in ss.split(X[:scene_count],groups=group):
        assert not (set(np.array(group)[fit]) & set(np.array(group)[dev]))
        fit=np.concatenate([fit, np.arange(scene_count,len(strings))])
        _,M=features(fit)
        A,B,_,_=kernels(fit,M)
        targets_by_weight=[compose(c)[fit] for c in (0,.25)]
        Y=np.concatenate(targets_by_weight,axis=1)
        center=Y.mean(axis=0)
        for sem in (.25,.65,.9):
            K=sem*A+(1-sem)*B
            for reg in (.18,.75):
                d=solve(K[fit]+reg*np.eye(len(fit)),Y-center,assume_a='pos')
                pred=K[dev]@d+center
                for credit,p in zip((0,.25),np.hsplit(pred,2)):
                    trial.setdefault((sem,reg,credit),[]).append(accuracy(p,dev))
    def objective(v):
        return np.mean(v,axis=0) @ [.36,.18,.24,.12,.1]
    best=max(trial,key=lambda k:objective(trial[k]))
    sem,reg,credit=best
    print('fit rows',len(strings),'groups',len(rows),'labels',num,'chosen',best)
    print('grouped development end/start/pair/top3/allowed',np.round(np.mean(trial[best],axis=0),4))
    allrows=np.arange(len(X))
    vec,M=features(allrows)
    A,B,avg,scale=kernels(allrows,M)
    Y=compose(credit)
    center=Y.mean(axis=0)
    d=solve(sem*A+(1-sem)*B+reg*np.eye(len(X)),Y-center,assume_a='pos')
    head=(X-avg).T@d*sem/scale
    bias=center-avg@head
    W=np.vstack((E@head,(M.T@d)*(1-sem)))
    # Pack two signed weights per byte. The browser shares the existing tokenizer.
    peak=np.maximum(1,np.ceil(abs(W).max(axis=1)*4096))
    assert peak.max()<=65535
    Q=np.round(7*4096*W/peak[:,None]).astype(np.int16)
    packed=((Q[:,0::2]+7)+16*(Q[:,1::2]+7)).astype('u1')
    def pack(a):
        return base64.b64encode(a.tobytes()).decode()
    data=dict(version=1,revision=revision,rows=scene_count,anchors=len(strings)-scene_count,families=len(rows),
              checksum=hashlib.sha256(json.dumps([rows,anchors],sort_keys=True).encode()).hexdigest(),
              labels=labels,bias=bias.tolist(),vocabSize=len(vocab),
              grams=vec.get_feature_names_out().tolist(),idf=pack(np.round(vec.idf_*4096).astype('<u2')),
              scale=pack(peak.astype('<u2')),weights=pack(packed))
    path=Path('stage-model.json')
    path.write_text(json.dumps(data,separators=(',',':'),ensure_ascii=False),encoding='utf8')
    print('packed bytes',path.stat().st_size)

if __name__=='__main__':
    train_director(load_rows(),load_anchors())
