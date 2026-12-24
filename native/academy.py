"""Local, opt-in performance training. No imports from voice, reference or vote libraries."""
from contextlib import contextmanager
from datetime import datetime,timezone,date
import hashlib,json,math,re,sqlite3,uuid
import numpy as np
from production import DATA,CACHE,digest
from clone_audio import samples,RATE
from performance import WORDS
import technique as t

ROOT=DATA/"PerformanceLearning"
REQUIRED=("recording","script","performers","training","outputs","comparison")
SOURCES=("Own performance","Commissioned","Licensed collection","Verified public domain")
def today():return datetime.now(timezone.utc).date().isoformat()
def uid():return uuid.uuid4().hex
def required(value,label,n=96):
    if not isinstance(value,str) or not 1<=len(value.strip())<=n:raise ValueError("Check "+label+".")
    return value.strip()

def labels(r):
    if r.get("style") not in t.STYLES or any(r.get(k) not in t.MOODS for k in ("surface","hidden")):
        raise ValueError("Choose a style, surface and underlying emotion.")
    if type(r.get("strength"))!=int or not 0<=r["strength"]<=100:raise ValueError("Check intensity.")
    return {k:r[k] for k in ("style","surface","hidden","strength")}

def strict_source(g):
    source=" ".join(str(g.get(k,"")) for k in ("holder","performer","agreement","name"))
    if re.search(r"basis[\W_]*(?:ai|global[\W_]*emotions|data[\W_]*licen[cs]e)|withbasis",source,re.I) or str(g.get("holder","")).strip().lower()=="basis":
        raise ValueError("Basis Global Emotions is excluded under the strict source policy.")
    if g.get("source")=="Licensed collection":
        raise ValueError("Licensed collections are disabled under the strict source policy.")

def check_grant(g,expiry=False):
    if not expiry:strict_source(g)
    if g.get("source") not in SOURCES or any(g.get(k) is not True for k in REQUIRED):
        raise ValueError("All rights, performance consent and permitted uses must be documented.")
    for k in ("holder","performer","agreement"):required(g.get(k),k)
    if not re.fullmatch("[a-f0-9]{64}",str(g.get("proof",""))):raise ValueError("Attach the permission document.")
    if not isinstance(g.get("until"),str) or not re.fullmatch(r"\d{4}-\d{2}-\d{2}",g["until"]) or date.fromisoformat(g["until"]).isoformat()<today():
        raise ValueError("Permission missing or expired. Review the rights register.")

def grant(db,key):
    row=db.execute("SELECT info FROM grants WHERE id=? AND state='active'",(required(key,"permission"),)).fetchone()
    if not row:raise ValueError("No active licence for this recording.")
    g=json.loads(row[0]);check_grant(g)
    return g

def version(db):
    return db.execute("SELECT value FROM state WHERE key='selected'").fetchone()[0]

def read(db,key):
    row=db.execute("SELECT info FROM versions WHERE id=?",(key,)).fetchone()
    if not row:raise ValueError("Learning version unavailable. Refresh the training studio.")
    return json.loads(row[0])

def select(db,key):
    db.execute("UPDATE state SET value=? WHERE key='selected'",(key,))

def clips(db,ids):
    if not ids:return []
    rows=[]
    for i,code,info in db.execute("SELECT id,permission,info FROM clips WHERE approved=1 ORDER BY id"):
        if i in ids:
            g=grant(db,code)
            r=json.loads(info)
            rows.append(dict(r,id=i,performer=r.get("speakerCode") or g["performer"]))
    if len(rows)!=len(ids):raise ValueError("A recording is no longer eligible. Rebuild the model.")
    return rows

def save(db,ids,lessons,reason):
    records=clips(db,set(ids))
    train=[r for r in records if not r["holdout"]]
    if len(train)<2:
        select(db,"")
        return ""
    if len({r["wordKey"] for r in train})<2:raise ValueError("Use at least two different training scripts.")
    if {r["wordKey"] for r in train}&{r["wordKey"] for r in records if r["holdout"]}:
        raise ValueError("Keep evaluation scripts separate from training scripts.")
    model=t.fit(train)
    key=uid()
    scores=[]
    for r in records:
        if not r["holdout"]:continue
        target,_,_=t.predict(model,r,dict(zip(t.CONTROLS,t.DEFAULTS)))
        scores.append(abs(np.array(r["features"])-target))
    test=None
    if scores:
        mean=np.mean(scores,axis=0)
        test=dict(pace=round(float(mean[0]),1),pitch=round(float(mean[10]),1),pause=round(float(mean[6])*1000))
    item=dict(ids=sorted(ids),model=model,lessons=lessons,test=test,training=len(train),
              validation=len(scores),reason=reason,day=today(),performers=len({r["performer"].casefold() for r in train}))
    db.execute("INSERT INTO versions VALUES (?,?)",(key,json.dumps(item,allow_nan=False)))
    select(db,key)
    return key

