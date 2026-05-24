# server.py
import threading, time, cv2, numpy as np, json, asyncio, base64
from fastapi import FastAPI, HTTPException
from fastapi.responses import StreamingResponse, JSONResponse
from fastapi.staticfiles import StaticFiles
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
import psutil, socketio
import os, shutil
from fastapi import UploadFile, File
from camera_manager import (
    MultiCameraManager, global_stats, stats_lock,
    frame_buffers, frame_events, load_zones, per_camera_analytics,
    fix_self_intersecting_polygon
)

app = FastAPI(title="RADA Retail Intelligence")
app.add_middleware(CORSMiddleware, allow_origins=["*"], allow_methods=["*"], allow_headers=["*"])

sio = socketio.AsyncServer(async_mode='asgi', cors_allowed_origins='*')
socket_app = socketio.ASGIApp(sio, app)

class CameraConfigModel(BaseModel):
    name: str
    src_type: str
    source: str
    location: str = ""
    enabled: bool = True

def load_json(path, default={}):
    try:
        with open(path) as f:
            return json.load(f)
    except:
        with open(path, 'w') as f:
            json.dump(default, f, indent=2)
        return default

camera_configs = load_json("camera_config.json", [])
settings = load_json("settings.json", {
    "platform_name": "RADA AI",
    "confidence_threshold": 0.4,
    "classes": {"person": True, "vehicle": True, "face": True},
    "notifications": {"email": False, "webhook": False, "sound": False}
})

manager = None
def start_manager():
    global manager
    sources = {}
    for cam in camera_configs:
        if cam.get("enabled", True):
            sources[cam["id"]] = (cam["src_type"], cam["source"])
    manager = MultiCameraManager(
        sources=sources,
        yolo_model=settings.get("yolo_model", "yolov8m.pt"),
        confidence=settings.get("confidence_threshold", 0.4),
        skip_frames=settings.get("skip_frames", 3),
        infer_size=settings.get("infer_size", 480),
        show_boxes=True,
        zones_config=load_zones("zones.json"),
        enabled_classes=settings.get("classes", None)
    )
    manager.start()

@app.on_event("startup")
async def startup():
    start_manager()
    asyncio.create_task(emit_stats())

async def emit_stats():
    while True:
        await asyncio.sleep(2)
        with stats_lock:
            await sio.emit('stats', global_stats)

@app.on_event("shutdown")
async def shutdown():
    if manager:
        manager.stop()

async def generate(camera_id: int):
    while camera_id not in frame_events:
        await asyncio.sleep(0.1)
    while True:
        await asyncio.to_thread(frame_events[camera_id].wait)
        frame_events[camera_id].clear()
        if camera_id in frame_buffers and frame_buffers[camera_id]:
            jpeg = frame_buffers[camera_id][-1]
        else:
            dummy = np.zeros((480,640,3), dtype=np.uint8)
            cv2.putText(dummy, "Waiting...", (50,240), cv2.FONT_HERSHEY_SIMPLEX, 1, (255,255,255),2)
            ret, jpeg = cv2.imencode('.jpg', dummy)
            if not ret: continue
            jpeg = jpeg.tobytes()
        yield (b'--frame\r\nContent-Type: image/jpeg\r\n\r\n' + jpeg + b'\r\n')

@app.get("/video_feed/{camera_id}")
async def video_feed(camera_id: int):
    return StreamingResponse(generate(camera_id), media_type="multipart/x-mixed-replace; boundary=frame")

# Camera management
@app.post("/api/cameras/config/{camera_id}/start")
async def start_camera(camera_id: int):
    global camera_configs, manager
    cam = next((c for c in camera_configs if c['id'] == camera_id), None)
    if not cam:
        raise HTTPException(404, "Camera not found")
    cam["enabled"] = True
    save_camera_configs(camera_configs)
    manager.add_camera(camera_id, cam["src_type"], cam["source"])
    return {"status": "started"}

@app.post("/api/cameras/config/{camera_id}/stop")
async def stop_camera(camera_id: int):
    global camera_configs, manager
    cam = next((c for c in camera_configs if c['id'] == camera_id), None)
    if not cam:
        raise HTTPException(404, "Camera not found")
    cam["enabled"] = False
    save_camera_configs(camera_configs)
    manager.remove_camera(camera_id)
    return {"status": "stopped"}

