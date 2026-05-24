"""
RADA AI — Multi-Camera Edge Platform v5.1 (Optimized)
- Up to 4 simultaneous streams (webcam, video, RTSP, YouTube)
- Shared YOLOv8n model @ 320px inference, skip=4 for CPU efficiency
- In-GUI thumbnails (no external OpenCV windows)
- Incident logging and reporting (placeholder)
"""

import tkinter as tk
from tkinter import ttk, filedialog, messagebox
import threading
import queue
import time
import json
from pathlib import Path
import cv2
import numpy as np
import torch
from ultralytics import YOLO
import psutil
from PIL import Image, ImageTk  # For thumbnail display

# ----------------------------------------------------------------------
#  Global queues
# ----------------------------------------------------------------------
CMD_Q    = queue.Queue()   # commands to inference threads
LOG_Q    = queue.Queue()   # log messages
STAT_Q   = queue.Queue()   # statistics (FPS, detections, etc.)
INC_Q    = queue.Queue(maxsize=200)  # incidents
THUMB_Q  = queue.Queue(maxsize=10)   # thumbnail images for GUI

# ----------------------------------------------------------------------
#  UI Colors & Fonts
# ----------------------------------------------------------------------
BG      = "#0d0f14"
BG2     = "#161921"
BG3     = "#1e2230"
BORDER  = "#2a2f42"
ACC     = "#00e5ff"
ACC2    = "#7c5cfc"
WARN    = "#ffb300"
DANGER  = "#ff3d57"
SUCCESS = "#00e676"
FG      = "#e8eaf0"
FG2     = "#8b90a8"
FG3     = "#4a5068"
MONO    = "Consolas"
SANS    = "Segoe UI"

# ----------------------------------------------------------------------
#  Preset prompts
# ----------------------------------------------------------------------
PRESETS = {
    "Generic surveillance": 'You are a safety AI.\nDetected: {class_name} ({confidence:.0%})\nReply ONLY JSON: {"genuine":true,"severity":"critical|warning|info","action":"one sentence","confidence":0.0}',
    "School entrance":      'You monitor a school entrance (07:30-18:00). Adults need ID badges.\nDetected: {class_name} ({confidence:.0%})\nReply ONLY JSON: {"genuine":true,"severity":"critical|warning|info","action":"one sentence","confidence":0.0}\nRules: violence/fire=critical. Unknown adult=warning. Student alone after hours=critical.',
    "Factory floor (PPE)":  'You monitor a factory. Workers must wear hard hat + hi-vis vest.\nDetected: {class_name} ({confidence:.0%})\nReply ONLY JSON: {"genuine":true,"severity":"critical|warning|info","action":"one sentence","confidence":0.0}\nRules: missing PPE=warning. Zone A intrusion=critical. Fire=critical.',
    "Parking / perimeter":  'You monitor a parking lot (06:00-22:00). After hours = security only.\nDetected: {class_name} ({confidence:.0%})\nReply ONLY JSON: {"genuine":true,"severity":"critical|warning|info","action":"one sentence","confidence":0.0}',
    "Retail / anti-theft":  'You monitor a retail store. Watch for shoplifting and aggression.\nDetected: {class_name} ({confidence:.0%})\nReply ONLY JSON: {"genuine":true,"severity":"critical|warning|info","action":"one sentence","confidence":0.0}',
    "Custom (edit below)":  'You are a surveillance AI.\nDetected: {class_name} ({confidence:.0%})\nReply ONLY JSON: {"genuine":true,"severity":"critical|warning|info","action":"one sentence","confidence":0.0}',
}

YOLO_MODELS = ["yolov8n.pt","yolov8s.pt","yolov8m.pt","yolov8l.pt","yolov8x.pt"]
VLM_MODELS  = ["google/paligemma2-3b-pt-224","Qwen/Qwen2-VL-2B-Instruct",
               "microsoft/Florence-2-base","disabled"]

# ----------------------------------------------------------------------
#  Source configuration class
# ----------------------------------------------------------------------
class SourceConfig:
    def __init__(self, cam_id, enabled=False, src_type="webcam", path=""):
        self.cam_id = cam_id
        self.enabled = enabled
        self.src_type = src_type  # 'webcam', 'video', 'rtsp', 'youtube'
        self.path = path

