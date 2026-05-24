# camera_manager.py
import cv2
import numpy as np
import torch
import threading
import time
import json
from collections import deque, defaultdict
from itertools import permutations
from ultralytics import YOLO
from tracker import SimpleTracker

# ------------------------------------------------------------
#  Global state (shared with FastAPI)
# ------------------------------------------------------------
global_stats = {
    "total_visitors": 0,
    "total_transactions": 0,
    "conversion_rate": 0.0,
    "cameras": {},
    "alerts": [],
    "hourly_visitors": [0] * 24,
    "cpu_percent": 0
}
stats_lock = threading.Lock()

frame_buffers = {}          # cam_id -> deque of jpeg bytes
frame_events = {}           # cam_id -> threading.Event

# Per-camera analytics accumulators (heatmap, dwell, zone occupancy, trajectories)
per_camera_analytics = defaultdict(lambda: {
    "entry_exit": {"entry": 0, "exit": 0},
    "dwell_times": defaultdict(list),   # zone_name -> list of seconds
    "heatmap": None,                    # accumulated heatmap (H,W)
    "current_zone_counts": {},          # zone_name -> current number of people inside
    "trajectories": defaultdict(lambda: deque(maxlen=100))  # track_id -> deque of (x,y) points
})

# ------------------------------------------------------------
#  Zones loader
# ------------------------------------------------------------
def load_zones(path="zones.json"):
    """Load zone polygons from a JSON file."""
    with open(path, 'r') as f:
        return json.load(f)

# ------------------------------------------------------------
#  Polygon self-intersection fix utilities
# ------------------------------------------------------------
def _segments_intersect(x1, y1, x2, y2, x3, y3, x4, y4):
    def ccw(ax, ay, bx, by, cx, cy):
        return (cy - ay) * (bx - ax) > (by - ay) * (cx - ax)
    return (ccw(x1, y1, x3, y3, x4, y4) != ccw(x2, y2, x3, y3, x4, y4) and
            ccw(x1, y1, x2, y2, x3, y3) != ccw(x1, y1, x2, y2, x4, y4))

def _is_self_intersecting(poly):
    n = len(poly)
    for i in range(n):
        x1, y1 = poly[i][0]
        x2, y2 = poly[(i+1) % n][0]
        for j in range(i+2, n):
            if j == (i+1) % n or i == (j+1) % n:
                continue
            x3, y3 = poly[j][0]
            x4, y4 = poly[(j+1) % n][0]
            if _segments_intersect(x1, y1, x2, y2, x3, y3, x4, y4):
                return True
    return False

def fix_self_intersecting_polygon(points, name="unknown"):
    """Try to reorder points to avoid self-intersection."""
    poly = np.array(points, dtype=np.int32)
    if not _is_self_intersecting(poly):
        return points
    perms = permutations(points)
    next(perms)  # skip original
    for perm in perms:
        poly = np.array(perm, dtype=np.int32)
        if not _is_self_intersecting(poly):
            print(f"[ZoneFix] Fixed zone '{name}'")
            return perm
    print(f"[ZoneFix] Could not fix zone '{name}'")
    return points

