"""Colab CPU. Distil original reference choreography into a periodic pose network.
Run from a scratch directory. No network, motion downloads, avatars or user text.
"""
import hashlib
import json
import math
import time
from pathlib import Path

import numpy as np
import torch
from torch import nn

start = time.monotonic()
torch.set_num_threads(1)
torch.manual_seed(4702)
STYLES = ['groove', 'wave', 'robot', 'circle']
# Values native to the solver: metres in the shoulder frame (out, up, forward)
# and degrees for paired shoulder elevation, torso yaw/roll and head nod. Last two channels
# control how long the hips linger between the requested extrema.
CENTER = np.array([.35, -.07, .30] * 2 + [4, 4, 0, 0, 0, 0, 0])
SCALE = np.array([.12, .22, .08] * 2 + [5, 5, 7, 5, 4, .35, .55])


def reference(style, x, y, bpm, u):
    """One four-beat take. Distinct lead/lag, hand paths and accents."""
    t = u * (2 * math.pi)
    speed = (bpm - 110) / 40
    strength = max(x, y)
    size = (.30 + .70 * strength) * (1 - .095 * speed)
    beat = 2*t
    bounce = .5 - .5*np.cos(4*t)
    sin, cos = np.sin, np.cos
    hands, shoulders = [], []
    for side in (1, -1):
        if style == 'groove':
            # One arm rises on the load, the other follows the next beat.
            a = side * sin(beat - .18 + .08*speed)
            out = .035*a + .024*sin(beat + side*.7)
            lift = .194*a + .036*bounce*y + .017*sin(t)
            reach = .044*cos(beat)*side - .028*a
            yaw, roll, nod = 3*sin(beat+.5), -2*cos(beat), 2*sin(4*t-.4)
        elif style == 'wave':
            # Transfer travels shoulder -> elbow -> wrist, then to the other side.
            phi = t + side*(.99+.16*x) - .14*speed
            a = sin(phi)
            out = .069 + .088*cos(phi-.45)
            lift = .223*a + .039*sin(2*phi-.4)
            reach = -.036 - .052*cos(phi) + .02*sin(beat)
            yaw, roll, nod = 6*cos(t-.25), 5*sin(t), 3*sin(beat-.65)
        elif style == 'robot':
            # Two separate stops: lateral lock, then elbow lift, then reverse.
            lock = lambda z: np.tanh((2.9-.42*speed)*sin(z))
            a = side*lock(t-.23)
            out = .036 + .073*side*lock(t+1.26)
            lift = .166*a - .022*lock(beat)
            reach = .028 - .042*side*lock(t+1.26)
            yaw, roll, nod = 7*lock(t+.52), 2*lock(beat+.36), 3*lock(beat-.2)
        else:
            # Mirrored outward circles. Pull the hands in at the elbows first.
            phi = t + side*.08*x
            a = sin(phi)
            out = .006 + .141*cos(phi)
            lift = .222*a
            reach = -.003 - .05*cos(phi) + .024*sin(beat-.4)
            yaw, roll, nod = 2*sin(beat), 2*cos(t), -3*cos(t-.5)
        hands.extend([.35+out*size, -.07+lift*size, .30+reach*size])
        shoulders.append(4 + size*(3.4*a + .75*sin(t+.35*side)))
    # Each timing channel is multiplied by a zero-at-the-extrema envelope
    # at inference. This preserves the exact reach of both hip controls.
    brake = 1-.15*speed
    if style == 'wave':
        shift = -.31*cos(beat)*brake
        compression = .51*sin(t-.4)*brake
    elif style == 'robot':
        shift = .37*sin(beat)*brake
        compression = -.61*cos(4*t)*brake
    elif style == 'circle':
        shift = .23*cos(t)*brake
        compression = .47*sin(t+.7)*brake
    else:
        shift = -.09*cos(beat)*brake
        compression = .28*sin(4*t-.5)*brake
    return np.column_stack(hands + shoulders + [yaw*size, roll*size, nod*size,
                                               shift, compression])