# ----------------------------------------------------------------------
#  Sources configuration dialog
# ----------------------------------------------------------------------
class SourcesDialog(tk.Toplevel):
    def __init__(self, parent, sources_dict):
        super().__init__(parent)
        self.title("Configure Stream Sources")
        self.geometry("700x450")
        self.configure(bg=BG2)
        self.sources = sources_dict
        self.result = None
        self._build_ui()

    def _build_ui(self):
        nb = ttk.Notebook(self)
        nb.pack(fill="both", expand=True, padx=10, pady=10)

        self.tabs = {}
        self.vars = {}
        for cam_id in range(4):
            tab = tk.Frame(nb, bg=BG2)
            nb.add(tab, text=f"Camera {cam_id+1}")
            self.tabs[cam_id] = tab
            self._build_camera_tab(tab, cam_id)

        btn_frame = tk.Frame(self, bg=BG2)
        btn_frame.pack(fill="x", padx=10, pady=(0,10))
        tk.Button(btn_frame, text="Save & Close", bg=ACC, fg=BG, command=self._save).pack(side="right", padx=5)
        tk.Button(btn_frame, text="Cancel", bg=BG3, fg=FG2, command=self.destroy).pack(side="right")

    def _build_camera_tab(self, parent, cam_id):
        cfg = self.sources.get(cam_id, SourceConfig(cam_id))

        enabled_var = tk.BooleanVar(value=cfg.enabled)
        type_var = tk.StringVar(value=cfg.src_type)
        path_var = tk.StringVar(value=cfg.path)

        self.vars[cam_id] = {
            'enabled': enabled_var,
            'type': type_var,
            'path': path_var
        }

        tk.Checkbutton(parent, text="Enable this camera", variable=enabled_var,
                       bg=BG2, fg=FG, selectcolor=BG3, activebackground=BG2,
                       font=(SANS,10)).grid(row=0, column=0, columnspan=3, sticky="w", pady=10, padx=10)

        tk.Label(parent, text="Source Type:", bg=BG2, fg=FG2, font=(SANS,9)).grid(row=1, column=0, sticky="w", padx=10, pady=5)
        types = ["webcam", "video", "rtsp", "youtube"]
        cb = ttk.Combobox(parent, textvariable=type_var, values=types, state="readonly", width=15)
        cb.grid(row=1, column=1, sticky="w", padx=10, pady=5)
        cb.bind("<<ComboboxSelected>>", lambda e, cid=cam_id: self._update_hint(cid))

        tk.Label(parent, text="Path/URL/Index:", bg=BG2, fg=FG2, font=(SANS,9)).grid(row=2, column=0, sticky="w", padx=10, pady=5)
        entry = tk.Entry(parent, textvariable=path_var, bg=BG3, fg=FG, width=40)
        entry.grid(row=2, column=1, sticky="ew", padx=10, pady=5)

        hint_label = tk.Label(parent, text="", bg=BG2, fg=FG3, font=(SANS,8))
        hint_label.grid(row=3, column=0, columnspan=2, sticky="w", padx=20, pady=(0,10))
        self.vars[cam_id]['hint'] = hint_label

        browse_btn = tk.Button(parent, text="Browse...", command=lambda cid=cam_id: self._browse_file(cid))
        browse_btn.grid(row=2, column=2, padx=5)
        self.vars[cam_id]['browse_btn'] = browse_btn

        self._update_hint(cam_id)
        type_var.trace_add("write", lambda *_, cid=cam_id: self._toggle_browse(cid))
        parent.columnconfigure(1, weight=1)

    def _update_hint(self, cam_id):
        t = self.vars[cam_id]['type'].get()
        hints = {
            "webcam": "Enter camera index (0, 1, ...) or device path",
            "video": "Path to local video file (mp4, avi, etc.)",
            "rtsp": "rtsp://username:password@ip:port/stream",
            "youtube": "YouTube video URL or live stream URL"
        }
        self.vars[cam_id]['hint'].config(text=hints.get(t, ""))
        if t == "webcam" and not self.vars[cam_id]['path'].get():
            self.vars[cam_id]['path'].set("0")
        elif t == "rtsp" and not self.vars[cam_id]['path'].get():
            self.vars[cam_id]['path'].set("rtsp://admin:password@192.168.1.100:554/stream")
        elif t == "youtube" and not self.vars[cam_id]['path'].get():
            self.vars[cam_id]['path'].set("https://www.youtube.com/watch?v=...")

    def _toggle_browse(self, cam_id):
        if self.vars[cam_id]['type'].get() == "video":
            self.vars[cam_id]['browse_btn'].config(state="normal")
        else:
            self.vars[cam_id]['browse_btn'].config(state="disabled")

    def _browse_file(self, cam_id):
        p = filedialog.askopenfilename(filetypes=[("Video files", "*.mp4 *.avi *.mkv *.mov"), ("All files", "*.*")])
        if p:
            self.vars[cam_id]['path'].set(p)

    def _save(self):
        for cam_id in range(4):
            vars = self.vars[cam_id]
            self.sources[cam_id] = SourceConfig(
                cam_id=cam_id,
                enabled=vars['enabled'].get(),
                src_type=vars['type'].get(),
                path=vars['path'].get()
            )
        self.result = self.sources
        self.destroy()

