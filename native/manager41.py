"""Desktop review only. No browser or RPC entry point for granting rights."""
import datetime as dt
import json
import os
import uuid
import wave

import rights41 as rights
import training41 as studio

SCOPES = ("private","direction","commercial","publication","training")


def audit(key, event, record=None):
    line = {"time":dt.datetime.now(dt.timezone.utc).isoformat(),"voice":key,"event":event}
    if record:
        line.update({k:record[k] for k in ("rights","proofs","assets","expiry","id")})
    with (rights.ROOT/"history.jsonl").open("a",encoding="utf8") as stream:
        stream.write(json.dumps(line)+"\n")


def suspend(key):
    folder = rights.review_dir(key)
    folder.mkdir(parents=True,exist_ok=True)
    (folder/"revoked").touch()
    audit(key,"suspended")


def approve(key, scopes, reference, conditions, credit, expiry, confirmed):
    kind = rights.identity(key)[0]
    scopes = set(scopes)
    if confirmed is not True or not scopes or not scopes.issubset(SCOPES):
        raise ValueError("Complete the review and select the documented permissions.")
    if ("training" in scopes) != (kind=="studio"):
        raise ValueError("Training consent is required exclusively for commissioned voices.")
    if scopes != {"training"} and "private" not in scopes:
        raise ValueError("Playback requires private listening permission.")
    if "publication" in scopes and "commercial" not in scopes:
        raise ValueError("This publication workflow also requires commercial clearance.")
    if not all(isinstance(s,str) and 1<=len(s.strip())<=500 and s.isprintable()
               for s in (reference,conditions,credit,expiry)):
        raise ValueError("Fill in all four public fields using 1–500 printable characters each.")
    if dt.date.fromisoformat(expiry)<dt.datetime.now(dt.timezone.utc).date():
        raise ValueError("The review has expired.")
    folder = rights.review_dir(key)
    record = {"voice":key,"id":uuid.uuid4().hex,"registry":rights.PIN,"rights":sorted(scopes),
              "reference":reference,"conditions":conditions,"credit":credit,"expiry":expiry,
              "proofs":rights.evidence(key),"assets":[]}
    if "private" in scopes:
        if kind=="studio":
            record["dataset"]=studio.verify_dataset(key)["metadata"]
        record["assets"]=rights.asset_hashes(key)
    tmp = folder / (record["id"]+".tmp")
    tmp.write_text(rights.sealed(record),encoding="utf8")
    try:
        audit(key,"review",record)
        os.replace(tmp,folder/"grant.json")
        (folder/"revoked").unlink(missing_ok=True)
    finally:
        tmp.unlink(missing_ok=True)
    return record