def take(i, x, y, bpm, phases):
    one_hot = np.eye(len(STYLES))[i]
    control = np.r_[one_hot, x, y, max(x,y), (bpm-110)/40]
    angle = 2*math.pi*phases
    clock = [f(h*angle) for h in (1,2,3,4) for f in (np.sin, np.cos)]
    inputs = np.column_stack([np.tile(control,(len(phases),1))]+clock)
    targets = reference(STYLES[i], x, y, bpm, phases)
    return inputs, (targets-CENTER)/SCALE


def data(powers, rates, phases):
    takes = [take(i,x,y,bpm,phases) for i in range(len(STYLES))
             for x in powers for y in powers for bpm in rates]
    return [torch.from_numpy(np.vstack(a)).float() for a in zip(*takes)]


X, Y = data([0,.25,.5,.75,1], [75, 90, 110, 130, 150], np.arange(64)/64)
V, T = data([.13,.42,.68,.91], [83,103,119,143], (np.arange(61)+.37)/61)
net = nn.Sequential(nn.Linear(16,64),nn.Tanh(),nn.Linear(64,48),nn.Tanh(),nn.Linear(48,13))
opt = torch.optim.AdamW(net.parameters(), lr=.006, weight_decay=1e-5)
schedule = torch.optim.lr_scheduler.CosineAnnealingLR(opt, T_max=9000, eta_min=.00018)
for iteration in range(9000):
    sample = torch.randint(len(X), (384,))
    opt.zero_grad(set_to_none=True)
    loss = (net(X[sample])-Y[sample]).square().mean()
    loss.backward()
    opt.step()
    schedule.step()

# Validate the exact rounded coefficients delivered to the site.
layers = []
with torch.no_grad():
    for layer in net:
        if not isinstance(layer, nn.Linear):
            continue
        for arr in (layer.weight, layer.bias):
            arr.copy_(arr.round(decimals=6))
        layers.append(dict(w=layer.weight.tolist(), b=layer.bias.tolist()))
    diff = (net(V)-T).numpy()*SCALE
    wrist = np.linalg.norm(diff[:,:6].reshape(-1,2,3),axis=2)*1000
    # Compare with the best average pose for each held-out trajectory.
    tracks = T.numpy().reshape(-1,61,13)
    fixed = (tracks-tracks.mean(axis=1,keepdims=True))*SCALE
    static = np.linalg.norm(fixed[:,:,:6].reshape(-1,2,3),axis=2)*1000
    print('METRICS', len(X),len(V), 'wristMeanMm p95 max', wrist.mean(),
          np.percentile(wrist,95), wrist.max(), 'fixedMeanMm', static.mean(),
          'angleMAE', abs(diff[:,6:11]).mean(), 'timingMAE', abs(diff[:,11:]).mean())
    assert np.isfinite(diff).all() and np.percentile(wrist,95)<8
    # A deterministic browser parity check at an off-grid phase.
    i = 11215
    check = dict(input=V[i].tolist(),output=(net(V[i]).numpy()*SCALE+CENTER).tolist())

def rounded(x):
    if isinstance(x,dict):
        return {k:rounded(v) for k,v in x.items()}
    if isinstance(x,list):
        return [rounded(y) for y in x]
    return round(float(x),6) if isinstance(x,(int,float)) else x

out = dict(styles=STYLES,center=CENTER.tolist(),scale=SCALE.tolist(),layers=layers,check=check)
raw = json.dumps(rounded(out),separators=(',',':')).encode()
Path('motion-trajectory-v1.json').write_bytes(raw)
print('MODEL',len(raw),hashlib.sha256(raw).hexdigest())
print('CLI_TRAIN_OK',len(X)//64,len(V)//61,round(time.monotonic()-start,2))