# ----------------------------------------------------------------------
#  Main GUI Application
# ----------------------------------------------------------------------
class RadaGUI(tk.Tk):
    def __init__(self):
        super().__init__()
        self.title("RADA AI — Multi-Camera Edge Platform v5.1")
        self.configure(bg=BG)
        self.resizable(True, True)
        self.minsize(1280, 800)
        self._running = False
        self._manager = None
        self._stats = {}
        self._current_prompt = PRESETS["Generic surveillance"]

        # Source configurations (up to 4 cameras)
        self.sources = {
            0: SourceConfig(0, enabled=True, src_type="webcam", path="0"),
            1: SourceConfig(1, enabled=False),
            2: SourceConfig(2, enabled=False),
            3: SourceConfig(3, enabled=False)
        }

        # Thumbnail display labels
        self.thumb_labels = [None] * 4
        self.thumb_placeholders = [None] * 4

        self._build_ui()
        self._poll_queues()
        self.protocol("WM_DELETE_WINDOW", self._on_close)

    # ------------------------------------------------------------------
    #  UI Construction
    # ------------------------------------------------------------------
    def _build_ui(self):
        self.columnconfigure(0, weight=1)
        self.rowconfigure(1, weight=1)
        self._build_header()
        self._build_dashboard()
        self._build_footer()

    def _build_header(self):
        h = tk.Frame(self, bg=BG)
        h.grid(row=0, column=0, sticky="ew")
        h.columnconfigure(1, weight=1)
        tk.Frame(h, bg=ACC, width=4).grid(row=0, column=0, rowspan=2, sticky="ns", padx=(0,14))
        tk.Label(h, text="RADA AI", font=(SANS,20,"bold"), bg=BG, fg=ACC).grid(row=0,column=1,sticky="w",pady=(12,0))
        tk.Label(h, text="Multi-Camera Edge Surveillance — v5.1 (Optimized)", font=(SANS,9), bg=BG, fg=FG2).grid(row=1,column=1,sticky="w",pady=(0,10))
        self._sv = tk.StringVar(value="  IDLE  ")
        self._sl = tk.Label(h, textvariable=self._sv, font=(MONO,9,"bold"), bg=BG3, fg=FG2, padx=10, pady=4)
        self._sl.grid(row=0, column=2, rowspan=2, padx=14)
        tk.Frame(self, bg=BORDER, height=1).grid(row=0, column=0, sticky="ews")

    def _build_dashboard(self):
        body = tk.Frame(self, bg=BG)
        body.grid(row=1, column=0, sticky="nsew")
        body.columnconfigure(0, weight=0, minsize=260)   # left
        body.columnconfigure(1, weight=1)                # center
        body.columnconfigure(2, weight=0, minsize=300)   # right
        body.rowconfigure(0, weight=1)

        left = tk.Frame(body, bg=BG2)
        left.grid(row=0, column=0, sticky="nsew")
        self._build_left_sidebar(left)

        center = tk.Frame(body, bg=BG)
        center.grid(row=0, column=1, sticky="nsew", padx=8, pady=8)
        self._build_center_panel(center)

        right = tk.Frame(body, bg=BG2)
        right.grid(row=0, column=2, sticky="nsew")
        self._build_right_sidebar(right)

    def _build_left_sidebar(self, parent):
        title = tk.Frame(parent, bg=BG2)
        title.pack(fill="x", pady=(12,6))
        tk.Label(title, text="SIGNAL", font=(SANS,9,"bold"), bg=BG2, fg=ACC).pack(side="left", padx=14)
        tk.Button(title, text="⚙", font=(SANS,9), bg=BG3, fg=FG, relief="flat",
                  command=self._open_sources_dialog, cursor="hand2").pack(side="right", padx=14)

        cam_frame = tk.Frame(parent, bg=BG2)
        cam_frame.pack(fill="x", padx=14, pady=(0,12))
        self._cam_status_labels = []
        for i in range(4):
            f = tk.Frame(cam_frame, bg=BG2)
            f.pack(fill="x", pady=1)
            lbl = tk.Label(f, text=f"Camera {i+1}:", bg=BG2, fg=FG2, font=(SANS,9), width=9, anchor="w")
            lbl.pack(side="left")
            stat = tk.Label(f, text="Disabled", bg=BG2, fg=FG3, font=(MONO,8))
            stat.pack(side="left", padx=(4,0))
            self._cam_status_labels.append(stat)

        tk.Label(parent, text="SYSTEM METRICS", font=(SANS,9,"bold"), bg=BG2, fg=ACC).pack(anchor="w", padx=14, pady=(8,0))
        self._cpu_bar = self._create_progress(parent, "CPU")
        self._gpu_bar = self._create_progress(parent, "GPU")
        self._disk_bar = self._create_progress(parent, "Disk")

        tk.Label(parent, text="DETECTION", font=(SANS,9,"bold"), bg=BG2, fg=ACC).pack(anchor="w", padx=14, pady=(16,4))
        cfg = tk.Frame(parent, bg=BG2)
        cfg.pack(fill="x", padx=14, pady=(0,10))
        cfg.columnconfigure(1, weight=1)

        tk.Label(cfg, text="YOLO:", bg=BG2, fg=FG2, font=(SANS,8)).grid(row=0, column=0, sticky="w", pady=2)
        self._yolo = tk.StringVar(value="yolov8n.pt")  # smallest model
        cb = ttk.Combobox(cfg, textvariable=self._yolo, values=YOLO_MODELS, state="readonly", width=16)
        cb.grid(row=0, column=1, sticky="ew", pady=2)
        self._cbstyle(cb)

        tk.Label(cfg, text="VLM:", bg=BG2, fg=FG2, font=(SANS,8)).grid(row=1, column=0, sticky="w", pady=2)
        self._vlmm = tk.StringVar(value="disabled")  # disabled by default
        vlmcb = ttk.Combobox(cfg, textvariable=self._vlmm, values=VLM_MODELS, state="readonly", width=16)
        vlmcb.grid(row=1, column=1, sticky="ew", pady=2)
        self._cbstyle(vlmcb)

        tk.Label(cfg, text="Conf:", bg=BG2, fg=FG2, font=(SANS,8)).grid(row=2, column=0, sticky="w", pady=2)
        self._conf = tk.DoubleVar(value=0.40)
        sc = tk.Scale(cfg, variable=self._conf, from_=0.1, to=0.95, resolution=0.05,
                      orient="horizontal", bg=BG2, fg=FG, troughcolor=BG3, highlightthickness=0,
                      sliderrelief="flat")
        sc.grid(row=2, column=1, sticky="ew", pady=2)

        self._runbtn = tk.Button(parent, text="▶  START PIPELINE", font=(SANS,11,"bold"),
                                 bg=ACC, fg=BG, relief="flat", padx=18, pady=7, cursor="hand2",
                                 activebackground="#00bcd4", command=self._toggle)
        self._runbtn.pack(pady=(16,10), padx=14, fill="x")

    def _create_progress(self, parent, label):
        f = tk.Frame(parent, bg=BG2)
        f.pack(fill="x", padx=14, pady=2)
        tk.Label(f, text=label, bg=BG2, fg=FG2, font=(SANS,8), width=4, anchor="w").pack(side="left")
        bar = ttk.Progressbar(f, length=120, mode="determinate", style="Accent.Horizontal.TProgressbar")
        bar.pack(side="left", padx=(6,0), fill="x", expand=True)
        val = tk.Label(f, text="0%", bg=BG2, fg=ACC, font=(MONO,8), width=5, anchor="e")
        val.pack(side="right")
        return (bar, val)

    def _build_center_panel(self, parent):
        # 2x2 grid for video thumbnails
        grid = tk.Frame(parent, bg=BG)
        grid.pack(fill="both", expand=True)
        for i in range(2):
            grid.rowconfigure(i, weight=1, uniform="cam")
            for j in range(2):
                grid.columnconfigure(j, weight=1, uniform="cam")
                cam_idx = i*2 + j
                f = tk.Frame(grid, bg=BG3, bd=1, relief="solid", highlightbackground=BORDER)
                f.grid(row=i, column=j, sticky="nsew", padx=4, pady=4)

                # Placeholder label for thumbnail
                lbl = tk.Label(f, text=f"Camera {cam_idx+1}\nFeed will appear here",
                               font=(SANS,10), bg=BG3, fg=FG2, justify="center")
                lbl.place(relx=0.5, rely=0.5, anchor="center")
                self.thumb_labels[cam_idx] = lbl
                self.thumb_placeholders[cam_idx] = f

        ctrl = tk.Frame(parent, bg=BG)
        ctrl.pack(fill="x", pady=(8,0))
        tk.Button(ctrl, text="📷 SNAPSHOT ALL", font=(SANS,9), bg=BG3, fg=FG, relief="flat",
                  padx=12, pady=6, cursor="hand2", activebackground=BG2,
                  command=lambda: CMD_Q.put({"cmd":"snapshot_all"})).pack(side="left", padx=4)
        tk.Button(ctrl, text="⚙ EDIT PROMPT", font=(SANS,9), bg=BG3, fg=FG, relief="flat",
                  padx=12, pady=6, cursor="hand2", activebackground=BG2,
                  command=self._open_prompt_editor).pack(side="left", padx=4)
        tk.Button(ctrl, text="📊 GENERATE REPORT", font=(SANS,9), bg=BG3, fg=FG, relief="flat",
                  padx=12, pady=6, cursor="hand2", activebackground=BG2,
                  command=lambda: CMD_Q.put({"cmd":"gen_report"})).pack(side="left", padx=4)

        stats_frame = tk.Frame(parent, bg=BG)
        stats_frame.pack(fill="x", pady=(8,0))
        self._total_fps = tk.Label(stats_frame, text="Total FPS: —", bg=BG, fg=SUCCESS, font=(MONO,9,"bold"))
        self._total_fps.pack(side="left", padx=6)
        self._total_det = tk.Label(stats_frame, text="Detections: —", bg=BG, fg=ACC, font=(MONO,9))
        self._total_det.pack(side="left", padx=6)
        self._vlm_calls = tk.Label(stats_frame, text="VLM calls: —", bg=BG, fg=ACC2, font=(MONO,9))
        self._vlm_calls.pack(side="left", padx=6)

    def _build_right_sidebar(self, parent):
        tk.Label(parent, text="BEHAVIOR WARNING", font=(SANS,9,"bold"), bg=BG2, fg=ACC).pack(anchor="w", padx=14, pady=(12,4))
        warn_frame = tk.Frame(parent, bg=BG3, bd=1, relief="solid", highlightbackground=BORDER)
        warn_frame.pack(fill="both", expand=True, padx=14, pady=(0,8))
        self._warning_list = tk.Text(warn_frame, bg=BG3, fg=FG, font=(MONO,8), wrap="word",
                                     state="disabled", height=12, relief="flat", padx=6, pady=6)
        self._warning_list.pack(fill="both", expand=True)
        for tag, col in [("critical", DANGER), ("warning", WARN), ("info", SUCCESS)]:
            self._warning_list.tag_config(tag, foreground=col)

        tk.Label(parent, text="SNAPSHOT", font=(SANS,9,"bold"), bg=BG2, fg=ACC).pack(anchor="w", padx=14, pady=(4,4))
        snap_frame = tk.Frame(parent, bg=BG2)
        snap_frame.pack(fill="x", padx=14, pady=(0,12))
        self._snap_list = tk.Listbox(snap_frame, bg=BG3, fg=FG, selectbackground=ACC2,
                                     relief="flat", height=5, font=(SANS,8))
        self._snap_list.pack(fill="x")
        self._snap_list.insert("end", "No screenshots yet")

        tk.Label(parent, text="VEHICLE CAPTURE", font=(SANS,9,"bold"), bg=BG2, fg=ACC).pack(anchor="w", padx=14, pady=(4,4))
        veh = tk.Frame(parent, bg=BG3, bd=1, relief="solid", highlightbackground=BORDER)
        veh.pack(fill="x", padx=14, pady=(0,12))
        tk.Label(veh, text="More >", font=(SANS,9), bg=BG3, fg=ACC, cursor="hand2").pack(pady=10)

    def _build_footer(self):
        tk.Frame(self, bg=BORDER, height=1).grid(row=2, column=0, sticky="ew")
        foot = tk.Frame(self, bg=BG, pady=8)
        foot.grid(row=3, column=0, sticky="ew", padx=18)
        foot.columnconfigure(0, weight=1)

        self._log_frame = tk.Frame(foot, bg=BG2)
        self._log_frame.grid(row=0, column=0, sticky="ew")
        self._log_frame.columnconfigure(0, weight=1)

        log_header = tk.Frame(self._log_frame, bg=BG2)
        log_header.grid(row=0, column=0, sticky="ew")
        tk.Label(log_header, text="SYSTEM LOG", font=(SANS,8,"bold"), bg=BG2, fg=FG3).pack(side="left", padx=6, pady=2)
        self._log = tk.Text(self._log_frame, bg=BG2, fg=FG2, font=(MONO,8), state="disabled",
                            height=4, relief="flat", padx=6, pady=4, wrap="word")
        self._log.grid(row=1, column=0, sticky="ew")
        for tag, col in [("critical", DANGER), ("warning", WARN), ("info", SUCCESS), ("system", FG3), ("fp", FG3), ("vlm", ACC2)]:
            self._log.tag_config(tag, foreground=col)

        btn_frame = tk.Frame(foot, bg=BG)
        btn_frame.grid(row=0, column=1, sticky="e")
        self._smlbtn(btn_frame, "Clear Log", self._clear_log).pack(side="left", padx=4)
        self._smlbtn(btn_frame, "Export JSON", lambda: CMD_Q.put({"cmd":"export_json"})).pack(side="left", padx=4)

    def _smlbtn(self, parent, text, cmd):
        return tk.Button(parent, text=text, command=cmd, bg=BG3, fg=FG2, relief="flat",
                         font=(SANS,8), padx=8, pady=3, cursor="hand2",
                         activebackground=BORDER, activeforeground=FG)

    def _cbstyle(self, cb):
        s = ttk.Style()
        s.configure("TCombobox", fieldbackground=BG3, background=BG3, foreground=FG, arrowcolor=FG2)
        s.map("TCombobox", fieldbackground=[("readonly", BG3)], foreground=[("readonly", FG)])
        s.configure("Accent.Horizontal.TProgressbar", background=ACC, troughcolor=BG3, borderwidth=0)

    # ------------------------------------------------------------------
    #  Dialogs
    # ------------------------------------------------------------------
    def _open_sources_dialog(self):
        dlg = SourcesDialog(self, self.sources)
        self.wait_window(dlg)
        if dlg.result:
            self.sources = dlg.result
            self._update_camera_status_display()
            self._logln("Source configuration updated.", "system")

    def _update_camera_status_display(self):
        for i, lbl in enumerate(self._cam_status_labels):
            src = self.sources.get(i)
            if src and src.enabled:
                lbl.config(text=f"{src.src_type}: {src.path[:20]}", fg=SUCCESS)
            else:
                lbl.config(text="Disabled", fg=FG3)

    def _open_prompt_editor(self):
        win = tk.Toplevel(self)
        win.title("Edit VLM Prompt")
        win.configure(bg=BG2)
        win.geometry("700x500")
        win.transient(self)

        tk.Label(win, text="USE-CASE PROMPT", font=(SANS,9,"bold"), bg=BG2, fg=ACC).pack(anchor="w", padx=14, pady=(14,4))
        preset_var = tk.StringVar(value="Generic surveillance")
        pcb = ttk.Combobox(win, textvariable=preset_var, values=list(PRESETS.keys()), state="readonly", width=24)
        pcb.pack(anchor="w", padx=14, pady=(0,6))
        self._cbstyle(pcb)

        txt_frame = tk.Frame(win, bg=BORDER, padx=1, pady=1)
        txt_frame.pack(fill="both", expand=True, padx=14, pady=(0,10))
        txt = tk.Text(txt_frame, bg=BG3, fg=FG, insertbackground=ACC, relief="flat",
                      font=(MONO,9), wrap="word", padx=10, pady=8)
        txt.pack(fill="both", expand=True)
        txt.insert("1.0", self._current_prompt)

        def load_preset(e=None):
            k = preset_var.get()
            txt.delete("1.0", "end")
            txt.insert("1.0", PRESETS.get(k, ""))
        pcb.bind("<<ComboboxSelected>>", load_preset)

        btn_frame = tk.Frame(win, bg=BG2)
        btn_frame.pack(fill="x", padx=14, pady=(0,14))
        tk.Button(btn_frame, text="Apply & Close", bg=ACC, fg=BG, font=(SANS,9,"bold"),
                  command=lambda: self._apply_prompt(txt.get("1.0", "end-1c"), win)).pack(side="right", padx=4)
        tk.Button(btn_frame, text="Cancel", bg=BG3, fg=FG2, command=win.destroy).pack(side="right", padx=4)

    def _apply_prompt(self, prompt_text, win):
        self._current_prompt = prompt_text
        self._logln("Prompt updated", "system")
        win.destroy()

    # ------------------------------------------------------------------
    #  Pipeline control
    # ------------------------------------------------------------------
    def _toggle(self):
        if self._running:
            self._stop()
        else:
            self._start()

    def _start(self):
        enabled_sources = {cid: cfg for cid, cfg in self.sources.items() if cfg.enabled}
        if not enabled_sources:
            messagebox.showwarning("No cameras", "Please enable at least one camera source.")
            return

        config = {
            "yolo_model": self._yolo.get(),
            "vlm_model": self._vlmm.get(),
            "conf": self._conf.get(),
            "infer_size": 320,          # reduced for CPU efficiency
            "skip_n": 4,                # process every 4th frame
            "vlm_interval": 5.0,        # seconds between VLM calls
            "show_fps": True,
            "show_boxes": True,
            "show_vlm": True,
            "record": False,
            "prompt": self._current_prompt,
            "notif": self._notif_cfg()
        }

        self._running = True
        self._runbtn.config(text="■  STOP", bg=DANGER, activebackground="#cc2233")
        self._setstatus("RUNNING", ACC)

        self._manager = MultiCameraManager(
            sources=enabled_sources,
            config=config,
            cmd_q=CMD_Q,
            log_q=LOG_Q,
            stat_q=STAT_Q,
            inc_q=INC_Q,
            thumb_q=THUMB_Q
        )
        self._manager.start()

    def _stop(self):
        CMD_Q.put({"cmd": "stop"})
        self._running = False
        self._runbtn.config(text="▶  START PIPELINE", bg=ACC, activebackground="#00bcd4")
        self._setstatus("STOPPING…", WARN)

    def _setstatus(self, t, c=FG2):
        self._sv.set(f"  {t}  ")
        self._sl.config(fg=c)

    def _logln(self, text, tag=""):
        ts = time.strftime("%H:%M:%S")
        self._log.config(state="normal")
        self._log.insert("end", f"[{ts}] {text}\n", tag)
        self._log.see("end")
        self._log.config(state="disabled")

    def _clear_log(self):
        self._log.config(state="normal")
        self._log.delete("1.0", "end")
        self._log.config(state="disabled")

    def _notif_cfg(self):
        return {
            "auto_screenshot": True,
            "screenshot_on": ("critical", "warning"),
            "toast_enabled": True,
            "email_enabled": False,
            "slack_enabled": False,
            "webhook_enabled": False
        }

    # ------------------------------------------------------------------
    #  Queue polling & UI updates
    # ------------------------------------------------------------------
    def _poll_queues(self):
        # Process logs
        try:
            while True:
                e = LOG_Q.get_nowait()
                self._logln(e.get("text", ""), e.get("tag", ""))
        except queue.Empty:
            pass

        # Process thumbnails
        try:
            while True:
                thumb = THUMB_Q.get_nowait()
                cam_id = thumb["cam_id"]
                img = thumb["image"]
                lbl = self.thumb_labels[cam_id]
                lbl.configure(image=img, text="")  # remove placeholder text
                lbl.image = img  # keep reference
        except queue.Empty:
            pass

        # Process stats
        try:
            while True:
                s = STAT_Q.get_nowait()
                self._stats.update(s)
        except queue.Empty:
            pass

        total_fps = self._stats.get("total_fps", "—")
        total_det = self._stats.get("total_detections", "—")
        vlm_calls = self._stats.get("total_vlm_calls", "—")
        self._total_fps.config(text=f"Total FPS: {total_fps}")
        self._total_det.config(text=f"Detections: {total_det}")
        self._vlm_calls.config(text=f"VLM calls: {vlm_calls}")

        # System metrics
        try:
            cpu = psutil.cpu_percent()
            self._cpu_bar[0]['value'] = cpu
            self._cpu_bar[1].config(text=f"{cpu:.0f}%")
            mem = psutil.virtual_memory().percent
            self._disk_bar[0]['value'] = mem
            self._disk_bar[1].config(text=f"{mem:.0f}%")
            gpu_str = self._stats.get("gpu_mem", "—")
            if gpu_str != "—":
                try:
                    gb = float(gpu_str.replace("GB", "")) if isinstance(gpu_str, str) else 0
                    pct = min(100, int(gb * 10))
                except:
                    pct = 0
                self._gpu_bar[0]['value'] = pct
                self._gpu_bar[1].config(text=f"{gb:.1f}GB" if gb else "—")
            else:
                self._gpu_bar[0]['value'] = 0
                self._gpu_bar[1].config(text="—")
        except:
            pass

        # Process incidents
        try:
            while True:
                inc = INC_Q.get_nowait()
                t = inc.get("_type", "")
                if t == "incident":
                    self._add_incident_to_sidebar(inc)
                elif t == "report_done":
                    self._logln(f"Report → {inc.get('path','')}", "info")
                elif t == "json_done":
                    self._logln(f"JSON → {inc.get('path','')}", "info")
        except queue.Empty:
            pass

        if self._running and self._manager and not self._manager.is_alive():
            self._running = False
            self._runbtn.config(text="▶  START PIPELINE", bg=ACC, activebackground="#00bcd4")
            self._setstatus("STOPPED", FG3)
            self._logln("Pipeline stopped.", "system")

        self.after(100, self._poll_queues)

    def _add_incident_to_sidebar(self, inc):
        sev = inc.get("severity", "info")
        ts = inc.get("timestamp", "")[-8:]
        cam = inc.get("camera", "?")
        cls = inc.get("class_name", "?")
        act = inc.get("action", "")[:40]
        line = f"[{ts}] Cam{cam} {sev.upper():8} {cls:12} {act}\n"
        self._warning_list.config(state="normal")
        self._warning_list.insert("end", line, sev)
        self._warning_list.see("end")
        self._warning_list.config(state="disabled")

        if inc.get("screenshot"):
            scr = Path(inc["screenshot"]).name
            self._snap_list.insert(0, scr)
            if self._snap_list.size() > 8:
                self._snap_list.delete(8, "end")
            if self._snap_list.get(0) == "No screenshots yet":
                self._snap_list.delete(0)

    def _on_close(self):
        if self._running:
            CMD_Q.put({"cmd": "stop"})
            time.sleep(0.5)
        self.destroy()

