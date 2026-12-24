"""Scene direction and the local Studio transport. Never accept model-written lines."""
import director,performance


def short(value,limit=120):
    return " ".join(value.split())[:limit] if isinstance(value,str) else ""


def outward(surface,text,fallback):
    # Some model responses repeat the line instead of describing its delivery.
    def words(s):
        return "".join(c for c in s.casefold() if c.isalnum())
    return fallback if not surface or words(surface)==words(text[:80]) else surface


def direct(prod,req):
    rows=req.get("rows")
    if not isinstance(rows,list) or not 1<=len(rows)<=12:raise ValueError("Use 1–12 passages per scene.")
    for i,row in enumerate(rows):
        if (not isinstance(row,list) or len(row)!=5 or type(row[0])!=int or row[0]!=i or
            row[1] not in ("D","N") or any(not isinstance(x,str) or len(x)>320 for x in row[2:]) or not row[2].strip()):
            raise ValueError("Invalid scene passage.")
    known=req.get("known",[])
    previous=req.get("previous",[])
    following=req.get("following",[])
    if any(not isinstance(items,list) or len(items)>limit for items,limit in ((known,50),(previous,6),(following,2))):
        raise ValueError("Invalid scene context.")
    result={}
    reason=""
    if req.get("ai") is True:
        prod.reserve()
        try:
            prod.stop_voice()
            prod.analysing=True
            result=director.direct(rows,known,previous,True,following=following)
            # Repair isolated omissions once. Keep the surrounding context and
            # never move a returned direction to a different line by position.
            seen=set()
            for c in result.get("cues",[]):
                if isinstance(c,dict) and type(c.get("index"))==int:seen.add(c["index"])
            missing=[i for i in range(len(rows)) if i not in seen]
            if 0<len(missing)<=2:
                for idx in missing:
                    context=previous+[[r[3] or ("Narrator" if r[1]=="N" else "Unknown"),r[2],r[4]] for r in rows[:idx]]
                    ahead=[r[2] for r in rows[idx+1:]]+following
                    try:
                        retry=director.direct([[0,*rows[idx][1:]]],known,context[-6:],True,following=ahead[:2])
                        repaired=next((c for c in retry.get("cues",[]) if isinstance(c,dict) and c.get("index")==0),None)
                        if repaired:result["cues"].append(dict(repaired,index=idx))
                    except (ValueError,KeyError,TypeError,OSError):
                        break
        except (ValueError,KeyError,TypeError,OSError):
            reason="Gemma unavailable or incomplete. Used local cues."
        finally:
            # Chrome owns one host for all batches and releases it at the
            # end of the scene run. Studio processes one HTTP request at a time.
            if prod.standard is None or not result:
                try:prod.release()
                except (ValueError,OSError):prod.analysing=False
                prod.unlock()
    cast=[]
    for raw in result.get("cast",[])[:40]:
        if not isinstance(raw,dict) or not short(raw.get("name")):continue
        aliases=raw.get("aliases")
        cast.append(dict(name=short(raw["name"],70),profile=short(raw.get("profile"),300),
                         aliases=[short(x,60) for x in aliases[:6] if short(x)] if isinstance(aliases,list) else []))
    byIndex={}
    for cue in result.get("cues",[]):
        if isinstance(cue,dict) and type(cue.get("index"))==int and 0<=cue["index"]<len(rows):
            byIndex[cue["index"]]=cue
    if result and len(byIndex)!=len(rows):reason="Some model cues were missing. Local cues filled the gaps."
    cues=[]
    for i,kind,text,fixed,tag in rows:
        raw=byIndex.get(i,{})
        dialogue=kind=="D"
        speaker=(fixed or short(raw.get("speaker"),70) or "Unknown") if dialogue else "Narrator"
        if dialogue and not fixed and speaker.lower()=="narrator":speaker="Unknown"
        listener=short(raw.get("listener"),70) if dialogue else ""
        before=rows[i-1][2] if dialogue and i and rows[i-1][1]=="N" else ""
        if i>1 and rows[i-2][1]=="D" and not before.endswith((",",":")):before=""
        after=rows[i+1][2] if dialogue and i+1<len(rows) and rows[i+1][1]=="N" else ""
        note=short(raw.get("direction"))
        if not dialogue and not raw:
            p=performance.checked({})
        else:
            p=performance.interpret(text,dict(raw,direction=short(tag or note)),before[-120:],after[:120])
        if tag:
            for effect,value in performance.suggest("",tag)["mix"].items():
                p["mix"][effect]=max(p["mix"].get(effect,0),value)
        if not dialogue:
            for effect in performance.CUES:p["mix"].pop(effect,None)
        main=max(p["mix"],key=p["mix"].get,default="")
        if not note:
            note=("Restrained narration" if not dialogue else "Quietly, close to the listener" if main=="whisper"
                  else "Firm and projected" if main=="shout" else "Gently rising question" if text.endswith("?")
                  else "With "+main if main else "Conversational")
        intent=short(raw.get("intent"),90) if dialogue else ""
        if not intent and dialogue:
            if text.endswith("?"):intent="Seek an answer"
            elif text.endswith("!"):intent="Press the point"
            elif main=="whisper":intent="Keep it private"
        beat=raw.get("beat")
        if type(beat)!=int or not 50<=beat<=3000:
            beat=80 if text.endswith((",","—")) else 440 if text.endswith(("…","...")) else 260 if text.endswith("?") else 150 if dialogue else 240
        mind={k:short(raw.get(k),80) for k in ("surface","underlying","subtext","transition","atmosphere")}
        mind["surface"]=outward(mind["surface"],text,note or main or ("Conversational" if dialogue else "Narration"))
        hold=raw.get("restraint")
        mind["restraint"]=hold if type(hold)==int and 0<=hold<=100 else 50
        mind["delivery"]=note
        cues.append(dict(index=i,speaker=speaker,listener=listener,intent=intent,direction=note,mind=mind,
                         beat=beat,review=dialogue and not fixed and (speaker=="Unknown" or raw.get("review") is not False),performance=p))
    return dict(cast=cast,cues=cues,method="Gemma" if byIndex else "Local cues",notice=reason)


def stage(prod,req):
    """Single request operations for the loopback Studio editor, with no path or write commands."""
    op=req.get("operation")
    if op not in ("voices","render","monitor"):raise ValueError("Unsupported voice actor operation.")
    if op!="voices":
        if not isinstance(req.get("text"),str) or not isinstance(req.get("voice"),str):raise ValueError("Choose a line and voice.")
        import regional,reader
        prod.standard=lambda text,voice,speed:reader.render(regional.synth(),text,voice,speed)
    return prod.handle(dict(req,op=op))
