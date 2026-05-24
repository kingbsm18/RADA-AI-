"""
RADA AI — Incident Reporter

Responsibilities:
  - Auto-save annotated screenshots on genuine VLM verdicts
  - Maintain an in-memory incident ledger (capped at 1000)
  - Generate a self-contained HTML report on demand
  - Organize screenshots in incidents/ folder by date

Thread-safe. Called from the inference thread.
"""

from __future__ import annotations

import base64
import json
import os
import time
import threading
from dataclasses import dataclass, field, asdict
from datetime import datetime
from pathlib import Path
from typing import List, Optional

import cv2
import numpy as np

INCIDENTS_DIR = Path("incidents")
REPORTS_DIR   = Path("reports")


@dataclass
class Incident:
    id:           str
    timestamp:    str          # ISO 8601
    camera:       str
    class_name:   str
    confidence:   float
    severity:     str          # critical / warning / info
    genuine:      bool
    action:       str
    vlm_conf:     float
    screenshot:   str          # relative path to PNG
    thumb_b64:    str = ""     # 96x96 inline thumbnail for report


class IncidentReporter:
    def __init__(self, auto_screenshot: bool = True,
                 max_incidents: int = 1000,
                 screenshot_on: tuple = ("critical", "warning")):
        self.auto_screenshot  = auto_screenshot
        self.max_incidents    = max_incidents
        self.screenshot_on    = set(screenshot_on)
        self._incidents: List[Incident] = []
        self._lock = threading.Lock()

        INCIDENTS_DIR.mkdir(exist_ok=True)
        REPORTS_DIR.mkdir(exist_ok=True)

    # ── public API ────────────────────────────────────────────────────────────

    def record(
        self,
        frame: np.ndarray,
        class_name: str,
        confidence: float,
        vlm_result: dict,
        camera_id: str = "cam_0",
        detections_overlay: Optional[np.ndarray] = None,
    ) -> Optional[Incident]:
        """
        Record an incident. Saves screenshot if severity qualifies.
        Returns the Incident object (or None if suppressed).
        """
        genuine  = vlm_result.get("genuine", True)
        severity = vlm_result.get("severity", "warning")
        action   = vlm_result.get("action", "")
        vlm_conf = vlm_result.get("confidence", 0.5)

        if not genuine:
            return None

        ts  = datetime.now()
        iid = f"{ts.strftime('%Y%m%d_%H%M%S')}_{class_name}"

        # save screenshot
        screenshot_path = ""
        if self.auto_screenshot and severity in self.screenshot_on:
            screenshot_path = self._save_screenshot(
                detections_overlay if detections_overlay is not None else frame,
                iid
            )

        # 96x96 thumbnail for HTML report
        thumb_b64 = self._make_thumb(
            detections_overlay if detections_overlay is not None else frame
        )

        inc = Incident(
            id=iid,
            timestamp=ts.isoformat(timespec="seconds"),
            camera=camera_id,
            class_name=class_name,
            confidence=round(confidence, 3),
            severity=severity,
            genuine=genuine,
            action=action,
            vlm_conf=round(vlm_conf, 3),
            screenshot=screenshot_path,
            thumb_b64=thumb_b64,
        )

        with self._lock:
            self._incidents.append(inc)
            if len(self._incidents) > self.max_incidents:
                self._incidents.pop(0)

        return inc

    def get_all(self) -> List[Incident]:
        with self._lock:
            return list(self._incidents)

    def get_recent(self, n: int = 20) -> List[Incident]:
        with self._lock:
            return list(self._incidents[-n:])

    def count_by_severity(self) -> dict:
        with self._lock:
            out = {"critical": 0, "warning": 0, "info": 0}
            for inc in self._incidents:
                out[inc.severity] = out.get(inc.severity, 0) + 1
            return out

    def export_json(self, path: str = "incidents/incidents.json") -> str:
        with self._lock:
            data = [asdict(i) for i in self._incidents]
        Path(path).parent.mkdir(exist_ok=True)
        with open(path, "w", encoding="utf-8") as f:
            json.dump(data, f, indent=2, ensure_ascii=False)
        return path

    def generate_html_report(self, path: str = "") -> str:
        """Generate a self-contained HTML report with all incidents."""
        if not path:
            ts   = datetime.now().strftime("%Y%m%d_%H%M%S")
            path = str(REPORTS_DIR / f"rada_report_{ts}.html")

        with self._lock:
            incidents = list(self._incidents)

        counts = {"critical": 0, "warning": 0, "info": 0}
        for inc in incidents:
            counts[inc.severity] = counts.get(inc.severity, 0) + 1

        rows = ""
        for inc in reversed(incidents):   # newest first
            sev_color = {
                "critical": "#ff3d57",
                "warning":  "#ffb300",
                "info":     "#00e676",
            }.get(inc.severity, "#aaa")

            thumb = (
                f'<img src="data:image/png;base64,{inc.thumb_b64}" '
                f'width="80" height="60" style="border-radius:4px;object-fit:cover">'
                if inc.thumb_b64 else
                '<div style="width:80px;height:60px;background:#1e2230;border-radius:4px"></div>'
            )

            screenshot_link = (
                f'<a href="{inc.screenshot}" target="_blank" '
                f'style="color:#00e5ff;font-size:11px">view</a>'
                if inc.screenshot else "—"
            )

            rows += f"""
            <tr>
              <td style="color:#8b90a8;font-size:11px;white-space:nowrap">{inc.timestamp}</td>
              <td>{thumb}</td>
              <td><span style="background:{sev_color}22;color:{sev_color};
                  padding:2px 8px;border-radius:10px;font-size:11px;font-weight:600">
                  {inc.severity.upper()}</span></td>
              <td style="color:#e8eaf0;font-weight:500">{inc.class_name}</td>
              <td style="color:#8b90a8;font-size:12px">{inc.confidence:.0%}</td>
              <td style="color:#e8eaf0;font-size:12px;max-width:300px">{inc.action}</td>
              <td style="color:#8b90a8;font-size:11px">{inc.camera}</td>
              <td>{screenshot_link}</td>
            </tr>"""

        html = f"""<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>RADA AI — Incident Report</title>
<style>
  * {{ box-sizing: border-box; margin: 0; padding: 0; }}
  body {{ background: #0d0f14; color: #e8eaf0; font-family: 'Segoe UI', sans-serif; padding: 32px; }}
  h1 {{ color: #00e5ff; font-size: 26px; font-weight: 700; margin-bottom: 4px; }}
  .sub {{ color: #8b90a8; font-size: 13px; margin-bottom: 32px; }}
  .stats {{ display: flex; gap: 16px; margin-bottom: 32px; }}
  .stat {{ background: #161921; border: 1px solid #2a2f42; border-radius: 10px;
           padding: 16px 24px; min-width: 140px; }}
  .stat-val {{ font-size: 32px; font-weight: 700; }}
  .stat-label {{ font-size: 12px; color: #8b90a8; margin-top: 4px; }}
  .critical {{ color: #ff3d57; }}
  .warning  {{ color: #ffb300; }}
  .info     {{ color: #00e676; }}
  .total    {{ color: #00e5ff; }}
  table {{ width: 100%; border-collapse: collapse; }}
  thead th {{ background: #161921; color: #8b90a8; font-size: 11px; font-weight: 600;
              text-transform: uppercase; letter-spacing: .06em;
              padding: 10px 12px; text-align: left; border-bottom: 1px solid #2a2f42; }}
  tbody tr {{ border-bottom: 1px solid #1e2230; transition: background .15s; }}
  tbody tr:hover {{ background: #161921; }}
  tbody td {{ padding: 10px 12px; vertical-align: middle; }}
  .generated {{ color: #4a5068; font-size: 11px; margin-top: 24px; text-align: right; }}
</style>
</head>
<body>
<h1>RADA AI — Incident Report</h1>
<p class="sub">Generated {datetime.now().strftime('%Y-%m-%d %H:%M:%S')} &nbsp;|&nbsp; {len(incidents)} total incidents</p>

<div class="stats">
  <div class="stat"><div class="stat-val total">{len(incidents)}</div><div class="stat-label">Total incidents</div></div>
  <div class="stat"><div class="stat-val critical">{counts['critical']}</div><div class="stat-label">Critical</div></div>
  <div class="stat"><div class="stat-val warning">{counts['warning']}</div><div class="stat-label">Warning</div></div>
  <div class="stat"><div class="stat-val info">{counts['info']}</div><div class="stat-label">Info</div></div>
</div>

<table>
  <thead>
    <tr>
      <th>Timestamp</th><th>Frame</th><th>Severity</th><th>Class</th>
      <th>Conf</th><th>Action</th><th>Camera</th><th>Screenshot</th>
    </tr>
  </thead>
  <tbody>{rows}</tbody>
</table>
<p class="generated">RADA AI Local Test Harness — report auto-generated</p>
</body>
</html>"""

        Path(path).parent.mkdir(exist_ok=True)
        with open(path, "w", encoding="utf-8") as f:
            f.write(html)
        return path

    # ── internals ─────────────────────────────────────────────────────────────

    def _save_screenshot(self, frame: np.ndarray, incident_id: str) -> str:
        date_dir = INCIDENTS_DIR / datetime.now().strftime("%Y-%m-%d")
        date_dir.mkdir(parents=True, exist_ok=True)
        path = str(date_dir / f"{incident_id}.png")
        cv2.imwrite(path, frame)
        return path

    @staticmethod
    def _make_thumb(frame: np.ndarray, size: tuple = (128, 96)) -> str:
        try:
            thumb = cv2.resize(frame, size, interpolation=cv2.INTER_AREA)
            _, buf = cv2.imencode(".png", thumb)
            return base64.b64encode(buf.tobytes()).decode()
        except Exception:
            return ""
