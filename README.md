# RADA AI — GUI Test Harness v2

## Quick start (Windows + NVIDIA GPU)

```bat
pip install -r requirements.txt
python rada_gui.py
```

First run downloads YOLOv8 weights automatically (~50 MB).
VLM downloads on first use (~6 GB for PaliGemma 2, cached after).

---

## GUI panels

### Feed source
| Option       | What to enter                              |
|--------------|--------------------------------------------|
| Webcam       | Camera index (0 = default, 1 = external)   |
| Video file   | Click Browse → .mp4 / .avi / .mkv / .mov   |
| RTSP stream  | rtsp://user:pass@192.168.x.x:554/channel1  |
| YouTube      | Any YouTube URL (requires `pip install yt-dlp`) |

### Detection model
- `yolov8n` → fastest (~120 FPS), use for quick tests
- `yolov8m` → default, matches Jetson production model
- `yolov8x` → most accurate, slower

### VLM layer
- `google/paligemma2-3b-pt-224` → best quality, INT4 on GPU
- `Qwen/Qwen2-VL-2B-Instruct`   → fast and lightweight
- `microsoft/Florence-2-base`   → very fast, caption-based
- `disabled`                    → YOLO only, zero VLM overhead

### Prompt presets
Choose a preset from the dropdown or write your own.
Two template variables available in your prompt:
```
{class_name}          detected event class
{confidence:.0%}      detection confidence as percentage
```
Always end with: "Reply ONLY with JSON: {"genuine":...}"

---

## OpenCV window keyboard shortcuts

| Key    | Action                        |
|--------|-------------------------------|
| Q      | Quit / stop pipeline          |
| SPACE  | Pause / resume                |
| S      | Save snapshot PNG             |
| +      | Raise confidence threshold    |
| -      | Lower confidence threshold    |
| P      | Edit prompt in terminal       |

---

## PyTorch CUDA install (if needed)

```bat
pip install torch torchvision --index-url https://download.pytorch.org/whl/cu121
```

Replace `cu121` with your CUDA version (cu118, cu121, cu124).
Check with: `nvcc --version`

---

## YouTube support

```bat
pip install yt-dlp
```

Then paste any YouTube URL in the feed source box.

---

## COCO → RADA class mapping

Default YOLOv8 weights detect 80 COCO classes.
They are remapped to RADA surveillance classes for testing:

| COCO class    | RADA class     |
|---------------|----------------|
| person        | intrusion      |
| knife         | violence       |
| scissors      | violence       |
| fire hydrant  | fire_smoke     |
| stop sign     | vandalism      |
| tie / handbag | ppe_violation  |
| bench / chair | crowd_anomaly  |

With your fine-tuned RADA model, use `--model yolov8m_rada.pt`
and classes map directly (no remapping).