def window(root):
    import tkinter as tk
    from tkinter import messagebox, ttk
    root.title("Story Spindle   /   Commercial Rights Manager 4.1")
    panel=ttk.Frame(root,padding=18)
    panel.pack(fill="both",expand=True)
    panel.columnconfigure(0,weight=1)
    keys=list(rights.voices())
    ttk.Label(panel,text="Voice permissions",font=("Segoe UI",17,"bold")).grid(sticky="w")
    picker=ttk.Combobox(panel,state="readonly",width=74,
        values=[rights.identity(k)[2]+"   /   "+k for k in keys])
    picker.grid(sticky="ew",pady=6)
    picker.current(0)
    def key():return keys[picker.current()]
    status=tk.StringVar()
    ttk.Label(panel,textvariable=status,wraplength=570,foreground="#18594d").grid(sticky="w",pady=4)
    tabs=ttk.Notebook(panel)
    tabs.grid(sticky="ew",pady=6)
    review=ttk.Frame(tabs,padding=14)
    recording=ttk.Frame(tabs,padding=14)
    tabs.add(review,text="  Evidence & permissions  ")
    tabs.add(recording,text="  Commissioned recording studio  ")
    review.columnconfigure(0,weight=1)
    def label(box,text):
        ttk.Label(box,text=text,wraplength=530).grid(sticky="w",pady=3)
    def entry(box,text):
        label(box,text)
        field=ttk.Entry(box,width=64)
        field.grid(sticky="ew")
        return field
    def run(action):
        try:action()
        except (ValueError,OSError,KeyError,TypeError,wave.Error,EOFError) as exc:
            messagebox.showerror("Action blocked",str(exc),parent=root)
    def open_dir(path):
        path.mkdir(parents=True,exist_ok=True)
        os.startfile(path)
    label(review,"Review separate redacted files in the voice folder. Use licence.pdf, performer.pdf and sources.pdf. Commissioned voices also require training.pdf.")
    ttk.Button(review,text="Open evidence folder",command=lambda:run(lambda:open_dir(rights.review_dir(key())))).grid(sticky="w",pady=4)
    label(review,"These fields appear in credits or local review screens. Omit personal and confidential information.")
    fields=[entry(review,name) for name in ("Public reference","Conditions, territories and editions","Required attribution","Review through (YYYY-MM-DD, UTC)")]
    choices=ttk.Frame(review)
    choices.grid(sticky="w",pady=9)
    flags={k:tk.BooleanVar() for k in SCOPES}
    for scope,flag in flags.items():
        ttk.Checkbutton(choices,text=scope.title(),variable=flag).pack(side="left",padx=3)
    consent=tk.BooleanVar()
    ttk.Checkbutton(review,text="I am authorised and have verified the terms and performer releases\nfor every selected use and all training sources.",variable=consent).grid(sticky="w")
    buttons=ttk.Frame(review)
    buttons.grid(sticky="ew",pady=10)
    def refresh(*_):
        for field in fields:field.delete(0,"end")
        for flag in flags.values():flag.set(False)
        consent.set(False)
        line.delete(0,"end")
        live.set(False)
        commissioned=key().startswith("studio-")
        if not commissioned:tabs.select(review)
        tabs.tab(recording,state="normal" if commissioned else "disabled")
        row=rights.policy(key())
        status.set(row["status"]+"   /   "+(", ".join(row["rights"]) or "All uses locked")
                   +("   /   through "+row["expires"] if row.get("expires") else ""))
    def save():
        scopes=[k for k,v in flags.items() if v.get()]
        if not consent.get():raise ValueError("Confirm your evidence review.")
        if not messagebox.askyesno("Replace review and lift any suspension?",
                key()+"  /  "+", ".join(scopes)+"\nFile checks cannot verify legal permission. Save this review?",parent=root):return
        approve(key(),scopes,*(f.get().strip() for f in fields),True)
        refresh()
    def revoke():
        if messagebox.askyesno("Suspend all uses?",key()+" will remain locked until a new review.",parent=root):
            suspend(key())
            refresh()
    ttk.Button(buttons,text="Save reviewed permissions",command=lambda:run(save)).pack(side="left")
    ttk.Button(buttons,text="Suspend all uses",command=lambda:run(revoke)).pack(side="right")
    label(recording,"First document Training alone. Use one local, physically present performer per project. No uploads, playback, online voices, protected scripts or third-party checkpoints.")
    line=entry(recording,"Original line to record verbatim")
    live=tk.BooleanVar()
    ttk.Checkbutton(recording,text="The commissioned speaker consents to this live take and local training.\nI have verified this original script and physical microphone.",variable=live).grid(sticky="w",pady=10)
    def take():
        accepted=live.get()
        live.set(False)
        duration=studio.capture(key(),line.get(),accepted,root)
        line.delete(0,"end")
        status.set(f"Saved {duration:.1f} seconds of commissioned speech locally.")
    def prep():
        count=studio.prepare(key())
        status.set(f"{count} takes prepared. Review the dataset before separate offline training.")
    def folder():
        rights.permission(key(),"training")
        open_dir(studio.project(key()))
    for title,action in [("Record live take",take),("Prepare Piper dataset",prep),("Open project folder",folder)]:
        ttk.Button(recording,text=title,command=lambda fn=action:run(fn)).grid(sticky="w",pady=6)
    label(recording,"Preparation checks capture quality, checksums and permissions. Training runs separately. Review the resulting model and permissions before enabling playback.")
    picker.bind("<<ComboboxSelected>>",refresh)
    refresh()


if __name__=="__main__":
    import tkinter as tk
    root=tk.Tk()
    window(root)
    root.mainloop()