@app.put("/api/cameras/config/{camera_id}")
async def edit_camera(camera_id: int, cam: CameraConfigModel):
    global camera_configs, manager
    for c in camera_configs:
        if c['id'] == camera_id:
            c.update(cam.dict())
            break
    else:
        raise HTTPException(404, "Camera not found")
    save_camera_configs(camera_configs)
    if manager and cam.enabled:
        manager.remove_camera(camera_id)
        manager.add_camera(camera_id, cam.src_type, cam.source)
    return {"status": "updated"}

@app.get("/api/cameras/config")
async def get_camera_configs():
    return JSONResponse(content=camera_configs)

@app.post("/api/cameras/config")
async def add_camera(cam: CameraConfigModel):
    global camera_configs, manager
    new_id = max([c['id'] for c in camera_configs], default=0) + 1
    new_cam = cam.dict()
    new_cam['id'] = new_id
    camera_configs.append(new_cam)
    with open("camera_config.json", 'w') as f:
        json.dump(camera_configs, f, indent=2)
    if manager and cam.enabled:
        manager.add_camera(new_id, cam.src_type, cam.source)
    return {"status": "added", "id": new_id}

@app.delete("/api/cameras/config/{camera_id}")
async def delete_camera(camera_id: int):
    global camera_configs, manager
    camera_configs = [c for c in camera_configs if c['id'] != camera_id]
    with open("camera_config.json", 'w') as f:
        json.dump(camera_configs, f, indent=2)
    if manager:
        manager.remove_camera(camera_id)
    return {"status": "deleted"}

@app.get("/api/stats")
async def get_stats():
    with stats_lock:
        global_stats["cpu_percent"] = psutil.cpu_percent()
        return JSONResponse(content=global_stats)

@app.get("/api/alerts")
async def get_alerts():
    with stats_lock:
        return JSONResponse(content=global_stats["alerts"][-50:])

@app.get("/api/hourly")
async def get_hourly():
    with stats_lock:
        return {"labels": [f"{h}:00" for h in range(24)], "data": global_stats["hourly_visitors"]}

@app.get("/api/cameras")
async def get_cameras():
    return JSONResponse(content={"cameras": list(frame_buffers.keys())})

# Analytics
@app.get("/api/analytics/heatmap/{camera_id}")
async def get_heatmap(camera_id: int):
    analytics = per_camera_analytics.get(camera_id)
    hm = analytics.get("heatmap") if analytics else None
    if hm is None or hm.max() == 0:
        jpeg_bytes = None
        if camera_id in frame_buffers and frame_buffers[camera_id]:
            jpeg_bytes = frame_buffers[camera_id][-1]
        if jpeg_bytes:
            b64 = base64.b64encode(jpeg_bytes).decode()
        else:
            dummy = np.zeros((480,640,3), dtype=np.uint8)
            cv2.putText(dummy, "No video feed", (50,240), cv2.FONT_HERSHEY_SIMPLEX, 1, (255,255,255),2)
            ret, buf = cv2.imencode('.jpg', dummy)
            b64 = base64.b64encode(buf.tobytes()).decode() if ret else ""
        return JSONResponse(content={"image": b64})

    frame = None
    if camera_id in frame_buffers and frame_buffers[camera_id]:
        jpeg_bytes = frame_buffers[camera_id][-1]
        frame = cv2.imdecode(np.frombuffer(jpeg_bytes, dtype=np.uint8), cv2.IMREAD_COLOR)
    if frame is None:
        frame = np.zeros((hm.shape[0], hm.shape[1], 3), dtype=np.uint8)

    if hm.shape[:2] != frame.shape[:2]:
        hm = cv2.resize(hm, (frame.shape[1], frame.shape[0]))
    hm_norm = cv2.normalize(hm, None, 0, 255, cv2.NORM_MINMAX, dtype=cv2.CV_8U)
    hm_colored = cv2.applyColorMap(hm_norm, cv2.COLORMAP_JET)
    alpha = 0.4
    overlay = cv2.addWeighted(frame, 1 - alpha, hm_colored, alpha, 0)
    ret, buf = cv2.imencode('.jpg', overlay)
    if not ret:
        return JSONResponse(content={"error": "Encoding failed"}, status_code=500)
    b64 = base64.b64encode(buf.tobytes()).decode()
    return JSONResponse(content={"image": b64})

@app.get("/api/analytics/dwell/{camera_id}")
async def get_dwell(camera_id: int):
    analytics = per_camera_analytics.get(camera_id)
    if not analytics:
        return JSONResponse(content={"error": "No data"})
    dwells = analytics.get("dwell_times", {})
    result = {}
    for zone, times in dwells.items():
        if times:
            result[zone] = {"avg": round(sum(times)/len(times),1), "max": round(max(times),1), "count": len(times)}
    return JSONResponse(content=result)

