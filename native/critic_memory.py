"""Local pairwise preference learning. Only numerical features and vote keys are saved."""
from contextlib import contextmanager
import json,math,sqlite3,re
import numpy as np
from production import DATA

PANEL=("Emotion","Naturalness","Character","Continuity","Subtext","Voice","Technical")
DIM=len(PANEL)+4

@contextmanager
def database():
    path=DATA/"critic-v22.sqlite"
    if path.is_symlink():raise ValueError("Invalid critic storage.")
    db=sqlite3.connect(path,timeout=10)
    try:
        with db:
            db.execute("CREATE TABLE IF NOT EXISTS examples (id TEXT PRIMARY KEY, payload TEXT NOT NULL)")
            db.execute("""CREATE TABLE IF NOT EXISTS votes (item TEXT, axis TEXT, scene INTEGER,
                choice INTEGER, baseline INTEGER, predicted INTEGER, features TEXT, PRIMARY KEY(item,axis))""")
            yield db
    finally:db.close()


def vector(r):
    scores=[r["panel"].get(k) for k in PANEL]
    a,d,v=r["vad"]
    return [round(float(x),4) for x in [*((50 if s is None else s)/100 for s in scores),a,d,v,min(1,r["rate"]/300)]]


def weights(db):
    rows=db.execute("SELECT choice,features,axis FROM votes WHERE scene<80 AND choice IN (0,1) ORDER BY item,axis").fetchall()
    w=np.zeros(DIM)
    if rows:
        diffs=np.array([json.loads(d) for _,d,_ in rows])
        focus={"emotion":[0,4,7,8,9],"naturalness":[1,6,10],"character":[2,3,5]}
        for i,(_,_,axis) in enumerate(rows):
            if axis in focus:
                diffs[i]*=.25
                diffs[i,focus[axis]]*=4
        x=diffs*np.array([1 if c==0 else -1 for c,_,_ in rows])[:,None]
        # Regularized pairwise logistic regression. Bound influence on the final ranking.
        for _ in range(32):
            w+=.8*((x.T@(1/(1+np.exp(np.clip(x@w,-20,20)))))/len(x)-.12*w)
    return w,len(rows)


def predict(r):
    x=vector(r)
    with database() as db:
        w,n=weights(db)
    delta=round(12*math.tanh(float(w@(np.array(x)-.5)))*min(1,n/6),2)
    return dict(features=x,adjustment=delta,trained=n)


def stats(db):
    rows=db.execute("SELECT scene,choice,baseline,predicted FROM votes WHERE scene>=0").fetchall()
    test=[row for row in rows if row[0]>=80 and row[1]!=2]
    return dict(trained=db.execute("SELECT count(*) FROM votes WHERE scene<80 AND choice!=2").fetchone()[0],
        done=sorted(set(row[0] for row in rows)),held=len(test),rejected=sum(c==2 for _,c,_,_ in rows),
        baseline=sum(c==b for _,c,b,_ in test),agreed=sum(c==p for _,c,_,p in test),
        judgments=len(rows))


def vote(db,req):
    axis=req.get("axis")
    scene=req.get("scene",-1)
    key=req.get("key")
    choice=req.get("choice")
    pair=req.get("pair")
    if (axis not in ("emotion","naturalness","character","final") or type(scene)!=int or not -1<=scene<100
        or type(choice)!=int or choice not in (0,1,2) or not isinstance(pair,list) or len(pair)!=2
        or not isinstance(key,str) or not re.fullmatch("[a-f0-9]{64}",key)):
        raise ValueError("Invalid listening comparison.")
    if scene>=0:axis="final"
    for side in pair:
        if not isinstance(side,dict) or not isinstance(side.get("features"),list) or len(side["features"])!=DIM:
            raise ValueError("Both takes need a neural review.")
        if any(type(x) not in (int,float) or not 0<=x<=1 for x in side["features"]):
            raise ValueError("Invalid listening features.")
        if any(type(side.get(k)) not in (float,int) or not 0<=side[k]<=100 for k in ("score","base")):
            raise ValueError("Invalid listening score.")
    diff=[a-b for a,b in zip(pair[0]["features"],pair[1]["features"])]
    winner=lambda k: int(pair[1][k]>pair[0][k]) if pair[1][k]!=pair[0][k] else -1
    if scene>=80:
        # Keep only the initial blind prediction for each held-out scene.
        key="held-"+str(scene)
        if db.execute("SELECT 1 FROM votes WHERE item=?",(key,)).fetchone():
            raise ValueError("This held-out scene has already been judged.")
    db.execute("INSERT OR REPLACE INTO votes VALUES(?,?,?,?,?,?,?)",
               (key,axis,scene,choice,winner("base"),winner("score"),json.dumps(diff)))
    return stats(db)
