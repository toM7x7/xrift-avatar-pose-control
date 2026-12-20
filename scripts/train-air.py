"""Fit phase-dependent joints and Japanese -> motion on a standard CPU.
The photos stay in the local lab. The export script verifies all teachers.
"""
import base64
import hashlib
import json
import unicodedata
from pathlib import Path
import numpy as np
from scipy.linalg import null_space, solve
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.model_selection import StratifiedKFold
from sklearn.svm import SVC
from huggingface_hub import hf_hub_download
from safetensors.numpy import load_file
from tokenizers import Tokenizer

def digest(obj):
    return hashlib.sha256(json.dumps(obj, sort_keys=True).encode()).hexdigest()

def spline_matrix(size, spans):
    # Uniform non-interpolating cubic B-splines. Four coefficients contribute.
    t = np.linspace(0, spans, size)
    j = np.minimum(spans-1, np.floor(t).astype(int))
    x = t-j
    X = np.zeros((size, spans+3))
    X[np.arange(size)[:, None], j[:, None]+np.arange(4)] = np.stack([
        (1-x)**3, 4-6*x*x+3*x**3, 1+3*x+3*x*x-3*x**3, x**3], axis=1)/6
    # At launch and landing constrain both residual value and derivative.
    C = np.zeros((4, spans+3))
    C[0, :3] = C[2, -3:] = [1, 4, 1]
    C[1, :3] = C[3, -3:] = [-1, 0, 1]
    return X, null_space(C)

def fit_poses(poses):
    scale = np.full(24, 1000)
    positions = [10, 11, 12, 19, 20, 21]
    angles = np.delete(np.arange(24), positions)
    scale[positions] = 1000000
    cache = {}
    curves, validation = {}, {}
    for name, rows in poses.items():
        # Kick replaces each ankle XYZ with a blend weight, hip pitch
        # and knee flexion. A hover gesture uses blend, elbow direction
        # and lift at these positions. Keep all six at micro-unit precision.
        kick = name.startswith('airkick')
        Y = np.asarray(rows)
        base = Y[0]
        assert Y.shape == (481, 24) and np.allclose(base, Y[-1])
        for spans in [12, 16, 20, 24, 32, 40, 48, 60, 72, 80, 96, 120, 144, 160]:
            if spans not in cache:
                X, N = spline_matrix(len(rows), spans)
                cache[spans] = X, N @ np.linalg.pinv(X[::2] @ N)
            X, projector = cache[spans]
            Q = np.rint((projector @ (Y[::2]-base))*scale).astype(int)
            # The odd phases were not used for the least-squares fit.
            err = abs(X @ (Q/scale) + base - Y)
            deg = err[:, angles].max()
            mm = 1000 * err[:, positions].max()
            if deg <= .08 and mm <= .30:
                break
        assert deg <= .08 and mm <= .30, (name, mm, deg)
        # Deduplicate symmetric/zero channels. Store integer residuals.
        values, indices = np.unique(Q.T, axis=0, return_inverse=True)
        curves[name] = dict(base=base.tolist(), indices=indices.ravel().tolist(),
                            weights=values.tolist())
        angle_error = err[1::2, angles].max()
        if kick:
            rad_error = err[1::2, [11, 12, 20, 21]].max()
            angle_error = max(angle_error, np.degrees(rad_error))
            blend_error = err[1::2, [10, 19]].max()
            validation[name] = [spans, float(angle_error), None, float(blend_error)]
            print('curve', name, spans, 'max deg/blend', round(angle_error, 5), round(blend_error, 6))
        elif name.startswith('hover-'):
            blend_error = err[1::2, positions].max()
            validation[name] = [spans, float(angle_error), None, float(blend_error)]
            print('curve', name, spans, 'max deg/blend', round(angle_error, 5), round(blend_error, 6))
        else:
            validation[name] = [spans, float(angle_error), float(err[1::2, positions].max()*1000)]
            print('curve', name, spans, 'max deg/mm', round(deg, 5), round(mm, 5))
    return dict(version=1, checksum=digest(poses), curves=curves), validation