@app.get("/api/analytics/traffic/{camera_id}")
async def get_traffic(camera_id: int):
    with stats_lock:
        hourly = global_stats["hourly_visitors"]
    return JSONResponse(content={"hourly": hourly})

@app.get("/api/analytics/demographics/{camera_id}")
async def get_demographics(camera_id: int):
    analytics = per_camera_analytics.get(camera_id)
    if not analytics:
        return JSONResponse(content={"error": "No data"})
    dem = analytics.get("demographics", {})
    data = {
        "gender": {"male": dem.get("male",0), "female": dem.get("female",0)},
        "age_groups": [{"range":"0-18","count": dem.get("age_groups",[0]*8)[0]},{"range":"19-30","count": dem.get("age_groups",[0]*8)[1]},{"range":"31-40","count": dem.get("age_groups",[0]*8)[2]},{"range":"41-50","count": dem.get("age_groups",[0]*8)[3]},{"range":"51-60","count": dem.get("age_groups",[0]*8)[4]},{"range":"61+","count": dem.get("age_groups",[0]*8)[5]}]
    }
    return JSONResponse(content=data)

@app.get("/api/analytics/zone_current/{camera_id}")
async def zone_current(camera_id: int):
    with stats_lock:
        cam_stats = global_stats["cameras"].get(str(camera_id))
        if not cam_stats:
            return JSONResponse(content=[])
        current = cam_stats.get("current_zone_counts", {})
        if not current:
            return JSONResponse(content=[])
    analytics = per_camera_analytics.get(camera_id, {})
    dwells = analytics.get("dwell_times", {})
    result = []
    for zone_name, count in current.items():
        zone_dwells = dwells.get(zone_name, [])
        avg_dwell = sum(zone_dwells)/len(zone_dwells) if zone_dwells else 0
        result.append({"name": zone_name, "current_count": count, "avg_dwell_sec": round(avg_dwell,1), "total_entries": len(zone_dwells)})
    result.sort(key=lambda x: x["current_count"], reverse=True)
    return JSONResponse(content=result)

@app.get("/api/analytics/trajectory/{camera_id}")
async def get_trajectory(camera_id: int):
    analytics = per_camera_analytics.get(camera_id)
    if not analytics or not analytics.get("trajectories"):
        dummy = np.zeros((480,640,3), dtype=np.uint8)
        cv2.putText(dummy, "No trajectory data", (50,240), cv2.FONT_HERSHEY_SIMPLEX, 1, (255,255,255),2)
        ret, buf = cv2.imencode('.jpg', dummy)
        if not ret: return JSONResponse(content={"error":"Encoding failed"}, status_code=500)
        b64 = base64.b64encode(buf.tobytes()).decode()
        return JSONResponse(content={"image": b64})
    frame = None
    if camera_id in frame_buffers and frame_buffers[camera_id]:
        jpeg_bytes = frame_buffers[camera_id][-1]
        frame = cv2.imdecode(np.frombuffer(jpeg_bytes, dtype=np.uint8), cv2.IMREAD_COLOR)
    if frame is None:
        frame = np.zeros((480,640,3), dtype=np.uint8)
    overlay = frame.copy()
    for pts in analytics["trajectories"].values():
        pts_arr = np.array(list(pts), np.int32)
        if len(pts_arr) >= 2:
            cv2.polylines(overlay, [pts_arr], False, (0,255,0), thickness=1)
            cv2.circle(overlay, tuple(pts_arr[-1]), 3, (0,0,255), -1)
    ret, buf = cv2.imencode('.jpg', overlay)
    if not ret: return JSONResponse(content={"error":"Encoding failed"}, status_code=500)
    b64 = base64.b64encode(buf.tobytes()).decode()
    return JSONResponse(content={"image": b64})

# Zones
@app.get("/api/zones/{camera_id}")
async def get_zones(camera_id: int):
    zones = load_zones("zones.json")
    return JSONResponse(content=zones.get(str(camera_id), []))

@app.put("/api/zones/{camera_id}")
async def save_zones(camera_id: int, data: list):
    for zone in data:
        if zone.get('type','polygon') == 'polygon':
            pts = [tuple(p) for p in zone['poly']]
            fixed = fix_self_intersecting_polygon(pts, zone.get('name','poly'))
            zone['poly'] = [list(p) for p in fixed]
    zones = load_zones("zones.json")
    zones[str(camera_id)] = data
    with open("zones.json",'w') as f: json.dump(zones, f, indent=2)
    if manager: manager.zones_config[str(camera_id)] = data
    return {"status":"ok"}