# ------------------------------------------------------------
#  Camera Manager
# ------------------------------------------------------------
class MultiCameraManager:
    def __init__(self, sources, yolo_model, confidence=0.4, skip_frames=3,
                 infer_size=480, show_boxes=True, zones_config=None,
                 enabled_classes=None, reporter=None, notifier=None):
        self.sources = sources
        self.confidence = confidence
        self.skip_frames = skip_frames
        self.infer_size = infer_size
        self.show_boxes = show_boxes
        self.zones_config = zones_config or {}
        self.enabled_classes = enabled_classes or {"person": True, "vehicle": True, "face": True}
        self.threads = {}
        self.stop_events = {}
        self.shared_yolo = None
        self.reporter = reporter
        self.notifier = notifier

        # Fix any self-intersecting polygons after loading
        for cam_id, zones in self.zones_config.items():
            for zone in zones:
                if zone.get('type', 'polygon') == 'polygon':
                    pts_tuple = [tuple(p) for p in zone['poly']]
                    fixed = fix_self_intersecting_polygon(pts_tuple, zone.get('name', 'poly'))
                    zone['poly'] = [list(p) for p in fixed]

        self._load_yolo(yolo_model)

    def _load_yolo(self, model_name):
        device = "cuda" if torch.cuda.is_available() else "cpu"
        print(f"[Manager] Loading {model_name} on {device}")
        self.shared_yolo = YOLO(model_name)
        self.shared_yolo.to(device)
        dummy = np.zeros((640, 640, 3), dtype=np.uint8)
        for _ in range(3):
            self.shared_yolo(dummy, verbose=False)
        if device == "cuda":
            torch.cuda.synchronize()
        print("[Manager] YOLO ready")

    def start(self):
        for cam_id, (src_type, path) in self.sources.items():
            self._start_camera(cam_id, src_type, path)

    def _start_camera(self, cam_id, src_type, path):
        if cam_id in self.stop_events:
            return
        frame_buffers.setdefault(cam_id, deque(maxlen=2))
        frame_events.setdefault(cam_id, threading.Event())
        stop = threading.Event()
        self.stop_events[cam_id] = stop
        t = threading.Thread(target=self._camera_loop, args=(cam_id, src_type, path, stop), daemon=True)
        t.start()
        self.threads[cam_id] = t
        print(f"[Manager] Camera {cam_id} started ({src_type}: {path})")

    def add_camera(self, cam_id, src_type, path):
        if cam_id in self.stop_events:
            self._stop_camera(cam_id)
        self.sources[cam_id] = (src_type, path)
        self._start_camera(cam_id, src_type, path)

    def remove_camera(self, cam_id):
        self._stop_camera(cam_id)
        frame_buffers.pop(cam_id, None)
        frame_events.pop(cam_id, None)
        self.sources.pop(cam_id, None)
        with stats_lock:
            global_stats["cameras"].pop(str(cam_id), None)

    def _stop_camera(self, cam_id):
        if cam_id in self.stop_events:
            self.stop_events[cam_id].set()
            if cam_id in self.threads:
                self.threads[cam_id].join(timeout=2)
            del self.stop_events[cam_id]
            if cam_id in self.threads:
                del self.threads[cam_id]

    def stop(self):
        for cam_id in list(self.stop_events.keys()):
            self._stop_camera(cam_id)

    def is_alive(self):
        return any(t.is_alive() for t in self.threads.values())

    # ------------------------------------------------------------------
    #  Helper: extract YouTube URL with retries
    # ------------------------------------------------------------------
    def _get_youtube_url(self, path, retries=3):
        import yt_dlp
        for attempt in range(retries):
            try:
                opts = {"format": "best[ext=mp4]/best", "quiet": True, "no_warnings": True}
                with yt_dlp.YoutubeDL(opts) as ydl:
                    info = ydl.extract_info(path, download=False)
                    url = info.get("url") or (info.get("formats", [{}])[-1].get("url"))
                if url:
                    return url
            except Exception as e:
                print(f"[YT] Attempt {attempt+1} failed: {e}")
                time.sleep(2)
        return None

    # ------------------------------------------------------------------
    #  Line crossing detection helper
    # ------------------------------------------------------------------
    def _line_crossing(self, p1_prev, p1_curr, line_start, line_end):
        """True if segment from prev to curr crosses the line."""
        def ccw(A, B, C):
            return (C[1]-A[1])*(B[0]-A[0]) > (B[1]-A[1])*(C[0]-A[0])
        return (ccw(p1_prev, line_start, line_end) != ccw(p1_curr, line_start, line_end) and
                ccw(p1_prev, p1_curr, line_start) != ccw(p1_prev, p1_curr, line_end))

    # ------------------------------------------------------------------
    #  Main per‑camera thread (with all new features)
    # ------------------------------------------------------------------
    def _camera_loop(self, cam_id, src_type, path, stop_event):
        """Camera loop that re‑opens the source when it ends, with all analytics."""
        tracker = SimpleTracker()
        zones = self.zones_config.get(str(cam_id), [])
        zone_counters = {z['id']: 0 for z in zones}
        entered_zone_ids = {z['id']: set() for z in zones}
        all_ids = set()

        zone_entry_time = defaultdict(dict)   # zone_name -> {track_id: entry_time}
        analytics = per_camera_analytics[cam_id]
        if analytics["heatmap"] is None:
            analytics["heatmap"] = None

        frame_count = 0
        fps_t = time.time()
        fps_counter = 0
        fps_display = 0

        # Define a default colour palette for zones (if not specified in zone config)
        COLORS = [
            (255, 0, 0), (0, 255, 0), (0, 0, 255), (255, 255, 0),
            (255, 0, 255), (0, 255, 255), (128, 0, 128), (255, 165, 0)
        ]

        # ---- Outer loop: reopen the source when the stream ends ----
        while not stop_event.is_set():
            cap = None

            # ---------- open the video source ----------
            if src_type == "webcam":
                cap = cv2.VideoCapture(int(path) if path.isdigit() else path)
                if not cap or not cap.isOpened():
                    print(f"[Cam {cam_id}] Webcam not available, retrying in 5s…")
                    stop_event.wait(5)
                    continue

            elif src_type == "video":
                cap = cv2.VideoCapture(path)
                if not cap or not cap.isOpened():
                    print(f"[Cam {cam_id}] Video file not found, retrying in 5s…")
                    stop_event.wait(5)
                    continue

            elif src_type == "rtsp":
                cap = cv2.VideoCapture(path)
                if not cap or not cap.isOpened():
                    print(f"[Cam {cam_id}] RTSP stream failed, retrying in 5s…")
                    stop_event.wait(5)
                    continue

            elif src_type == "youtube":
                while not stop_event.is_set():
                    url = self._get_youtube_url(path)
                    if url is None:
                        print(f"[Cam {cam_id}] YouTube URL failed, retrying in 10s…")
                        stop_event.wait(10)
                        continue
                    cap = cv2.VideoCapture(url)
                    if cap.isOpened():
                        break
                    else:
                        print(f"[Cam {cam_id}] Cannot open YouTube stream, retrying…")
                        stop_event.wait(5)
                if stop_event.is_set():
                    break

            else:
                cap = cv2.VideoCapture(path)
                if not cap or not cap.isOpened():
                    print(f"[Cam {cam_id}] Unknown source type, retrying in 5s…")
                    stop_event.wait(5)
                    continue

            cap.set(cv2.CAP_PROP_BUFFERSIZE, 1)
            print(f"[Cam {cam_id}] Stream started ({src_type}: {path})")

            # ---------- Inner loop: read and process frames ----------
            while not stop_event.is_set():
                try:
                    ret, frame = cap.read()
                except Exception as e:
                    print(f"[Cam {cam_id}] Capture read error: {e} – reconnecting…")
                    break

                if not ret:
                    if src_type in ("video", "youtube"):
                        break
                    else:
                        time.sleep(0.5)
                        continue

                frame_count += 1
                fps_counter += 1
                if time.time() - fps_t >= 1.0:
                    fps_display = fps_counter / (time.time() - fps_t)
                    fps_counter = 0
                    fps_t = time.time()

                dets = []
                people_ids = []

                # Only run YOLO if we have zones to analyse (saves GPU)
                if zones and frame_count % self.skip_frames == 0:
                    h, w = frame.shape[:2]
                    scale = self.infer_size / w if w > self.infer_size else 1.0
                    if scale < 1.0:
                        small = cv2.resize(frame, (self.infer_size, int(h * scale)))
                    else:
                        small = frame
                        scale = 1.0

                    results = self.shared_yolo(small, conf=self.confidence, verbose=False, classes=[0])
                    for r in results:
                        if r.boxes is None:
                            continue
                        for box in r.boxes:
                            x1, y1, x2, y2 = box.xyxy[0].cpu().numpy() / scale
                            dets.append([int(x1), int(y1), int(x2), int(y2)])

                    people_ids = tracker.update(dets)

                    # ----- Zone entry / exit, dwell, line crossing, trajectories -----
                    for idx, bbox in enumerate(dets):
                        track_id = people_ids[idx]
                        all_ids.add(track_id)
                        cx, cy = (bbox[0] + bbox[2]) // 2, (bbox[1] + bbox[3]) // 2

                        # Update trajectory
                        analytics["trajectories"][track_id].append((cx, cy))
                        prev_center = None
                        if len(analytics["trajectories"][track_id]) >= 2:
                            prev_center = analytics["trajectories"][track_id][-2]

                        for zone in zones:
                            if zone['type'] == 'polygon':
                                poly = np.array(zone['poly'], dtype=np.int32)
                                inside = cv2.pointPolygonTest(poly, (cx, cy), False) >= 0
                                zone_name = zone['name']
                                if inside and track_id not in zone_entry_time.get(zone_name, {}):
                                    zone_entry_time.setdefault(zone_name, {})[track_id] = time.time()
                                    analytics["entry_exit"]["entry"] += 1
                                    alert_msg = f"Cam {cam_id}: Person entered zone '{zone_name}'"
                                    with stats_lock:
                                        global_stats["alerts"].append(alert_msg)
                                        h = time.localtime().tm_hour
                                        global_stats["hourly_visitors"][h] += 1
                                elif not inside and track_id in zone_entry_time.get(zone_name, {}):
                                    entry_t = zone_entry_time[zone_name].pop(track_id)
                                    dwell = time.time() - entry_t
                                    analytics["dwell_times"][zone_name].append(dwell)
                                    if zone['type'] == 'checkout':
                                        analytics["entry_exit"]["exit"] += 1
                            elif zone['type'] in ('line_crossing', 'counting_line') and prev_center is not None:
                                line_start = tuple(zone['poly'][0])
                                line_end = tuple(zone['poly'][1])
                                if self._line_crossing(prev_center, (cx, cy), line_start, line_end):
                                    zone_counters[zone['id']] += 1
                                    if zone['type'] == 'line_crossing':
                                        with stats_lock:
                                            global_stats["alerts"].append(f"Cam {cam_id}: Line crossed '{zone['name']}'")
                                            global_stats["hourly_visitors"][time.localtime().tm_hour] += 1

                    # Current zone occupancy and heatmap
                    current_zone_counts = {}
                    for zn, entries in zone_entry_time.items():
                        current_zone_counts[zn] = len(entries)
                    analytics["current_zone_counts"] = current_zone_counts

                    if analytics["heatmap"] is None:
                        analytics["heatmap"] = np.zeros(frame.shape[:2], dtype=np.float32)
                    for bbox in dets:
                        cx, cy = (bbox[0] + bbox[2]) // 2, (bbox[1] + bbox[3]) // 2
                        if 0 <= cy < frame.shape[0] and 0 <= cx < frame.shape[1]:
                            analytics["heatmap"][cy, cx] += 1

                # Heartbeat every 100 frames (safe because dets/people_ids defined earlier)
                if frame_count % 100 == 0:
                    print(f"[Cam {cam_id}] Alive – {fps_display:.1f} FPS, detections: {len(people_ids)}, total visitors: {len(all_ids)}")

                # ---------- Overlay drawing (Savant style + legend) ----------
                # Build per-zone colours
                zone_colors = {}
                for idx, zone in enumerate(zones):
                    color = zone.get('color', COLORS[idx % len(COLORS)])
                    zone_colors[zone['name']] = color

                if self.show_boxes:
                    # Draw polygons / lines
                    for zone in zones:
                        color = zone_colors[zone['name']]
                        if zone['type'] == 'polygon':
                            poly = np.array(zone['poly'], dtype=np.int32)
                            overlay_t = frame.copy()
                            cv2.fillPoly(overlay_t, [poly], (*color, 64))
                            cv2.addWeighted(overlay_t, 0.4, frame, 0.6, 0, frame)
                            cv2.polylines(frame, [poly], True, color, 2)
                        else:
                            # line / counting line
                            cv2.line(frame, tuple(zone['poly'][0]), tuple(zone['poly'][1]), color, 2)

                    # Circles on people inside zones
                    for zone_name, entries in zone_entry_time.items():
                        color = zone_colors[zone_name]
                        track_ids_in_zone = set(entries.keys())
                        for idx, bbox in enumerate(dets):
                            if people_ids[idx] in track_ids_in_zone:
                                cx, cy = (bbox[0] + bbox[2]) // 2, (bbox[1] + bbox[3]) // 2
                                cv2.circle(frame, (cx, cy), 6, (255, 255, 255), 2)
                                cv2.circle(frame, (cx, cy), 4, color, -1)

                # Legend (right sidebar)
                legend_width = 180
                legend_x = frame.shape[1] - legend_width
                cv2.rectangle(frame, (legend_x, 0), (frame.shape[1], frame.shape[0]), (0, 0, 0), -1)
                legend_y = 30
                cv2.putText(frame, "Zones", (legend_x + 10, legend_y),
                            cv2.FONT_HERSHEY_SIMPLEX, 0.6, (255, 255, 255), 1)
                legend_y += 35
                for zone_name, color in zone_colors.items():
                    count = analytics["current_zone_counts"].get(zone_name, 0)
                    cv2.rectangle(frame, (legend_x + 10, legend_y), (legend_x + 30, legend_y + 20), color, -1)
                    cv2.putText(frame, str(count), (legend_x + 40, legend_y + 16),
                                cv2.FONT_HERSHEY_SIMPLEX, 0.5, (255, 255, 255), 1)
                    cv2.putText(frame, zone_name[:12], (legend_x + 70, legend_y + 16),
                                cv2.FONT_HERSHEY_SIMPLEX, 0.4, (200, 200, 200), 1)
                    legend_y += 30

                # FPS counter (top left)
                cv2.putText(frame, f"FPS: {fps_display:.1f}", (10, 30),
                            cv2.FONT_HERSHEY_SIMPLEX, 1, (0, 255, 255), 2)

                # Encode and store for streaming
                ret, jpeg = cv2.imencode('.jpg', frame)
                if ret:
                    frame_buffers[cam_id].append(jpeg.tobytes())
                    frame_events[cam_id].set()

                # Update global stats
                with stats_lock:
                    avg_dwell = 0.0
                    all_dwells = []
                    for zone_times in analytics["dwell_times"].values():
                        all_dwells.extend(zone_times)
                    if all_dwells:
                        avg_dwell = sum(all_dwells) / len(all_dwells)

                    global_stats["cameras"][str(cam_id)] = {
                        "fps": round(fps_display, 1),
                        "people_count": len(people_ids),
                        "zone_counts": dict(zone_counters),
                        "total_visitors": len(all_ids),
                        "location": f"Section {cam_id+1}",
                        "type": "Dome",
                        "avg_dwell": round(avg_dwell, 1),
                        "current_zone_counts": analytics["current_zone_counts"]
                    }
                    # Aggregate totals
                    total_visitors = sum(
                        c.get("total_visitors", 0) for c in global_stats["cameras"].values()
                    )
                    total_trans = sum(
                        c.get("zone_counts", {}).get("checkout", 0)
                        for c in global_stats["cameras"].values()
                    )
                    global_stats["total_visitors"] = total_visitors
                    global_stats["total_transactions"] = total_trans
                    global_stats["conversion_rate"] = (
                        (total_trans / total_visitors * 100) if total_visitors else 0.0
                    )

                time.sleep(0.01)

            # Release the capture and loop to reopen
            cap.release()
            print(f"[Cam {cam_id}] Stream ended, reconnecting…")

        print(f"[Cam {cam_id}] Thread exiting")