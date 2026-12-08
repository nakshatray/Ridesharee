import os
import sys
import httpx
import threading
from datetime import datetime
from pathlib import Path
from dotenv import load_dotenv

# Load env variables from backend/.env relative to this file
env_path = Path(__file__).resolve().parent.parent.parent / ".env"
load_dotenv(dotenv_path=env_path)

# ── Windows Unicode Fix ─────────────────────────────────────────────────────
# Force stdout/stderr to use UTF-8 on Windows to avoid CP-1252 emoji crashes
try:
    if sys.stdout and hasattr(sys.stdout, 'reconfigure'):
        sys.stdout.reconfigure(encoding='utf-8', errors='replace')
    if sys.stderr and hasattr(sys.stderr, 'reconfigure'):
        sys.stderr.reconfigure(encoding='utf-8', errors='replace')
except Exception:
    pass

BREVO_API_KEY = os.getenv("BREVO_API_KEY", "")
BREVO_SENDER_EMAIL = os.getenv("BREVO_SENDER_EMAIL", "no-reply@smartmove.ai")
BREVO_SENDER_NAME = os.getenv("BREVO_SENDER_NAME", "SmartMove AI")
EMAIL_LOG_FILE = os.path.join(os.path.dirname(os.path.dirname(os.path.dirname(__file__))), "email_logs.txt")

# ─── SOS Cooldown Tracker (module-level, in-memory) ────────────────────────
_sos_cooldowns: dict = {}  # user_id (int) -> datetime of last SOS send


def check_sos_cooldown(user_id: int, cooldown_seconds: int = 60) -> bool:
    """Returns True if SOS is allowed (cooldown passed), False if still cooling down."""
    last = _sos_cooldowns.get(user_id)
    if last is None:
        return True
    elapsed = (datetime.now() - last).total_seconds()
    return elapsed >= cooldown_seconds


def record_sos_sent(user_id: int):
    """Record that an SOS was sent for this user."""
    _sos_cooldowns[user_id] = datetime.now()