# Settings & logo
UPLOAD_DIR = "uploads"
os.makedirs(UPLOAD_DIR, exist_ok=True)
app.mount("/uploads", StaticFiles(directory="uploads"), name="uploads")

@app.get("/api/settings")
async def get_settings(): return load_json("settings.json")

@app.put("/api/settings")
async def update_settings(data: dict):
    with open("settings.json",'w') as f: json.dump(data, f, indent=2)
    return {"status":"saved"}

@app.post("/api/settings/upload-logo")
async def upload_logo(file: UploadFile = File(...)):
    try:
        allowed = ['image/png','image/jpeg','image/svg+xml','image/webp']
        if file.content_type not in allowed: raise HTTPException(400, "Format not allowed")
        contents = await file.read()
        if len(contents) > 5*1024*1024: raise HTTPException(400, "File too large")
        ext = file.filename.split('.')[-1] if '.' in file.filename else 'png'
        filename = f"logo.{ext}"
        file_path = os.path.join(UPLOAD_DIR, filename)
        with open(file_path, "wb") as f: f.write(contents)
        logo_url = f"/uploads/{filename}"
        settings = load_json("settings.json")
        if "general" not in settings: settings["general"] = {}
        settings["general"]["logo_url"] = logo_url
        with open("settings.json",'w') as f: json.dump(settings, f, indent=2)
        return {"logo_url": logo_url}
    except HTTPException: raise
    except Exception as e:
        print(f"Logo upload error: {e}")
        raise HTTPException(status_code=500, detail="Internal server error")

# ---------- Map upload & heatmap-on-map ----------
MAP_UPLOAD_DIR = "maps"
os.makedirs(MAP_UPLOAD_DIR, exist_ok=True)
app.mount("/maps", StaticFiles(directory="maps"), name="maps")

@app.post("/api/cameras/config/{camera_id}/upload-map")
async def upload_map(camera_id: int, file: UploadFile = File(...)):
    allowed = ['image/png','image/jpeg','image/webp']
    if file.content_type not in allowed: raise HTTPException(400, "Format not allowed")
    contents = await file.read()
    if len(contents) > 10*1024*1024: raise HTTPException(400, "File too large (max 10 MB)")
    ext = file.filename.split('.')[-1] if '.' in file.filename else 'png'
    filename = f"cam{camera_id}_map.{ext}"
    file_path = os.path.join(MAP_UPLOAD_DIR, filename)
    with open(file_path, "wb") as f: f.write(contents)
    for cam in camera_configs:
        if cam['id'] == camera_id:
            cam['map_url'] = f"/maps/{filename}"
            break
    save_camera_configs(camera_configs)
    return {"map_url": f"/maps/{filename}"}

@app.get("/api/analytics/heatmap_map/{camera_id}")
async def get_heatmap_map(camera_id: int):
    cam = next((c for c in camera_configs if c['id'] == camera_id), None)
    map_url = cam.get('map_url', None) if cam else None
    if not map_url: return JSONResponse(content={"error":"No map"}, status_code=404)
    map_path = os.path.join(MAP_UPLOAD_DIR, os.path.basename(map_url))
    if not os.path.exists(map_path): return JSONResponse(content={"error":"File not found"}, status_code=404)
    map_img = cv2.imread(map_path)
    if map_img is None: return JSONResponse(content={"error":"Load failed"}, status_code=500)
    analytics = per_camera_analytics.get(camera_id)
    hm = analytics.get("heatmap") if analytics else None
    if hm is None or hm.max() == 0:
        ret, buf = cv2.imencode('.jpg', map_img)
        b64 = base64.b64encode(buf.tobytes()).decode() if ret else ""
        return JSONResponse(content={"image": b64})
    if hm.shape[:2] != map_img.shape[:2]:
        hm = cv2.resize(hm, (map_img.shape[1], map_img.shape[0]))
    hm_norm = cv2.normalize(hm, None, 0, 255, cv2.NORM_MINMAX, dtype=cv2.CV_8U)
    hm_colored = cv2.applyColorMap(hm_norm, cv2.COLORMAP_JET)
    alpha = 0.4
    overlay = cv2.addWeighted(map_img, 1-alpha, hm_colored, alpha, 0)
    ret, buf = cv2.imencode('.jpg', overlay)
    if not ret: return JSONResponse(content={"error":"Encoding failed"}, status_code=500)
    b64 = base64.b64encode(buf.tobytes()).decode()
    return JSONResponse(content={"image": b64})

def save_camera_configs(configs):
    with open("camera_config.json",'w') as f: json.dump(configs, f, indent=2)