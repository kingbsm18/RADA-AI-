"""
RADA AI — Notifier

Channels supported:
  - Windows desktop toast   (winotify — pip install winotify)
  - Email SMTP              (built-in smtplib, works with Gmail/Outlook)
  - Slack webhook           (incoming webhook URL)
  - Generic HTTP webhook    (POST JSON payload)

All channels are optional and fire only for the configured severity levels.
Notifications are sent asynchronously — never blocks the inference thread.
"""

from __future__ import annotations

import json
import logging
import smtplib
import threading
import time
import urllib.request
import urllib.parse
from dataclasses import dataclass
from email.mime.multipart import MIMEMultipart
from email.mime.text import MIMEText
from email.mime.base import MIMEBase
from email import encoders
from pathlib import Path
from typing import Optional

logger = logging.getLogger("rada.notifier")


@dataclass
class NotifierConfig:
    # Severity gate — only notify for these levels
    notify_on: tuple = ("critical", "warning")

    # Email
    email_enabled:  bool = False
    smtp_host:      str  = "smtp.gmail.com"
    smtp_port:      int  = 587
    smtp_user:      str  = ""
    smtp_password:  str  = "LGAexc19@"      # use App Password for Gmail
    email_to:       str  = "neo.elbassimiadam@gmail.com"      
    email_subject:  str  = "RADA AI — {severity} incident detected"

    # Slack
    slack_enabled:      bool = False
    slack_webhook_url:  str  = ""

    # Generic webhook
    webhook_enabled: bool = False
    webhook_url:     str  = ""
    webhook_headers: dict = None   # type: ignore

    # Desktop toast (Windows)
    toast_enabled: bool = True

    # Cooldown: don't re-notify same class within N seconds
    cooldown_seconds: int = 60

    def __post_init__(self):
        if self.webhook_headers is None:
            self.webhook_headers = {"Content-Type": "application/json"}