# ─── HTML Template Builder ──────────────────────────────────────────────────
def _build_html_email(template_name: str, body_text: str) -> str:
    """
    Build a professional, light-themed branded HTML email based on template type.
    All templates share common header/footer. Body content varies by template.
    """
    # Brand palette
    PRIMARY = "#4F46E5"
    SECONDARY = "#7C3AED"
    SUCCESS = "#10B981"
    DANGER = "#EF4444"
    WARNING = "#F59E0B"
    BG = "#F8FAFC"
    CARD_BG = "#FFFFFF"
    TEXT_DARK = "#1E293B"
    TEXT_MUTED = "#64748B"
    BORDER = "#E2E8F0"

    # Per-template accent and icon
    template_meta = {
        "registration_welcome": {
            "accent": PRIMARY,
            "icon": "🚀",
            "badge": "WELCOME",
            "badge_color": PRIMARY,
        },
        "email_verification": {
            "accent": SUCCESS,
            "icon": "✅",
            "badge": "VERIFIED",
            "badge_color": SUCCESS,
        },
        "ride_request": {
            "accent": WARNING,
            "icon": "📩",
            "badge": "NEW REQUEST",
            "badge_color": WARNING,
        },
        "ride_acceptance": {
            "accent": SUCCESS,
            "icon": "✅",
            "badge": "RIDE CONFIRMED",
            "badge_color": SUCCESS,
        },
        "ride_rejection": {
            "accent": TEXT_MUTED,
            "icon": "❌",
            "badge": "REQUEST UPDATE",
            "badge_color": TEXT_MUTED,
        },
        "ride_started": {
            "accent": PRIMARY,
            "icon": "🚗",
            "badge": "RIDE STARTED",
            "badge_color": PRIMARY,
        },
        "ride_completed": {
            "accent": SUCCESS,
            "icon": "🏁",
            "badge": "RIDE COMPLETED",
            "badge_color": SUCCESS,
        },
        "sos_alert": {
            "accent": DANGER,
            "icon": "🚨",
            "badge": "EMERGENCY ALERT",
            "badge_color": DANGER,
        },
        "live_tracking_share": {
            "accent": SECONDARY,
            "icon": "📍",
            "badge": "LIVE TRACKING",
            "badge_color": SECONDARY,
        },
        "route_deviation": {
            "accent": WARNING,
            "icon": "⚠️",
            "badge": "SAFETY ALERT",
            "badge_color": WARNING,
        },
        "ride_cancelled": {
            "accent": TEXT_MUTED,
            "icon": "🚫",
            "badge": "RIDE CANCELLED",
            "badge_color": DANGER,
        },
        "system_verification": {
            "accent": SUCCESS,
            "icon": "🔑",
            "badge": "SYSTEM",
            "badge_color": SUCCESS,
        },
    }

    meta = template_meta.get(template_name, {
        "accent": PRIMARY,
        "icon": "📧",
        "badge": "NOTIFICATION",
        "badge_color": PRIMARY,
    })

    # Convert plain-text body to HTML paragraphs / lines
    html_lines = []
    for line in body_text.strip().split("\n"):
        stripped = line.strip()
        if not stripped:
            html_lines.append("<br>")
        elif stripped.startswith("Verification Code:") or "OTP" in stripped:
            # Highlight OTP line specially
            code = stripped.split(":", 1)[-1].strip()
            html_lines.append(f"""
            <div style="background:#EEF2FF;border:2px dashed {PRIMARY};border-radius:12px;
                        padding:16px;text-align:center;margin:16px 0;">
              <span style="font-size:11px;color:{TEXT_MUTED};font-weight:600;
                           text-transform:uppercase;letter-spacing:1px;display:block;
                           margin-bottom:4px;">Your Verification Code</span>
              <span style="font-size:32px;font-weight:900;color:{PRIMARY};
                           letter-spacing:8px;font-family:monospace;">{code}</span>
              <span style="font-size:11px;color:{TEXT_MUTED};display:block;
                           margin-top:6px;">Share this with your driver to start the ride</span>
            </div>""")
        elif stripped.startswith("Tracking Link:") or stripped.startswith("Live Tracking Link:"):
            link = stripped.split(":", 1)[-1].strip()
            # Handle cases where link might include "http:" portion
            if not link.startswith("http"):
                link = "http:" + link
            html_lines.append(f"""
            <div style="text-align:center;margin:16px 0;">
              <a href="{link}" style="background:{SECONDARY};color:white;padding:12px 28px;
                 border-radius:8px;font-weight:700;text-decoration:none;font-size:14px;
                 display:inline-block;">🗺️ Open Live Tracking</a>
              <div style="margin-top:8px;font-size:11px;color:{TEXT_MUTED};">{link}</div>
            </div>""")
        elif stripped.startswith("  ") or stripped.startswith("Ride Details"):
            html_lines.append(f'<p style="margin:4px 0 0 0;font-size:14px;color:{TEXT_DARK};padding-left:4px;">{stripped}</p>')
        elif "EMERGENCY" in stripped.upper() or "SOS" in stripped.upper():
            html_lines.append(f"""
            <div style="background:#FEF2F2;border-left:4px solid {DANGER};padding:12px 16px;
                        border-radius:4px;margin:8px 0;">
              <p style="margin:0;font-size:14px;font-weight:700;color:{DANGER};">{stripped}</p>
            </div>""")
        else:
            html_lines.append(f'<p style="margin:8px 0;font-size:14px;color:{TEXT_DARK};line-height:1.7;">{stripped}</p>')

    body_html = "\n".join(html_lines)

    # SOS gets a special red header bar
    header_extra = ""
    if template_name == "sos_alert":
        header_extra = f"""
        <div style="background:{DANGER};color:white;text-align:center;padding:10px;
                    font-size:13px;font-weight:700;letter-spacing:1px;">
          ⚠️ EMERGENCY — IMMEDIATE ATTENTION REQUIRED ⚠️
        </div>"""

    return f"""<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>SmartMove AI Notification</title>
</head>
<body style="margin:0;padding:0;background:{BG};font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;">
  {header_extra}
  <table width="100%" cellpadding="0" cellspacing="0" style="background:{BG};padding:32px 16px;">
    <tr>
      <td align="center">
        <table width="600" cellpadding="0" cellspacing="0" style="max-width:600px;width:100%;">

          <!-- Logo Header -->
          <tr>
            <td style="padding-bottom:24px;text-align:center;">
              <div style="display:inline-block;background:linear-gradient(135deg,{PRIMARY},{SECONDARY});
                          padding:10px 24px;border-radius:12px;">
                <span style="color:white;font-size:20px;font-weight:900;letter-spacing:-0.5px;">
                  ⚡ SmartMove AI
                </span>
              </div>
            </td>
          </tr>

          <!-- Card -->
          <tr>
            <td>
              <div style="background:{CARD_BG};border-radius:16px;border:1px solid {BORDER};
                          overflow:hidden;box-shadow:0 4px 24px rgba(0,0,0,0.06);">

                <!-- Card Header -->
                <div style="background:linear-gradient(135deg,{meta['accent']}15,{meta['accent']}05);
                            border-bottom:1px solid {BORDER};padding:28px 32px;">
                  <div style="font-size:36px;margin-bottom:8px;">{meta['icon']}</div>
                  <span style="display:inline-block;background:{meta['badge_color']};color:white;
                               font-size:10px;font-weight:700;letter-spacing:2px;padding:3px 10px;
                               border-radius:100px;text-transform:uppercase;margin-bottom:10px;">
                    {meta['badge']}
                  </span>
                </div>

                <!-- Card Body -->
                <div style="padding:32px;">
                  {body_html}
                </div>

                <!-- Divider -->
                <div style="height:1px;background:{BORDER};margin:0 32px;"></div>

                <!-- Footer -->
                <div style="padding:24px 32px;background:#F8FAFC;">
                  <p style="margin:0 0 8px 0;font-size:12px;color:{TEXT_MUTED};line-height:1.6;">
                    This is an automated notification from <strong>SmartMove AI</strong>.
                    Please do not reply to this email.
                  </p>
                  <div style="display:flex;gap:16px;margin-top:12px;">
                    <span style="font-size:11px;color:{PRIMARY};font-weight:600;">smartmove.ai</span>
                    <span style="font-size:11px;color:{TEXT_MUTED};">|</span>
                    <span style="font-size:11px;color:{TEXT_MUTED};">Safety-First Transportation</span>
                  </div>
                </div>

              </div>
            </td>
          </tr>

          <!-- Bottom note -->
          <tr>
            <td style="padding-top:20px;text-align:center;">
              <p style="margin:0;font-size:11px;color:{TEXT_MUTED};">
                © {datetime.now().year} SmartMove AI. All rights reserved.
              </p>
            </td>
          </tr>

        </table>
      </td>
    </tr>
  </table>
</body>
</html>"""