# ----------------------------------------------------------------------
#  Multi-Camera Manager (Optimized)
# ----------------------------------------------------------------------
class MultiCameraManager:
    def __init__(self, sources, config, cmd_q, log_q, stat_q, inc_q, thumb_q):
        self.sources = sources
        self.config = config
        self.cmd_q = cmd_q
        self.log_q = log_q
        self.stat_q = stat_q
        self.inc_q = inc_q
        self.thumb_q = thumb_q
        self.threads = []
        self.stop_event = threading.Event()
        self.shared_yolo = None
        self.shared_vlm_engine = None

    def start(self):
        self._load_shared_models()
        for cam_id, src_cfg in self.sources.items():
            t = threading.Thread(target=self._camera_loop, args=(cam_id, src_cfg), daemon=True)
            t.start()
            self.threads.append(t)
        self.log_q.put({"text": f"Started {len(self.threads)} camera threads", "tag": "system"})

    def _load_shared_models(self):
        device = "cuda" if torch.cuda.is_available() else "cpu"
        self.log_q.put({"text": f"Loading YOLO {self.config['yolo_model']} on {device}", "tag": "system"})
        self.shared_yolo = YOLO(self.config["yolo_model"])
        self.shared_yolo.to(device)
        dummy = np.zeros((640,640,3), dtype=np.uint8)
        for _ in range(3):
            self.shared_yolo(dummy, verbose=False)
        if device == "cuda":
            torch.cuda.synchronize()
        self.log_q.put({"text": "YOLO ready", "tag": "info"})

        if self.config.get("vlm_model") != "disabled":
            try:
                from pipeline_vlm import VLMEngine
                self.shared_vlm_engine = VLMEngine(self.config["vlm_model"])
                self.shared_vlm_engine._load()
                self.log_q.put({"text": "VLM ready", "tag": "info"})
            except Exception as e:
                self.log_q.put({"text": f"VLM failed: {e}", "tag": "critical"})
                self.shared_vlm_engine = None
        else:
            self.shared_vlm_engine = None

    def _camera_loop(self, cam_id, src_cfg):
        source = self._resolve_source(src_cfg)
        if source is None:
            self.log_q.put({"text": f"Cam {cam_id}: Failed to open source", "tag": "critical"})
            return

        # Reduce OpenCV internal threads
        cv2.setNumThreads(0)
        cap = cv2.VideoCapture(source)
        if not cap.isOpened():
            self.log_q.put({"text": f"Cam {cam_id}: Cannot open video capture", "tag": "critical"})
            return

        frame_count = 0
        fps_counter = 0
        fps_t = time.time()
        fps_display = 0.0
        conf_gate = self.config["conf"]
        infer_size = self.config.get("infer_size", 320)
        skip_n = self.config.get("skip_n", 4)
        vlm_interval = self.config.get("vlm_interval", 5.0)
        last_vlm_time = {}

        COCO_MAP = {"person": "intrusion", "knife": "violence", "scissors": "violence",
                    "fire hydrant": "fire_smoke", "stop sign": "vandalism"}
        def remap(n): return COCO_MAP.get(n.lower(), "intrusion")

        self.log_q.put({"text": f"Cam {cam_id}: Stream started", "tag": "info"})

        while not self.stop_event.is_set():
            try:
                cmd = self.cmd_q.get_nowait()
                if cmd.get("cmd") == "stop":
                    self.stop_event.set()
                    break
                elif cmd.get("cmd") == "snapshot_all":
                    # Snapshot handled per camera; we can add logic here if needed
                    pass
            except queue.Empty:
                pass

            ret, frame = cap.read()
            if not ret:
                if src_cfg.src_type == "video":
                    cap.set(cv2.CAP_PROP_POS_FRAMES, 0)
                    ret, frame = cap.read()
                if not ret:
                    self.log_q.put({"text": f"Cam {cam_id}: End of stream", "tag": "system"})
                    break

            frame_count += 1
            fps_counter += 1
            if time.time() - fps_t >= 1.0:
                fps_display = fps_counter / (time.time() - fps_t)
                fps_counter = 0
                fps_t = time.time()
                self.stat_q.put({f"cam{cam_id}_fps": f"{fps_display:.1f}"})

            det_count = 0
            if frame_count % skip_n == 0:
                h0, w0 = frame.shape[:2]
                if infer_size < w0:
                    scale = infer_size / w0
                    small = cv2.resize(frame, (infer_size, int(h0*scale)))
                else:
                    small = frame
                    scale = 1.0
                results = self.shared_yolo(small, conf=conf_gate, verbose=False)
                for r in results:
                    if r.boxes is None:
                        continue
                    for box in r.boxes:
                        cls_id = int(box.cls[0].item())
                        conf_val = float(box.conf[0].item())
                        x1i, y1i, x2i, y2i = box.xyxy[0].cpu().numpy()
                        x1 = int(x1i/scale); y1 = int(y1i/scale); x2 = int(x2i/scale); y2 = int(y2i/scale)
                        raw = self.shared_yolo.names.get(cls_id, str(cls_id))
                        rc = remap(raw)
                        det_count += 1

                        if self.config.get("show_boxes", True):
                            cv2.rectangle(frame, (x1,y1), (x2,y2), (0,255,0), 2)
                            lbl = f"{rc} {conf_val:.0%}"
                            cv2.putText(frame, lbl, (x1, y1-5), cv2.FONT_HERSHEY_SIMPLEX, 0.5, (0,255,0), 1)

                        # VLM (optional, very CPU heavy)
                        if (self.shared_vlm_engine and conf_val >= conf_gate and
                            time.time() - last_vlm_time.get(rc, 0) > vlm_interval):
                            try:
                                res = self.shared_vlm_engine.infer(frame.copy(), rc, self.config["prompt"], conf_val)
                                last_vlm_time[rc] = time.time()
                                self.stat_q.put({"total_vlm_calls": 1})
                                if res.get("genuine", True):
                                    sev = res.get("severity", "warning")
                                    action = res.get("action", "")
                                    self.log_q.put({"text": f"Cam {cam_id}: {sev.upper()} {rc} - {action}", "tag": sev})
                                    inc = {
                                        "_type": "incident",
                                        "timestamp": time.strftime("%Y-%m-%d %H:%M:%S"),
                                        "camera": str(cam_id),
                                        "class_name": rc,
                                        "confidence": conf_val,
                                        "severity": sev,
                                        "action": action,
                                        "screenshot": None
                                    }
                                    self.inc_q.put(inc)
                                else:
                                    self.log_q.put({"text": f"Cam {cam_id}: FP → {rc}", "tag": "fp"})
                            except Exception as e:
                                self.log_q.put({"text": f"Cam {cam_id}: VLM error {e}", "tag": "critical"})

            # Overlay FPS
            if self.config.get("show_fps", True):
                cv2.putText(frame, f"FPS: {fps_display:.1f}", (10,30),
                            cv2.FONT_HERSHEY_SIMPLEX, 0.7, (0,255,255), 2)

            # Create thumbnail for GUI
            thumb = cv2.resize(frame, (320, 240))
            thumb_rgb = cv2.cvtColor(thumb, cv2.COLOR_BGR2RGB)
            img = Image.fromarray(thumb_rgb)
            imgtk = ImageTk.PhotoImage(image=img)
            try:
                self.thumb_q.put_nowait({"cam_id": cam_id, "image": imgtk})
            except queue.Full:
                pass  # skip if GUI is lagging

            # Tiny sleep to yield CPU
            time.sleep(0.01)

        cap.release()
        self.log_q.put({"text": f"Cam {cam_id}: Stopped", "tag": "system"})

    def _resolve_source(self, src_cfg):
        src_type = src_cfg.src_type
        path = src_cfg.path.strip()
        if src_type == "webcam":
            try:
                return int(path)
            except:
                return path
        elif src_type == "video":
            return path
        elif src_type == "rtsp":
            return path
        elif src_type == "youtube":
            try:
                import yt_dlp
                with yt_dlp.YoutubeDL({"format": "best[ext=mp4]/best", "quiet": True}) as ydl:
                    info = ydl.extract_info(path, download=False)
                    return info.get("url") or info.get("formats", [{}])[-1].get("url")
            except ImportError:
                self.log_q.put({"text": "yt-dlp not installed: pip install yt-dlp", "tag": "critical"})
            except Exception as e:
                self.log_q.put({"text": f"YouTube error: {e}", "tag": "critical"})
            return None
        return None

    def is_alive(self):
        return any(t.is_alive() for t in self.threads)

# ----------------------------------------------------------------------
#  Entry point
# ----------------------------------------------------------------------
if __name__ == "__main__":
    app = RadaGUI()
    app.mainloop()