class Notifier:
    def __init__(self, config: NotifierConfig):
        self.cfg = config
        self._last_notify: dict[str, float] = {}
        self._lock = threading.Lock()

        # check winotify availability once
        self._toast_available = False
        if config.toast_enabled:
            try:
                from winotify import Notification
                self._toast_available = True
            except ImportError:
                logger.warning("winotify not installed — desktop toasts disabled. "
                               "Run: pip install winotify")

    def notify(
        self,
        class_name: str,
        severity: str,
        action: str,
        confidence: float,
        camera_id: str = "cam_0",
        screenshot_path: Optional[str] = None,
    ) -> None:
        """
        Fire all configured notification channels asynchronously.
        Respects severity gate and per-class cooldown.
        """
        if severity not in self.cfg.notify_on:
            return

        # cooldown check
        key = f"{camera_id}:{class_name}"
        now = time.time()
        with self._lock:
            if now - self._last_notify.get(key, 0) < self.cfg.cooldown_seconds:
                return
            self._last_notify[key] = now

        # fire all channels in background
        threading.Thread(
            target=self._dispatch,
            args=(class_name, severity, action, confidence, camera_id, screenshot_path),
            daemon=True,
        ).start()

    def _dispatch(self, class_name, severity, action, confidence,
                  camera_id, screenshot_path):
        payload = {
            "class_name":  class_name,
            "severity":    severity,
            "action":      action,
            "confidence":  f"{confidence:.0%}",
            "camera":      camera_id,
            "screenshot":  screenshot_path or "",
        }

        if self._toast_available and self.cfg.toast_enabled:
            self._send_toast(payload)

        if self.cfg.email_enabled and self.cfg.smtp_user and self.cfg.email_to:
            self._send_email(payload, screenshot_path)

        if self.cfg.slack_enabled and self.cfg.slack_webhook_url:
            self._send_slack(payload)

        if self.cfg.webhook_enabled and self.cfg.webhook_url:
            self._send_webhook(payload)

    # ── Toast ─────────────────────────────────────────────────────────────────
    def _send_toast(self, p: dict):
        try:
            from winotify import Notification, audio
            icon_path = str(Path(__file__).parent / "assets" / "rada_icon.png")

            sev_colors = {"critical": "red", "warning": "yellow", "info": "green"}
            notif = Notification(
                app_id="RADA AI",
                title=f"RADA AI — {p['severity'].upper()} detected",
                msg=f"{p['class_name']} on {p['camera']}\n{p['action']}",
                duration="short",
                icon=icon_path if Path(icon_path).exists() else "",
            )
            if p["severity"] == "critical":
                notif.set_audio(audio.Reminder, loop=False)
            notif.show()
        except Exception as e:
            logger.debug("Toast error: %s", e)

    # ── Email ─────────────────────────────────────────────────────────────────
    def _send_email(self, p: dict, screenshot_path: Optional[str]):
        try:
            subject = self.cfg.email_subject.format(
                severity=p["severity"].upper(),
                class_name=p["class_name"],
            )
            body_html = f"""
<html><body style="font-family:Segoe UI,sans-serif;background:#0d0f14;color:#e8eaf0;padding:24px">
<h2 style="color:#00e5ff">RADA AI — {p['severity'].upper()} Alert</h2>
<table style="border-collapse:collapse;margin-top:16px">
  <tr><td style="color:#8b90a8;padding:6px 16px 6px 0">Class</td>
      <td style="font-weight:600">{p['class_name']}</td></tr>
  <tr><td style="color:#8b90a8;padding:6px 16px 6px 0">Severity</td>
      <td><span style="color:{'#ff3d57' if p['severity']=='critical' else '#ffb300' if p['severity']=='warning' else '#00e676'};font-weight:700">{p['severity'].upper()}</span></td></tr>
  <tr><td style="color:#8b90a8;padding:6px 16px 6px 0">Confidence</td>
      <td>{p['confidence']}</td></tr>
  <tr><td style="color:#8b90a8;padding:6px 16px 6px 0">Camera</td>
      <td>{p['camera']}</td></tr>
  <tr><td style="color:#8b90a8;padding:6px 16px 6px 0">Action</td>
      <td>{p['action']}</td></tr>
</table>
<p style="color:#4a5068;font-size:11px;margin-top:24px">Sent by RADA AI Local Test Harness</p>
</body></html>"""

            msg = MIMEMultipart("mixed")
            msg["Subject"] = subject
            msg["From"]    = self.cfg.smtp_user
            msg["To"]      = self.cfg.email_to
            msg.attach(MIMEText(body_html, "html"))

            # attach screenshot if exists
            if screenshot_path and Path(screenshot_path).exists():
                with open(screenshot_path, "rb") as f:
                    part = MIMEBase("application", "octet-stream")
                    part.set_payload(f.read())
                encoders.encode_base64(part)
                fname = Path(screenshot_path).name
                part.add_header("Content-Disposition", f'attachment; filename="{fname}"')
                msg.attach(part)

            with smtplib.SMTP(self.cfg.smtp_host, self.cfg.smtp_port, timeout=10) as s:
                s.starttls()
                s.login(self.cfg.smtp_user, self.cfg.smtp_password)
                recipients = [r.strip() for r in self.cfg.email_to.split(",")]
                s.sendmail(self.cfg.smtp_user, recipients, msg.as_string())
            logger.info("Email sent → %s", self.cfg.email_to)
        except Exception as e:
            logger.error("Email error: %s", e)

    # ── Slack ─────────────────────────────────────────────────────────────────
    def _send_slack(self, p: dict):
        try:
            sev_emoji = {"critical": ":red_circle:", "warning": ":warning:",
                         "info": ":large_green_circle:"}.get(p["severity"], ":white_circle:")
            payload = {
                "text": f"{sev_emoji} *RADA AI — {p['severity'].upper()}*",
                "blocks": [
                    {"type": "header", "text": {
                        "type": "plain_text",
                        "text": f"RADA AI — {p['severity'].upper()} detected"
                    }},
                    {"type": "section", "fields": [
                        {"type": "mrkdwn", "text": f"*Class:* {p['class_name']}"},
                        {"type": "mrkdwn", "text": f"*Confidence:* {p['confidence']}"},
                        {"type": "mrkdwn", "text": f"*Camera:* {p['camera']}"},
                        {"type": "mrkdwn", "text": f"*Action:* {p['action']}"},
                    ]},
                ]
            }
            data = json.dumps(payload).encode("utf-8")
            req  = urllib.request.Request(
                self.cfg.slack_webhook_url,
                data=data,
                headers={"Content-Type": "application/json"},
                method="POST",
            )
            with urllib.request.urlopen(req, timeout=8) as resp:
                logger.info("Slack notif sent (status %d)", resp.status)
        except Exception as e:
            logger.error("Slack error: %s", e)

    # ── Generic webhook ───────────────────────────────────────────────────────
    def _send_webhook(self, p: dict):
        try:
            data = json.dumps(p).encode("utf-8")
            req  = urllib.request.Request(
                self.cfg.webhook_url,
                data=data,
                headers=self.cfg.webhook_headers,
                method="POST",
            )
            with urllib.request.urlopen(req, timeout=8) as resp:
                logger.info("Webhook sent (status %d)", resp.status)
        except Exception as e:
            logger.error("Webhook error: %s", e)
