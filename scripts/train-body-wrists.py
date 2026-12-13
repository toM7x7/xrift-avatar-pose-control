"""CPU fit of root-relative wrist trajectories. No VRM, images or user inputs."""
from pathlib import Path
import numpy as np
import json,hashlib
from threadpoolctl import threadpool_limits

source=json.loads(Path('approved.json').read_text())
if set(source)!={'jump','stomp','wild','dogeza','collapse'}:
    raise ValueError('Unexpected training set')

def design(u,n):
    v=u*n
    k=np.floor(v).astype(int)
    t=(v-k)[:,None]
    w=np.hstack(((1-t)**3,4-6*t*t+3*t**3,1+3*t+3*t*t-3*t**3,t**3))/6
    x=np.zeros((len(k),n))
    x[np.arange(len(k))[:,None],(k[:,None]+np.arange(-1,3))%n]=w
    return x

tracks={}
with threadpool_limits(limits=1):
    for name,data in source.items():
        y=np.array(data['rows'])
        if y.shape!=(round(data['duration']*360),6) or not np.isfinite(y).all():
            raise ValueError(name)
        for density in (26,40,56,80,110,140,168):
            n=round(density*data['duration'])
            x=design(np.arange(len(y))/len(y),n)
            fit=np.linalg.lstsq(x[::2],y[::2],rcond=1e-9)[0]
            coeff=np.rint(fit*1e6).astype(int)
            err=np.linalg.norm((x@coeff/1e6-y).reshape(-1,2,3),axis=2)*1000
            if err.max()<1:
                break
        print(name,n,'heldout mm',err[1::2].max(),'max mm',err.max())
        if err.max()<1:
            tracks[name]=dict(digest=data['digest'],coeff=coeff.tolist())
out=Path('body-wrists.json')
out.write_text(json.dumps(tracks,separators=(',',':'))+'\n')
print(hashlib.sha256(out.read_bytes()).hexdigest())