def purge(db,ids,why):
    """Remove source descriptors, dependent models and preferences before rebuilding."""
    if not ids:return
    current=version(db)
    remaining=None
    for key,raw in db.execute("SELECT id,info FROM versions").fetchall():
        item=json.loads(raw)
        if not ids.intersection(item["ids"]):continue
        if key==current:remaining=set(item["ids"])-ids
        db.execute("DELETE FROM versions WHERE id=?",(key,))
        db.execute("DELETE FROM trials WHERE version=?",(key,))
        db.execute("INSERT OR IGNORE INTO pending_cleanup VALUES(?)",(key,))
    db.executemany("DELETE FROM clips WHERE id=?",[(i,) for i in ids])
    if remaining is not None:
        select(db,"")
        # No feedback learned from withdrawn performances survives.
        eligible=clips(db,remaining)
        if len({r["wordKey"] for r in eligible if not r["holdout"]})>=2:save(db,remaining,[],why)

def expire(db):
    expired=set()
    for key,raw in db.execute("SELECT id,info FROM grants WHERE state IN ('active','blocked')").fetchall():
        g=json.loads(raw)
        try:check_grant(g,expiry=True)
        except ValueError:expired.add(key)
        try:strict_source(g)
        except ValueError:
            db.execute("UPDATE grants SET state='blocked' WHERE id=?",(key,))
    # Quarantine legacy versions without deleting user data or retraining from it.
    current=version(db)
    if current and blocked(db).intersection(read(db,current)["ids"]):select(db,"")
    if expired:
        db.executemany("UPDATE grants SET state='expired' WHERE id=?",[(k,) for k in expired])
        purge(db,{i for i,g in db.execute("SELECT id,permission FROM clips") if g in expired},"Expiry rebuild")

def blocked(db):
    return {i for i, in db.execute("SELECT clips.id FROM clips JOIN grants ON clips.permission=grants.id WHERE grants.state='blocked'")}

def cleanup(db):
    # A playing or locked cache file must never prevent revocation.
    for key, in db.execute("SELECT id FROM pending_cleanup").fetchall():
        if not re.fullmatch("[a-f0-9]{32}",key):continue
        try:
            for path in CACHE.glob("learned-"+key+"-*"):
                if path.suffix in (".wav",".turn"):path.unlink(missing_ok=True)
        except OSError:continue
        db.execute("DELETE FROM pending_cleanup WHERE id=?",(key,))

@contextmanager
def database():
    path=ROOT/"academy.sqlite"
    if ROOT.is_symlink() or path.is_symlink():raise ValueError("Invalid training folder.")
    ROOT.mkdir(parents=True,exist_ok=True)
    db=sqlite3.connect(path,timeout=15)
    try:
        db.executescript("""
        PRAGMA secure_delete=ON;
        CREATE TABLE IF NOT EXISTS grants(id TEXT PRIMARY KEY,info TEXT,state TEXT);
        CREATE TABLE IF NOT EXISTS clips(id TEXT PRIMARY KEY,permission TEXT,info TEXT,approved INTEGER,signature TEXT UNIQUE);
        CREATE TABLE IF NOT EXISTS versions(id TEXT PRIMARY KEY,info TEXT);
        CREATE TABLE IF NOT EXISTS state(key TEXT PRIMARY KEY,value TEXT);
        CREATE TABLE IF NOT EXISTS trials(version TEXT,baseline TEXT,winner TEXT);
        CREATE TABLE IF NOT EXISTS pending_cleanup(id TEXT PRIMARY KEY);
        INSERT OR IGNORE INTO state VALUES('selected','');
        """)
        with db:
            db.execute("BEGIN IMMEDIATE")
            expire(db)
            cleanup(db)
        with db:
            db.execute("BEGIN IMMEDIATE")
            yield db
            cleanup(db)
    finally:db.close()