def fit_captions(families, negatives, trajectories, definitions, flags, joint=False, pool=False, blend_detectors=False, use_order=False):
    revision = '95b3d9c80a7ccf604e2b5daee7b1b3eed6b1a9d3'
    def get(name):
        return hf_hub_download('hotchpotch/static-embedding-japanese',
                               '0_StaticEmbedding/'+name, revision=revision, token=False)
    tok = Tokenizer.from_file(get('tokenizer.json'))
    vocab = json.loads(tok.to_str())['model']['vocab']
    E = next(iter(load_file(get('model.safetensors')).values()))[:len(vocab)]
    labels = list(trajectories.keys()) + ['ground']
    width = len(labels)
    negative = width - 1
    assert negative > 1 and len(set(labels)) == width
    strings, target, groups = [], [], []
    for j, (key, *texts) in enumerate(families):
        for t in texts:
            strings.append(t)
            target.append(labels.index(key))
            groups.append(j)
    size = len(strings)
    for key, cues in definitions.items():
        strings.extend(cues)
        target.extend([labels.index(key)]*len(cues))
    air_end = len(strings)
    strings.extend(negatives)
    texts = [unicodedata.normalize('NFKC', s).strip().lower() for s in strings]
    assert len(set(texts)) == len(texts)
    groups = np.array(groups)
    target = np.array(target + [negative]*len(negatives))
    # Relate the physical techniques (or different outcomes, with three takes
    # apiece) by their sampled motion. Preserve the accumulated rotation.
    paths = np.array(list(trajectories.values()), dtype=np.float64).reshape(negative, -1)
    paths -= paths.mean(axis=0)
    lengths = np.linalg.norm(paths, axis=1)
    unit = paths/lengths[:, None]
    affinity = np.eye(width)
    affinity[:negative, :negative] = unit @ unit.T
    Y = (.8*np.eye(width) + .2*affinity)[target]
    def embed(text):
        tokens = E[tok.encode(text, add_special_tokens=False).ids]
        if not use_order:
            return tokens.mean(axis=0)
        # Project the same token vectors three times: whole phrase,
        # ending minus opening, and edges minus middle. The last two
        # have zero mean for every length, including one token.
        x = (2*np.arange(len(tokens)) + 1)/len(tokens) - 1
        time = np.stack((np.ones_like(x), 1.5*x, 2*(x*x - np.mean(x*x))))
        return (time @ tokens / len(tokens)).ravel()
    X = np.vstack([embed(s) for s in texts]).astype(float)
    # Boolean features become binary 0/1. Use BLAS for the product,
    # preserving the exact integer-valued overlap of the small masks.
    F = np.asarray(flags, dtype=np.float64)
    assert len(F) == len(texts)
    # All hyperparameter candidates in one fold reuse the same cue
    # vectors. Form their inner products once with the fold's own rows.
    def features(ix):
        vec = TfidfVectorizer(analyzer='char', ngram_range=(1, 3), min_df=2, binary=True)
        vec.fit([texts[i] for i in ix])
        M = vec.transform(texts)
        avg = X[ix].mean(axis=0)
        delta = X-avg
        scale = np.sum(delta[ix]**2)/len(ix)
        return vec, M, avg, scale, delta @ delta[ix].T/scale, (M @ M[ix].T).toarray(), F @ F[ix].T
    def predict(ix, A, B, cue_kernel, sem, reg, balance, physical):
        K = sem*A+(1-sem)*B+physical*cue_kernel
        # Downweight abundant old vocabulary. Keep close counterexamples.
        confidence = np.where(ix >= air_end, balance, 1.)
        center = np.average(Y[ix], axis=0, weights=confidence)
        d = solve(K[ix]+np.diag(reg/confidence), Y[ix]-center, assume_a='pos')
        return K @ d+center, center, d
    # Fit an independent soft-margin classifier for "none of these".
    # A difficult motion vs another valid motion is not a negative example.
    # Reuse the same feature basis, so runtime still needs one linear pass.
    def separate(ix, A, B, cue_kernel, sem, penalty, balance, physical):
        K = sem*A+(1-sem)*B+physical*cue_kernel
        is_other = target[ix] == negative
        weights = np.where(ix >= air_end, balance, 1.)
        clf = SVC(kernel='precomputed', C=penalty, class_weight='balanced')
        clf.fit(K[ix], is_other, sample_weight=weights)
        # Keep the detector on approximately the same numeric scale
        # as the other columns for the per-token quantizer.
        center = .5 + .25 * clf.intercept_[0]
        d = np.zeros(len(ix))
        d[clf.support_] = .25 * clf.dual_coef_[0]
        return K @ d + center, center, d
    # Fold by scene family, never by individual paraphrase. The unrelated
    # vocabulary anchors have no role in model selection as test material.
    splitter = StratifiedKFold(n_splits=5, shuffle=True, random_state=734)
    pred, detectors = {}, {}
    for train, dev in splitter.split(families, [f[0] for f in families]):
        fit = np.r_[np.where(np.isin(groups, train))[0], np.arange(size, len(texts))]
        held = np.where(np.isin(groups, dev))[0]
        assert not set(train) & set(dev)
        *_, A, B, cue_kernel = features(fit)
        for sem in (.25, .5, .8):
            for reg in (.12, .8):
                for balance in (1., .09):
                    for physical in (.45, 2., 6.):
                        key = (sem, reg, balance, physical)
                        P, _, _ = predict(fit, A, B, cue_kernel, *key)
                        pred.setdefault(key, np.zeros((size, width)))[held] = P[held]
        for sem in (.25, .65):
            for penalty in (.4, 2.):
                for balance in (1., .15):
                    for physical in (.55, 3.):
                        key = (sem, penalty, balance, physical)
                        P, _, _ = separate(fit, A, B, cue_kernel, *key)
                        detectors.setdefault(key, np.zeros(size))[held] = P[held]
    truth = target[:size]
    airborne = truth < negative
    def measure(order, accept):
        first = order[:, 0] == truth
        correct = (order[:, :3] == truth[:, None]).any(axis=1)
        return [float((first & accept)[airborne].mean()),
                float((correct & accept)[airborne].mean()),
                float((~accept)[~airborne].mean()),
                float(first[airborne].mean()), float(accept[airborne].mean())]
    # Rank only the trajectories for the first task. A binary decision has
    # a different class prior. Fit it separately with all ground examples.
    def ranking(k):
        return np.argsort(-pred[k][:, :negative], axis=1)
    def quality(k):
        v = measure(ranking(k), np.ones(size, bool))
        return v[0] + .2*v[1]
    base = max(pred, key=quality)
    gates = {('ridge', *key): result[:, negative] for key, result in pred.items()}
    gates.update({('svm', *key): result for key, result in detectors.items()})
    gate_sets = {}
    if pool and blend_detectors:
        # A detector may mistake an unusual paraphrase for another action.
        # Pool complementary votes before quantization. Use the ordering of
        # positive and negative examples on withheld families to pick members.
        from sklearn.metrics import roc_auc_score
        ranked = sorted(gates, key=lambda k: -roc_auc_score(~airborne, gates[k]))
        ridge = [key for key in ranked if key[0] == 'ridge']
        svm = [key for key in ranked if key[0] == 'svm']
        mixes = [ranked[:3], ranked[:8], ridge[:3], svm[:3],
                 ridge[:1] + svm[:1], ridge[:3] + svm[:3], ridge[:6] + svm[:6]]
        for i, members in enumerate(mixes):
            if members in gate_sets.values():
                continue
            key = 'blend' + str(i)
            gate_sets[key] = members
            gates[key] = np.mean([gates[m] for m in members], axis=0)
    cuts = np.arange(-.65, .81, .01)

    # A good ranker among accepted inputs can give small margins for
    # difficult examples. Select by the combination the user receives.
    # All values here are out-of-fold predictions. This is model selection,
    # not a held-out estimate. No extra models are shipped to the browser.
    def select_gate(candidate):
        order = ranking(candidate)
        confidence = np.max(pred[candidate][:, :negative], axis=1)
        chosen = order[:, 0] == truth
        eligible = confidence >= .19
        yes = eligible & airborne & chosen
        other = eligible & ~airborne
        total_yes, total_other = airborne.sum(), (~airborne).sum()
        def count(ix):
            # First passing cutoff of each example. The extra bin is
            # beyond every cutoff and therefore never counted as a pass.
            return np.cumsum(np.bincount(ix, minlength=len(cuts)+1)[:-1])
        best = -np.inf
        for variant, rejected in gates.items():
            for k in (0., .25, .5, .75, 1., 1.5, 2.):
                lo = np.searchsorted(cuts, rejected - k*confidence)
                first = count(lo[yes]) / total_yes
                specificity = 1. - count(lo[other]) / total_other
                score = .56*first + .44*specificity - np.maximum(0, .9-specificity)
                peak = np.argmax(score)
                if score[peak] > best:
                    gate, threshold, margin, best = variant, float(cuts[peak]), k, score[peak]
        return best, candidate, gate, threshold, margin

    best = select_gate(base)
    ensemble = {}
    if joint or pool:
        rankings = [best] + [select_gate(k) for k in pred if k != base]
        best = max(rankings, key=lambda result: result[0])
        if pool:
            # Equal-weight means of linear rankers differing in their
            # emphasis on lexical, semantic, or body features. Test all
            # pooling strategies on the same out-of-fold predictions.
            ordered = sorted(pred, key=quality, reverse=True)
            passed = [r[1] for r in sorted(rankings, key=lambda r: -r[0])]
            def diverse(keys, index):
                return [next(k for k in keys if k[index] == v)
                        for v in sorted({k[index] for k in keys})]
            members = [ordered[:3], passed[:3], ordered[:8], passed[:8],
                       diverse(ordered, 0), diverse(ordered, 3),
                       diverse(passed, 0), diverse(passed, 3), [base, best[1]]]
            for i, subset in enumerate(members):
                key = 'pool' + str(i)
                ensemble[key] = subset
                pred[key] = np.mean([pred[m] for m in subset], axis=0)
                result = select_gate(key)
                if result[0] > best[0] + 1.e-9:
                    best = result
    _, head, gate, threshold, margin = best
    heads = ensemble.get(head, [head])
    order = ranking(head)
    chosen = order[:, 0] == truth
    confidence = np.max(pred[head][:, :negative], axis=1)
    accepted = (gates[gate] - margin * confidence <= threshold) & (confidence >= .19)
    per_class = {}
    for i, label in enumerate(labels):
        subset = truth == i
        if not np.any(subset):
            continue
        correct = ~accepted if i == negative else chosen & accepted
        per_class[label] = [int(correct[subset].sum()), int(subset.sum())]
    print('CV selected counts', per_class)
    scores = measure(order, accepted)
    print('selected ranker, ground detector, cutoff, margin', head, gate, round(threshold, 3), margin)
    if pool:
        print('Pooled heads', heads)
    print('family CV for selection: top1 top3 grounded ungated-top1 recall', np.round(scores, 4))
    allrows = np.arange(len(texts))
    vec, M, avg, scale, A, B, cue_kernel = features(allrows)
    def project(linear, lexical):
        if not use_order:
            return np.concatenate((E @ linear, lexical), axis=0)
        whole, direction, middle = np.split(linear, 3, axis=0)
        return np.concatenate((E @ whole, lexical, E @ direction, E @ middle), axis=0)

    def parameters(settings):
        sem, reg, balance, physical = settings
        _, center, d = predict(allrows, A, B, cue_kernel, *settings)
        linear = (X-avg).T@d*sem/scale
        W = project(linear, (M.T@d)*(1-sem))
        return W, center - avg@linear, (F.T@d)*physical
    # These linear models share the feature space. Average their weights
    # before quantization to keep a single pass at runtime.
    W, bias, detail = parameters(heads[0])
    for settings in heads[1:]:
        weights, b, cues = parameters(settings)
        W += weights
        bias += b
        detail += cues
    W /= len(heads)
    bias /= len(heads)
    detail /= len(heads)
    def detector_weights(key):
        if key[0] == 'ridge':
            Wg, bg, dg = parameters(key[1:])
            return Wg[:, negative], bg[negative], dg[:, negative]
        _, sem, _, _, physical = key
        _, center, d = separate(allrows, A, B, cue_kernel, *key[1:])
        linear = (X-avg).T@d*sem/scale
        return project(linear, (M.T@d)*(1-sem)), center - avg@linear, (F.T@d)*physical
    selected = gate_sets.get(gate, [gate])
    vectors = [detector_weights(m) for m in selected]
    W[:, negative], bias[negative], detail[:, negative] = (
        np.mean(values, axis=0) for values in zip(*vectors))
    peak = np.maximum(1, np.ceil(abs(W).max(axis=1)*4096))
    assert peak.max() <= 65535
    Q = np.round(7*4096*W/peak[:, None]).astype(np.int16)
    # One high nibble is padding when the class count is odd.
    if width % 2:
        Q = np.pad(Q, ((0, 0), (0, 1)))
    packed = ((Q[:, 0::2]+7)+16*(Q[:, 1::2]+7)).astype('u1')
    def pack(a):
        return base64.b64encode(a.tobytes()).decode()
    result = dict(version=3, detail=detail.round(7).tolist(), threshold=round(threshold, 4), revision=revision, rows=size, families=len(families),
                  anchors=len(negatives), cues=air_end-size, labels=labels, bias=bias.tolist(),
                  checksum=digest([families, negatives, trajectories, definitions, flags]),
                  vocabSize=len(vocab), grams=vec.get_feature_names_out().tolist(),
                  idf=pack(np.round(vec.idf_*4096).astype('<u2')),
                  scale=pack(peak.astype('<u2')), weights=pack(packed))
    if use_order:
        result['order'] = 2
    result['margin'] = margin
    # Keep the held-out class indices in the training output only, so
    # we can audit false positives separately from the runtime heuristics.
    decisions = np.where(accepted, order[:, 0], negative).astype(int).tolist()
    return result, dict(development=decisions, head=head, gate=gate, selection=scores, perClass=per_class, joint=joint,
                        heads=heads, pool=pool, detectors=selected)