# ─── Core Send Function ─────────────────────────────────────────────────────
def _do_send_brevo(recipient_email: str, subject: str, html_content: str):
    """Internal function that performs the actual Brevo API call. Runs in a background thread."""
    if not BREVO_API_KEY:
        print(f"[EmailService] No BREVO_API_KEY - email to {recipient_email} skipped (logged only).")
        return
    try:
        url = "https://api.brevo.com/v3/smtp/email"
        headers = {
            "accept": "application/json",
            "api-key": BREVO_API_KEY,
            "content-type": "application/json"
        }
        payload = {
            "sender": {
                "name": BREVO_SENDER_NAME,
                "email": BREVO_SENDER_EMAIL
            },
            "to": [{
                "email": recipient_email,
                "name": recipient_email.split("@")[0].capitalize()
            }],
            "subject": subject,
            "htmlContent": html_content
        }
        with httpx.Client(timeout=10.0) as client:
            response = client.post(url, json=payload, headers=headers)
            if response.status_code in [200, 201, 202]:
                print(f"[EmailService] [OK] Sent via Brevo -> {recipient_email} | Subject: {subject}")
            else:
                print(f"[EmailService] [WARN] Brevo returned {response.status_code}: {response.text[:200]}")
    except Exception as e:
        print(f"[EmailService] [ERROR] Exception sending to {recipient_email}: {e}")


def send_system_email(recipient_email: str, subject: str, body: str, template_name: str):
    """
    Send a branded SmartMove AI email.
    - Always logs to email_logs.txt immediately (synchronous).
    - Fires Brevo API call in a background thread (non-blocking).
    """
    # 1. Always log to file first (synchronous, instant)
    log_entry = (
        f"========================================================================\n"
        f"TIMESTAMP: {datetime.now().isoformat()}\n"
        f"TEMPLATE: {template_name}\n"
        f"RECIPIENT: {recipient_email}\n"
        f"SUBJECT: {subject}\n"
        f"------------------------------------------------------------------------\n"
        f"{body}\n"
        f"========================================================================\n\n"
    )
    try:
        with open(EMAIL_LOG_FILE, "a", encoding="utf-8") as f:
            f.write(log_entry)
    except Exception as e:
        print(f"[EmailService] Failed to write email log: {e}")

    # 2. Build HTML content
    html_content = _build_html_email(template_name, body)

    # 3. Fire and forget in background thread
    thread = threading.Thread(
        target=_do_send_brevo,
        args=(recipient_email, subject, html_content),
        daemon=True
    )
    thread.start()
    print(f"[EmailService] [QUEUED] Email -> {recipient_email} | Template: {template_name}")