def validate_input(req):
    strict_source(req)
    with database() as db:grant(db,req.get("permission"))
    labels(req)
    if req.get("authorized") is not True or req.get("cleared") is not True:
        raise ValueError("Confirm that this file and every performer are covered.")

def sections(y):
    """Separate turns at quiet gaps and likely changes of speaker. Never unmix simultaneous voices."""
    from profiling import runs
    level=np.sqrt(np.mean(y[:len(y)//480*480].reshape(-1,480)**2,axis=1))
    gaps=runs(level<max(.002,np.percentile(level,94)*.065))
    cuts=[0]
    for a,b in gaps:
        mid=int(a+b)*240
        if mid-cuts[-1]<RATE or len(y)-mid<RATE or b-a<7:continue
        # Keep a speaker change at a short conversational gap, but avoid
        # splitting a single speaker at every hesitation.
        if b-a>=24 or t.similarity(t.sketch(y[mid-RATE:mid]),t.sketch(y[mid:mid+RATE]))<.53:
            cuts.append(mid)
    cuts.append(len(y))
    for a,b in zip(cuts,cuts[1:]):
        if b-a>20*RATE:raise ValueError("Split long speech into turns up to 20 seconds.")
        yield a,b

def ingest(req,path):
    import regional
    validate_input(req)
    y=samples(path)
    if not RATE<=len(y)<=RATE*60:raise ValueError("Use 1–60 seconds. Split longer recordings.")
    parts=list(sections(y)) if req.get("split") is True else [(0,len(y))]
    source=required(req.get("name"),"recording name",140)
    results=[];groups=[]
    for start,end in parts:
        clip=y[start:end]
        if len(clip)>20*RATE:raise ValueError("Use split turns or a clip of at most 20 seconds.")
        if np.mean(abs(clip)>=.999)>.001:raise ValueError("Recording clipped. Choose a cleaner source.")
        if np.max(abs(clip))<.018:raise ValueError("Recording too quiet.")
        signature=hashlib.sha256((clip*32768).astype("<i2").tobytes()).hexdigest()
        imprint=t.sketch(clip)
        match=next((j for j,x in enumerate(groups) if t.similarity(x,imprint)>.68),None)
        if match is None:match=len(groups);groups.append(imprint)
        try:text=regional.listen(clip,words=True)[:320]
        except (OSError,ValueError,RuntimeError):text=""
        values=t.features(clip,len(WORDS.findall(text)))
        if values[2]<.06:raise ValueError("Insufficient voiced speech for performance learning.")
        issues=[]
        if values[1]<.52:issues.append("Long pauses")
        if np.max(abs(clip))<.09:issues.append("Low level")
        if not text:issues.append("Transcript required")
        row=dict(**labels(req),name=source,seconds=round(len(clip)/RATE,2),start=round(start/RATE,2),
                 group=match+1,text=text,features=values,imprint=imprint,issues=issues,holdout=req.get("holdout") is True)
        results.append((uid(),req["permission"],json.dumps(row,allow_nan=False),0,signature))
    with database() as db:
        grant(db,req["permission"])
        try:db.executemany("INSERT INTO clips VALUES(?,?,?,?,?)",results)
        except sqlite3.IntegrityError:raise ValueError("Duplicate training audio. Review existing clips.") from None
    return dict(count=len(results),groups=len(groups))

def summary(db):
    excluded=blocked(db)
    grants=[]
    for i,raw,status in db.execute("SELECT id,info,state FROM grants ORDER BY rowid DESC"):
        grants.append(dict(json.loads(raw),id=i,state=status))
    versions=[]
    for key,raw in db.execute("SELECT id,info FROM versions ORDER BY rowid DESC"):
        item=json.loads(raw)
        if excluded.intersection(item["ids"]):continue
        versions.append(dict(id=key,**{k:item[k] for k in ("test","training","validation","performers","reason","day")},votes=len(item["lessons"])))
    selected=version(db)
    active=read(db,selected) if selected else None
    items=[]
    for i,permission,raw,ok in db.execute("SELECT id,permission,info,approved FROM clips ORDER BY rowid DESC"):
        if i in excluded:continue
        r=json.loads(raw)
        items.append(dict(id=i,permission=permission,name=r["name"],start=r["start"],approved=bool(ok),holdout=r["holdout"]))
    trials=[list(row) for row in db.execute("SELECT baseline,winner,count(*) FROM trials WHERE version=? GROUP BY baseline,winner",(selected,))]
    return dict(grants=grants,versions=versions,selected=selected,clips=items,styles=t.STYLES,moods=t.MOODS,
                feedback=t.FEEDBACK,trials=trials,features=t.FEATURES,controls=dict(zip(t.CONTROLS,t.DEFAULTS)),
                lessons=active["lessons"][-1:] if active else [])

def library(req):
    from lessons import SCRIPTS
    op=req.get("operation")
    if op=="curriculum":return dict(scripts=SCRIPTS)
    key=req.get("id")
    with database() as db:
        if op=="validate":
            if not key or version(db)!=key:raise ValueError("Model changed. Refresh the learning studio.")
            return {"ok":True}
        if op=="register":
            g={k:req.get(k) for k in (*REQUIRED,"holder","performer","agreement","source","proof","until")}
            check_grant(g)
            if any(json.loads(row[0])["proof"]==g["proof"] for row in db.execute("SELECT info FROM grants")):
                raise ValueError("Agreement already registered. Use the existing permission or a new agreement.")
            g["registered"]=today()
            db.execute("INSERT INTO grants VALUES(?,?,'active')",(uid(),json.dumps(g)))
        elif op=="revoke":
            if not db.execute("SELECT 1 FROM grants WHERE id=? AND state IN ('active','blocked')",(required(key,"permission"),)).fetchone():
                raise ValueError("Select an active or blocked grant.")
            if req.get("confirm") is not True:raise ValueError("Confirm revocation.")
            db.execute("UPDATE grants SET state='revoked' WHERE id=?",(key,))
            purge(db,{i for i, in db.execute("SELECT id FROM clips WHERE permission=?",(key,))},"Rights rebuild")
        elif op in ("view","approve","remove"):
            row=db.execute("SELECT permission,info,approved,signature FROM clips WHERE id=?",(key,)).fetchone()
            if not row:raise ValueError("Select an available recording.")
            permission,raw,approved,signature=row
            grant(db,permission);r=json.loads(raw)
            if op=="view":
                r.pop("imprint")
                return dict(r,signature=signature,approved=bool(approved))
            if op=="remove":
                if req.get("confirm") is not True:raise ValueError("Confirm removal first.")
                purge(db,{key},"Removal rebuild")
            else:
                if approved or req.get("reviewed") is not True:raise ValueError("Confirm a clean single speaker and the transcript.")
                r.update(labels(req))
                if req.get("speakerCode"):
                    r["speakerCode"]=required(req["speakerCode"],"performer code",60)
                words=WORDS.findall(required(req.get("text"),"corrected transcript",320))
                if not 1<=len(words)<=60:raise ValueError("Use 1–60 spoken words.")
                r.pop("text")
                r["wordKey"]=digest([w.casefold() for w in words])
                if req.get("holdout") is not True and any(s["reserved"] and
                        r["wordKey"]==digest([w.casefold() for w in WORDS.findall(s["text"])]) for s in SCRIPTS):
                    raise ValueError("This curriculum script is reserved. Select evaluation only.")
                r["features"][0]=round(len(words)*60/max(.25,r["seconds"]-r["features"][3]-r["features"][4]),4)
                if not 30<=r["features"][0]<=390:raise ValueError("Check transcript and speaking rate.")
                r.update(holdout=req.get("holdout") is True,reviewed=today(),words=len(words))
                db.execute("UPDATE clips SET approved=1,info=? WHERE id=?",(json.dumps(r),key))
        elif op=="train":
            keys={i for i, in db.execute("SELECT id FROM clips WHERE approved=1")}-blocked(db)
            if req.get("confirm") is not True or not save(db,keys,[],"Explicit training"):
                raise ValueError("Approve at least two distinct training clips and confirm training.")
        elif op=="restore":
            if key:clips(db,set(read(db,key)["ids"]))
            select(db,key or "")
        elif op in ("feedback","trial"):
            if not key or key!=version(db):raise ValueError("Model changed. Refresh before submitting.")
            model=read(db,key)
            if op=="feedback":
                if req.get("choice") not in t.FEEDBACK or req.get("scope") not in ("book","role","style"):
                    raise ValueError("Choose a feedback category and scope.")
                target=required(req.get("target"),"feedback scope",120)
                entry=dict(choice=req["choice"],scope=req["scope"],target=target)
                metrics=req.get("metrics")
                if metrics is not None:
                    if not isinstance(metrics,dict) or set(metrics)!={"Timing","Intonation","Dynamics","Texture","Phrasing"} or any(
                            type(value)!=int or not 0<=value<=100 for value in metrics.values()):
                        raise ValueError("Review a measured take before voting.")
                    entry["metrics"]=metrics
                if req["choice"]=="Excellent performance":
                    from natural import checked
                    entry["values"]=checked({"values":req.get("values",{})})["values"]
                save(db,model["ids"],(model["lessons"]+[entry])[-100:],"Listener feedback")
            else:
                if req.get("baseline") not in ("Kokoro","VoxCPM2","v2.3","Human") or req.get("winner") not in ("learned","baseline","tie"):
                    raise ValueError("Invalid comparison.")
                db.execute("INSERT INTO trials VALUES(?,?,?)",(key,req["baseline"],req["winner"]))
        elif op!="list":raise ValueError("Invalid learning operation.")
        return summary(db)

def validate(key):
    with database() as db:
        if not key or version(db)!=key:raise ValueError("Learning permissions or version changed. Refresh the learning studio.")

def direct(spec,acting):
    scene=labels(spec)
    key=spec.get("id")
    with database() as db:
        if not key or version(db)!=key:raise ValueError("No current authorised model. Refresh the learning studio.")
        model=read(db,key)
        sources=clips(db,set(model["ids"]))
    scene["turn"]=spec.get("turn",0)
    if type(scene["turn"])!=int:raise ValueError("Check the current passage.")
    c=dict(zip(t.CONTROLS,t.DEFAULTS))
    c.update(spec.get("controls",{}))
    if set(c)!=set(t.CONTROLS) or any(type(x)!=int or not 0<=x<=100 for x in c.values()):
        raise ValueError("Invalid learning control.")
    target,spread,confidence=t.predict(model["model"],scene,c)
    bias={};rewards={};observations=[]
    if spec.get("preferences") is True:
        for lesson in model["lessons"]:
            if lesson["target"]!=spec.get(lesson["scope"]):continue
            choice=lesson["choice"]
            if lesson.get("metrics") and choice!="Generate another interpretation":
                observations.append((choice=="Excellent performance",lesson["metrics"]))
            effects=[{},{"energy":-10},{"motion":12},{"energy":10},{"energy":-9},{"energy":-4},
                     {"breath":-10},{"timing":8},{"motion":-6},{"motion":5}]
            for k,d in effects[t.FEEDBACK.index(choice)].items():bias[k]=max(-25,min(25,bias.get(k,0)+d))
            if choice=="Excellent performance":
                for k,v in lesson.get("values",{}).items():rewards[k]=.7*rewards.get(k,0)+(v-50)*.25
            if choice=="Character sounds different":c["identity"]=100
    # Sparse, poorly matched examples should exert less influence.
    c["influence"]=round(c["influence"]*(.25+.75*confidence))
    p=t.shape(acting,scene,target,c,bias,rewards)
    return dict(key=key,p=p,target=target,spread=spread,confidence=confidence,observations=observations,
                guards=[r["imprint"] for r in sources if not r["holdout"]])

def guard(plan,path):
    voice=t.sketch(samples(path))
    if any(t.similarity(voice,x)>=.88 for x in plan["guards"]):
        raise ValueError("Take blocked by training-speaker similarity check. Choose a different target voice.")
    validate(plan["key"])

def review(plan,path,req,critic):
    measures=t.evaluate(samples(path),len(WORDS.findall(req["text"])),plan["target"],plan["spread"])
    fit=round(sum(measures.values())/len(measures))
    amount=.22*plan["confidence"]
    # Compare this take with the listener's past judgements in the same scope.
    # Shrink towards no adjustment for sparse votes and unfamiliar performances.
    vote,total=0.,0.
    for preferred,observed in plan["observations"]:
        distance=sum(((observed[k]-value)/18)**2 for k,value in measures.items())/len(measures)
        weight=math.exp(-distance)
        vote+=weight*(1 if preferred else -1)
        total+=weight
    adjustment=round(8*vote/(total+3))
    critic.update(technique=measures,techniqueFit=fit,coverage=round(100*plan["confidence"]),
                  learnedControls=plan["p"]["natural"]["values"],
                  preferenceAdjustment=adjustment,
                  score=max(0,min(100,round((1-amount)*critic["score"]+amount*fit)+adjustment)))
    if plan["confidence"]>.45 and fit<62:
        critic["notes"].append("Review the "+min(measures,key=measures.get).lower()+" against the learned examples.")
        critic["retry"]=True
