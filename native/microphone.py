"""The local user starts and stops capture in a native window, never over the wire."""
import re
import shutil
import subprocess
import time


def inputs(output):
    devices = re.findall(r'"([^"\r\n]+)"\s+\(audio\)', output)
    return [d for d in devices if not re.search(
        r'virtual|loopback|stereo mix|what u hear|wave out|cable|soundboard|voicemeeter|monitor of|remote audio|broadcast|mixage stéréo|:', d, re.I)]


def record(destination, parent=None):
    import tkinter as tk
    from tkinter import ttk
    exe = shutil.which("ffmpeg")
    if not exe:
        raise ValueError("Install FFmpeg with DirectShow support.")
    result = subprocess.run([exe,"-hide_banner","-list_devices","true","-f","dshow","-i","dummy"],
        stdin=subprocess.DEVNULL,capture_output=True,creationflags=subprocess.CREATE_NO_WINDOW,timeout=12)
    choices = inputs(result.stderr.decode("utf8",errors="replace"))
    if not choices:
        raise ValueError("No available microphone. Connect a physical microphone and check Windows privacy settings.")
    window = tk.Toplevel(parent) if parent is not None else tk.Tk()
    if parent is not None:window.grab_set()
    window.title("Story Spindle  ·  Live microphone only")
    window.attributes("-topmost", True)
    window.resizable(False, False)
    panel = ttk.Frame(window, padding=22)
    panel.pack()
    ttk.Label(panel,text="Record a local speaker",font=("Segoe UI",16)).pack(anchor="w")
    ttk.Label(panel,text="Use a physical microphone with the speaker present. No online voices,\n"
              "recorded playback, remote calls, protected material or other speakers.",padding=(0,12)).pack(anchor="w")
    device = ttk.Combobox(panel,values=choices,state="readonly",width=65)
    device.current(0)
    device.pack(fill="x")
    consent = tk.BooleanVar()
    consent_box = ttk.Checkbutton(panel,text="The live speaker has explicitly agreed to recording and cloning.",
                                  variable=consent,command=lambda: start.configure(state="normal" if consent.get() else "disabled"))
    consent_box.pack(anchor="w",pady=12)
    label = ttk.Label(panel,text="Speak for 2–55 seconds. Cancel discards the recording.")
    label.pack(anchor="w",pady=6)
    proc = None
    saved = False

    def finish():
        nonlocal saved
        if proc is not None:
            if proc.poll() is None:
                try:proc.communicate(b"q", timeout=6)
                except (OSError,subprocess.TimeoutExpired):
                    proc.kill()
                    proc.wait()
                    window.destroy()
                    return
            saved = proc.returncode == 0 and destination.is_file()
        window.destroy()

    def tick():
        elapsed = int(time.monotonic()-started)
        label.config(text=f"Recording   •   {elapsed} s / 55 s")
        if proc.poll() is not None or elapsed >= 56:finish()
        else:window.after(250,tick)

    def begin():
        nonlocal proc,started
        if proc is not None or not consent.get() or device.get() not in choices:return
        proc = subprocess.Popen([exe,"-hide_banner","-loglevel","error","-y","-f","dshow",
            "-i","audio="+device.get(),"-t","55","-ac","1","-ar","24000","-map_metadata","-1",
            "-c:a","pcm_s16le",str(destination)],stdin=subprocess.PIPE,stdout=subprocess.DEVNULL,
            stderr=subprocess.DEVNULL,creationflags=subprocess.CREATE_NO_WINDOW)
        device.config(state="disabled")
        consent_box.config(state="disabled")
        start.config(text="Stop and use recording",command=finish)
        started = time.monotonic()
        tick()

    started = 0
    start = ttk.Button(panel,text="Start recording",command=begin,state="disabled")
    start.pack(side="right",pady=8)
    ttk.Button(panel,text="Cancel",command=window.destroy).pack(side="left")
    window.after(120000,window.destroy)
    try:
        if parent is None:window.mainloop()
        else:parent.wait_window(window)
    finally:
        if proc is not None and proc.poll() is None:
            proc.kill()
            proc.wait()
        if not saved:destination.unlink(missing_ok=True)
    if not saved:raise ValueError("Recording cancelled or the microphone was unavailable.")
