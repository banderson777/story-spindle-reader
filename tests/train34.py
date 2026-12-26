"""Fit a small performance controller to fixed original numerical exercises only."""
import hashlib
import json
import os
from pathlib import Path

os.environ["OPENBLAS_NUM_THREADS"] = "1"
import numpy as np

ROOT = Path(__file__).resolve().parents[1]
SEED = 34017
# Dialogue pairs specify the changing information. Split by complete scenario
# before expanding emotions, lengths or different readings of a reply.
PAIRS = [
    ("Who found the kite?", "{who} found the {thing}", 0),
    ("What did you find?", "I found the {thing}", -1),
    ("Did you hide it?", "I moved the {thing}", 1),
    ("Are you certain?", "I thought it was {who}", -1),
    ("Was it lost?", "The {thing} was safe", -1),
    ("Is it over?", "We can go home now", 3),
    ("Where is it?", "The {thing} is here", -1),
    ("Who was there?", "Only {who} was there", 1),
    ("Which one?", "Take the little {thing}", 2),
    ("Did you hear that?", "Was that {who}", 2),
    ("What happened?", "The {thing} fell", -1),
    ("Are we alone?", "I think I heard {who}", 3),
    ("Will you wait?", "I will wait for {who}", 1),
    ("Did you forget?", "I remember the {thing}", 1),
    ("Is this yours?", "It belongs to {who}", -1),
    ("Who left first?", "{who} left before the rain", 0),
]
FEELINGS = [(0, 0), (.85, -.36), (-.83, .81), (.9, .75), (-.86, -.68), (-.56, .28)]
WEAK = set("it i the was for we is can to that were did you are".split())


def exercises():
    for scenario, (prompt, reply, focus) in enumerate(PAIRS):
        for who in ("Nell", "Leo", "Eliza"):
            for thing in ("map", "ribbon", "lantern"):
                for j, (val, drive) in enumerate(FEELINGS):
                    for ending in (".", "?", ","):
                        for turn, words in enumerate((prompt[:-1], reply.format(who=who, thing=thing))):
                            mark = ending if turn else "?"
                            prior = FEELINGS[(scenario+j+1) % len(FEELINGS)][0] if turn else 0
                            tokens = words.lower().split()
                            target = focus % len(tokens) if turn else len(tokens)-1
                            for i, word in enumerate(tokens):
                                n = max(1, sum(c in "aeiou" for c in word.rstrip("e")))
                                pos = i / max(1, len(tokens)-1)
                                strong = i == target
                                weak = word in WEAK and not strong
                                end = i == len(tokens)-1
                                dialogue = (scenario+j) % 2
                                gap = np.clip(target-i, -3, 3) / 3
                                x = [pos, end, not weak, weak, strong, gap, mark == "?", mark == ",",
                                     val, drive, prior, turn, min(3, n)/3, dialogue]
                                # Bounded residuals for pitch, duration, effort, air and pitch exit.
                                arc = np.sin(pos*np.pi)
                                tension = (val-prior)*turn
                                lift = .57*strong + .2*arc - .23*weak + .23*drive + .12*tension
                                length = .28*strong + .31*end - .32*weak - .29*drive - .16*dialogue + .2*x[12]
                                force = .28*strong + .39*drive - .22*weak - .17*pos + .12*tension
                                air = .27*pos - .32*drive - .25*val + .21*abs(tension) - .18*strong
                                tail = end*(.68 if mark == "?" else .31 if mark == "," else -.43)
                                yield scenario, x, [lift, length, force, air, tail+.21*gap+.12*val]


def train():
    rng = np.random.default_rng(SEED)
    groups, xs, ys = zip(*exercises())
    train_mask = np.array(groups) % 5 != 4
    x, y = np.array(xs), np.array(ys)
    a, b = x[train_mask], y[train_mask]
    params = [rng.normal(0, .22, (14, 24)), np.zeros(24), rng.normal(0, .17, (24, 5)), np.zeros(5)]
    w, bias, out, offset = params
    m, v = [np.zeros_like(p) for p in params], [np.zeros_like(p) for p in params]
    step = 0
    for _ in range(28):
        for ids in np.array_split(rng.permutation(len(a)), 80):
            step += 1
            h = np.tanh(a[ids] @ w + bias)
            err = (h @ out + offset - b[ids])/len(ids)
            dz = (err @ out.T)*(1-h*h)
            for k, g in enumerate([a[ids].T @ dz, dz.sum(0), h.T @ err, err.sum(0)]):
                m[k] = .9*m[k] + .1*g
                v[k] = .999*v[k] + .001*g*g
                params[k] -= .006*m[k]/(1-.9**step)/(np.sqrt(v[k]/(1-.999**step))+1e-8)
    data = [p.round(7).tolist() for p in params]
    w, bias, out, offset = map(np.array, data)
    prediction = np.tanh(x[~train_mask] @ w + bias) @ out + offset
    rmse = np.sqrt(np.mean((prediction-y[~train_mask])**2))
    baseline = np.sqrt(np.mean((b.mean(0)-y[~train_mask])**2))
    if not rmse < .04:
        raise ValueError("Controller failed synthetic validation")
    report = dict(id="independent-34.1", seed=SEED, architecture=[14, 24, 5],
                  inputs="Fixed original two-turn exercises with numerical targets",
                  humanRecordings=0, externalWeights=0, manuscriptTraining=False, benchmarkTraining=False,
                  scenarios=len(PAIRS), heldOut=[i for i in range(len(PAIRS)) if i % 5 == 4],
                  trainingWords=len(a), validationWords=len(x)-len(a),
                  validationRMSE=round(float(rmse), 6), constantRMSE=round(float(baseline), 6),
                  parameterSHA256=hashlib.sha256(np.concatenate([p.flatten() for p in (w,bias,out,offset)]).astype("<f4").tobytes()).hexdigest())
    print(report)
    return "globalThis.SpindleWeights34="+json.dumps(dict(report=report, params=data), separators=(",", ":"))+";\n"


if __name__ == "__main__":
    (ROOT/"extension"/"weights34.js").write_text(train(), encoding="utf-8")