def train(packet, joint=False, pool=False, order=False):
    poses, errors = (None, {}) if packet.get('task') in {'endings', 'reactions', 'signals', 'mime', 'contact', 'character', 'jet', 'sky', 'cast', 'hero', 'waltz', 'music', 'balance', 'invert', 'court', 'strings', 'stride', 'pulse', 'episode'} else fit_poses(packet['poses'])
    text, tuning = fit_captions(packet['families'], packet['negatives'], packet['trajectories'], packet['definitions'], packet['features'], joint,
                                pool, blend_detectors=packet.get('task') in {'hero', 'waltz', 'music', 'balance', 'invert', 'court', 'strings', 'stride', 'pulse', 'episode'},
                                use_order=order)
    data = dict(poses=poses, text=text, errors=errors, tuning=tuning)
    path = Path('air-export.json')
    path.write_text(json.dumps(data, separators=(',', ':'), ensure_ascii=False), encoding='utf8')
    print('packed bytes', path.stat().st_size)

if __name__ == '__main__':
    import argparse
    cli = argparse.ArgumentParser()
    cli.add_argument('source', type=Path, nargs='?', default=Path('artifacts/air/approved.json'))
    cli.add_argument('--joint', action='store_true')
    cli.add_argument('--pool', action='store_true')
    cli.add_argument('--order', action='store_true', help='learn two additional position-weighted token projections')
    args = cli.parse_args()
    train(json.loads(args.source.read_text(encoding='utf8')), joint=args.joint, pool=args.pool, order=args.order)
