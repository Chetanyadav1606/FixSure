import html
import logging
import smtplib
import ssl
from email.message import EmailMessage
from typing import Optional

from app.config import settings

logger = logging.getLogger("fixsure.email")


class EmailDeliveryError(Exception):
    """Raised when required transactional email delivery (e.g. OTP) fails."""


def is_smtp_configured() -> bool:
    return bool(
        settings.smtp_host.strip()
        and settings.smtp_user.strip()
        and settings.smtp_pass.strip()
    )


def _wrap_html(title: str, preheader: str, body_html: str) -> str:
    safe_title = html.escape(title)
    safe_preheader = html.escape(preheader)
    return f"""<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>{safe_title}</title>
</head>
<body style="margin:0;padding:0;background-color:#F9F8F6;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#0B1F3A;">
  <div style="display:none;max-height:0;overflow:hidden;opacity:0;">{safe_preheader}</div>
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background-color:#F9F8F6;padding:32px 16px;">
    <tr>
      <td align="center">
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:600px;background-color:#FFFFFF;border-radius:20px;overflow:hidden;border:1px solid #E5E0D5;box-shadow:0 12px 32px rgba(11,31,58,0.08);">
          <tr>
            <td style="background:linear-gradient(135deg,#0B1F3A 0%,#163E7A 100%);padding:28px 32px;text-align:left;">
              <div style="font-size:24px;font-weight:800;letter-spacing:0.04em;color:#FFFFFF;">
                Fix<span style="color:#C59B43;">Sure</span>
              </div>
              <div style="margin-top:4px;font-size:10px;font-weight:700;letter-spacing:0.24em;color:#C59B43;">
                YOUR RELIABLE FIX
              </div>
            </td>
          </tr>
          <tr>
            <td style="padding:32px;">
              {body_html}
            </td>
          </tr>
          <tr>
            <td style="background-color:#F9F8F6;padding:20px 32px;border-top:1px solid #EAE5DC;font-size:12px;line-height:1.6;color:#526071;">
              <strong style="color:#0B1F3A;">FixSure Doorstep Device Care</strong><br />
              Support: <a href="tel:+919152613559" style="color:#163E7A;text-decoration:none;font-weight:600;">+91 9152613559</a>
              &nbsp;·&nbsp;
              <a href="mailto:support@fixsure.in" style="color:#163E7A;text-decoration:none;">support@fixsure.in</a><br />
              <span style="font-size:11px;color:#7B8794;">If you did not initiate this request, you can safely ignore this email or contact FixSure support.</span>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>"""


def send_email(
    *,
    to_email: str,
    subject: str,
    html_body: str,
    text_body: str,
    strict: bool = True,
) -> bool:
    """Send an email over encrypted Gmail SMTP (STARTTLS on 587 or SSL on 465)."""
    if not is_smtp_configured():
        msg = "Email service is not configured. Set SMTP_USER and SMTP_PASS in backend/.env."
        logger.warning(msg)
        if strict:
            raise EmailDeliveryError(msg)
        return False

    from_email = (settings.smtp_from_email or settings.smtp_user).strip()
    from_name = (settings.smtp_from_name or "FixSure").strip()

    message = EmailMessage()
    message["Subject"] = subject
    message["From"] = f"{from_name} <{from_email}>"
    message["To"] = to_email
    message.set_content(text_body)
    message.add_alternative(html_body, subtype="html")

    context = ssl.create_default_context()
    try:
        if settings.smtp_secure:
            with smtplib.SMTP_SSL(settings.smtp_host, settings.smtp_port, timeout=15, context=context) as server:
                server.login(settings.smtp_user.strip(), settings.smtp_pass.strip())
                server.send_message(message)
        else:
            with smtplib.SMTP(settings.smtp_host, settings.smtp_port, timeout=15) as server:
                server.ehlo()
                server.starttls(context=context)
                server.ehlo()
                server.login(settings.smtp_user.strip(), settings.smtp_pass.strip())
                server.send_message(message)
        return True
    except smtplib.SMTPAuthenticationError as exc:
        logger.error("SMTP authentication failed for configured user.")
        if strict:
            raise EmailDeliveryError("SMTP authentication failed. Verify SMTP_USER and Google App Password.") from exc
        return False
    except Exception as exc:
        logger.error("SMTP delivery error: %s", type(exc).__name__)
        if strict:
            raise EmailDeliveryError("Unable to send email right now. Please try again shortly.") from exc
        return False


def send_signup_otp_email(to_email: str, name: str, otp_code: str) -> bool:
    safe_name = html.escape(name or "Customer")
    safe_otp = html.escape(otp_code)
    body = f"""
      <p style="margin:0 0 12px;font-size:15px;">Hi <strong>{safe_name}</strong>,</p>
      <p style="margin:0 0 20px;font-size:14px;line-height:1.6;color:#334E68;">
        Welcome to FixSure. Use the verification code below to verify your email address and activate your doorstep repair account.
      </p>
      <div style="margin:24px 0;padding:20px;border-radius:14px;background-color:#F9F8F6;border:1px solid #C59B43;text-align:center;">
        <div style="font-size:11px;font-weight:700;letter-spacing:0.18em;color:#8D6E23;text-transform:uppercase;">Email Verification Code</div>
        <div style="margin-top:8px;font-family:'Courier New',monospace;font-size:32px;font-weight:800;letter-spacing:0.28em;color:#0B1F3A;">{safe_otp}</div>
        <div style="margin-top:8px;font-size:12px;color:#526071;">Valid for <strong>5 minutes</strong>. Do not share this code with anyone.</div>
      </div>
    """
    return send_email(
        to_email=to_email,
        subject="Verify your FixSure email address",
        html_body=_wrap_html("Verify your FixSure account", f"Your FixSure verification code is {otp_code}", body),
        text_body=f"Hi {name or 'Customer'},\n\nYour FixSure email verification code is: {otp_code}\n\nThis code is valid for 5 minutes.\n\nFixSure — YOUR RELIABLE FIX",
        strict=True,
    )


def send_welcome_email(to_email: str, name: str) -> bool:
    safe_name = html.escape(name or "Customer")
    body = f"""
      <p style="margin:0 0 12px;font-size:15px;">Hi <strong>{safe_name}</strong>,</p>
      <p style="margin:0 0 16px;font-size:14px;line-height:1.6;color:#334E68;">
        Your FixSure email is verified and your account is ready. You can now sign in to book doorstep repairs, save your devices and addresses, and track active warranties.
      </p>
      <div style="margin:20px 0;padding:16px 20px;border-radius:12px;background-color:#0B1F3A;color:#FFFFFF;font-size:13px;line-height:1.6;">
        <strong style="color:#C59B43;">What's included with FixSure:</strong><br />
        • Certified technicians at your doorstep<br />
        • Transparent upfront INR pricing &amp; Pay After Service<br />
        • Digital warranty certificates on completed repairs
      </div>
    """
    return send_email(
        to_email=to_email,
        subject="Welcome to FixSure — Your account is active",
        html_body=_wrap_html("Welcome to FixSure", "Your FixSure account is active.", body),
        text_body=f"Hi {name or 'Customer'},\n\nYour FixSure email is verified and your account is active.\n\nFixSure — YOUR RELIABLE FIX",
        strict=False,
    )


def send_password_reset_otp_email(to_email: str, name: str, otp_code: str) -> bool:
    safe_name = html.escape(name or "Customer")
    safe_otp = html.escape(otp_code)
    body = f"""
      <p style="margin:0 0 12px;font-size:15px;">Hi <strong>{safe_name}</strong>,</p>
      <p style="margin:0 0 20px;font-size:14px;line-height:1.6;color:#334E68;">
        We received a request to reset your FixSure account password. Enter the code below to set a new password.
      </p>
      <div style="margin:24px 0;padding:20px;border-radius:14px;background-color:#F9F8F6;border:1px solid #C59B43;text-align:center;">
        <div style="font-size:11px;font-weight:700;letter-spacing:0.18em;color:#8D6E23;text-transform:uppercase;">Password Reset Code</div>
        <div style="margin-top:8px;font-family:'Courier New',monospace;font-size:32px;font-weight:800;letter-spacing:0.28em;color:#0B1F3A;">{safe_otp}</div>
        <div style="margin-top:8px;font-size:12px;color:#526071;">Valid for <strong>5 minutes</strong>. Single-use only.</div>
      </div>
    """
    return send_email(
        to_email=to_email,
        subject="FixSure password reset verification code",
        html_body=_wrap_html("FixSure Password Reset", f"Your FixSure password reset code is {otp_code}", body),
        text_body=f"Hi {name or 'Customer'},\n\nYour FixSure password reset code is: {otp_code}\n\nValid for 5 minutes.\n\nFixSure — YOUR RELIABLE FIX",
        strict=True,
    )


def send_password_changed_email(to_email: str, name: str) -> bool:
    safe_name = html.escape(name or "Customer")
    body = f"""
      <p style="margin:0 0 12px;font-size:15px;">Hi <strong>{safe_name}</strong>,</p>
      <p style="margin:0 0 16px;font-size:14px;line-height:1.6;color:#334E68;">
        Your FixSure account password was just changed. For your security, all previous active sessions have been signed out.
      </p>
      <p style="margin:0;font-size:13px;color:#526071;">
        If you did not make this change, please contact FixSure support immediately at +91 9152613559.
      </p>
    """
    return send_email(
        to_email=to_email,
        subject="Security alert: Your FixSure password was changed",
        html_body=_wrap_html("FixSure Security Notification", "Your FixSure password was changed.", body),
        text_body=f"Hi {name or 'Customer'},\n\nYour FixSure account password was changed and previous sessions were signed out.\n\nFixSure — YOUR RELIABLE FIX",
        strict=False,
    )


def send_email_change_otp_email(to_email: str, name: str, otp_code: str) -> bool:
    safe_name = html.escape(name or "Customer")
    safe_otp = html.escape(otp_code)
    body = f"""
      <p style="margin:0 0 12px;font-size:15px;">Hi <strong>{safe_name}</strong>,</p>
      <p style="margin:0 0 20px;font-size:14px;line-height:1.6;color:#334E68;">
        Enter this verification code to confirm updating your FixSure account email address.
      </p>
      <div style="margin:24px 0;padding:20px;border-radius:14px;background-color:#F9F8F6;border:1px solid #C59B43;text-align:center;">
        <div style="font-size:11px;font-weight:700;letter-spacing:0.18em;color:#8D6E23;text-transform:uppercase;">Email Update Code</div>
        <div style="margin-top:8px;font-family:'Courier New',monospace;font-size:32px;font-weight:800;letter-spacing:0.28em;color:#0B1F3A;">{safe_otp}</div>
        <div style="margin-top:8px;font-size:12px;color:#526071;">Valid for <strong>5 minutes</strong>.</div>
      </div>
    """
    return send_email(
        to_email=to_email,
        subject="Verify your new FixSure email address",
        html_body=_wrap_html("Verify New Email", f"Your verification code is {otp_code}", body),
        text_body=f"Hi {name or 'Customer'},\n\nYour FixSure email update code is: {otp_code}\n\nValid for 5 minutes.",
        strict=True,
    )


def send_booking_confirmation_email(
    to_email: str,
    name: str,
    booking_code: str,
    device_name: str,
    repair_date: str,
    repair_time: str,
    total_inr: str,
    service_mode: str,
) -> bool:
    safe_name = html.escape(name or "Customer")
    body = f"""
      <p style="margin:0 0 12px;font-size:15px;">Hi <strong>{safe_name}</strong>,</p>
      <p style="margin:0 0 16px;font-size:14px;line-height:1.6;color:#334E68;">
        Your repair booking <strong>{html.escape(booking_code)}</strong> has been received.
      </p>
      <table role="presentation" width="100%" cellspacing="0" cellpadding="8" style="background:#F9F8F6;border-radius:12px;border:1px solid #E5E0D5;font-size:13px;">
        <tr><td style="color:#526071;">Booking Code</td><td style="font-weight:700;">{html.escape(booking_code)}</td></tr>
        <tr><td style="color:#526071;">Device</td><td style="font-weight:700;">{html.escape(device_name)}</td></tr>
        <tr><td style="color:#526071;">Schedule</td><td style="font-weight:700;">{html.escape(repair_date)} · {html.escape(repair_time)}</td></tr>
        <tr><td style="color:#526071;">Service Mode</td><td style="font-weight:700;text-transform:capitalize;">{html.escape(service_mode)}</td></tr>
        <tr><td style="color:#526071;">Total Payable</td><td style="font-weight:700;color:#0B1F3A;">INR {html.escape(total_inr)}</td></tr>
      </table>
    """
    return send_email(
        to_email=to_email,
        subject=f"FixSure Booking Confirmed: {booking_code}",
        html_body=_wrap_html("Booking Confirmed", f"Booking {booking_code} confirmed for {device_name}", body),
        text_body=f"Hi {name or 'Customer'},\n\nBooking {booking_code} for {device_name} is confirmed for {repair_date} ({repair_time}). Total: INR {total_inr}.\n\nFixSure — YOUR RELIABLE FIX",
        strict=False,
    )


def send_appointment_confirmed_email(
    to_email: str,
    name: str,
    booking_code: str,
    device_name: str,
    repair_date: str,
    repair_time: str,
    technician_name: Optional[str] = None,
) -> bool:
    safe_name = html.escape(name or "Customer")
    tech_line = f"<br />Assigned Technician: <strong>{html.escape(technician_name)}</strong>" if technician_name else ""
    body = f"""
      <p style="margin:0 0 12px;font-size:15px;">Hi <strong>{safe_name}</strong>,</p>
      <p style="margin:0 0 16px;font-size:14px;line-height:1.6;color:#334E68;">
        Your repair appointment <strong>{html.escape(booking_code)}</strong> for <strong>{html.escape(device_name)}</strong> is confirmed for <strong>{html.escape(repair_date)} · {html.escape(repair_time)}</strong>.{tech_line}
      </p>
    """
    return send_email(
        to_email=to_email,
        subject=f"FixSure Appointment Confirmed: {booking_code}",
        html_body=_wrap_html("Appointment Confirmed", f"Appointment {booking_code} confirmed", body),
        text_body=f"Hi {name or 'Customer'},\n\nAppointment {booking_code} for {device_name} is confirmed for {repair_date} ({repair_time}).",
        strict=False,
    )


def send_repair_status_email(
    to_email: str,
    name: str,
    booking_code: str,
    device_name: str,
    new_status: str,
    notes: Optional[str] = None,
) -> bool:
    safe_name = html.escape(name or "Customer")
    pretty_status = html.escape(new_status.replace("_", " ").title())
    note_html = f"<p style=\"margin:12px 0 0;font-size:13px;color:#526071;\">Note: {html.escape(notes)}</p>" if notes else ""
    body = f"""
      <p style="margin:0 0 12px;font-size:15px;">Hi <strong>{safe_name}</strong>,</p>
      <p style="margin:0 0 12px;font-size:14px;line-height:1.6;color:#334E68;">
        Your repair <strong>{html.escape(booking_code)}</strong> ({html.escape(device_name)}) status has been updated to <strong style="color:#163E7A;">{pretty_status}</strong>.
      </p>
      {note_html}
    """
    return send_email(
        to_email=to_email,
        subject=f"FixSure Repair Update ({booking_code}): {new_status.replace('_', ' ').title()}",
        html_body=_wrap_html("Repair Status Update", f"Booking {booking_code}: {pretty_status}", body),
        text_body=f"Hi {name or 'Customer'},\n\nBooking {booking_code} ({device_name}) is now: {new_status.replace('_', ' ').title()}.",
        strict=False,
    )


def send_repair_completed_email(
    to_email: str,
    name: str,
    booking_code: str,
    device_name: str,
    total_inr: str,
) -> bool:
    safe_name = html.escape(name or "Customer")
    body = f"""
      <p style="margin:0 0 12px;font-size:15px;">Hi <strong>{safe_name}</strong>,</p>
      <p style="margin:0 0 16px;font-size:14px;line-height:1.6;color:#334E68;">
        Your repair <strong>{html.escape(booking_code)}</strong> for <strong>{html.escape(device_name)}</strong> is complete (Total: INR {html.escape(total_inr)}). Your digital warranty coverage is now active in your FixSure dashboard.
      </p>
    """
    return send_email(
        to_email=to_email,
        subject=f"FixSure Repair Completed: {booking_code}",
        html_body=_wrap_html("Repair Completed", f"Repair {booking_code} completed", body),
        text_body=f"Hi {name or 'Customer'},\n\nYour repair {booking_code} for {device_name} is complete. Your warranty details are available in your FixSure dashboard.",
        strict=False,
    )


def send_booking_cancelled_email(
    to_email: str,
    name: str,
    booking_code: str,
    device_name: str,
    reason: Optional[str] = None,
) -> bool:
    safe_name = html.escape(name or "Customer")
    reason_line = f"<p style=\"margin:12px 0 0;font-size:13px;color:#526071;\">Reason: {html.escape(reason)}</p>" if reason else ""
    body = f"""
      <p style="margin:0 0 12px;font-size:15px;">Hi <strong>{safe_name}</strong>,</p>
      <p style="margin:0 0 12px;font-size:14px;line-height:1.6;color:#334E68;">
        Your repair booking <strong>{html.escape(booking_code)}</strong> for <strong>{html.escape(device_name)}</strong> has been cancelled.
      </p>
      {reason_line}
    """
    return send_email(
        to_email=to_email,
        subject=f"FixSure Booking Cancelled: {booking_code}",
        html_body=_wrap_html("Booking Cancelled", f"Booking {booking_code} cancelled", body),
        text_body=f"Hi {name or 'Customer'},\n\nYour booking {booking_code} for {device_name} has been cancelled.",
        strict=False,
    )



def send_suspicious_admin_login_email(
    to_email: str,
    event_summary: str,
    ip_address: Optional[str],
    user_agent: Optional[str],
) -> bool:
    body = f"""
      <p style="margin:0 0 12px;font-size:15px;"><strong>FixSure Security Alert</strong></p>
      <p style="margin:0 0 16px;font-size:14px;line-height:1.6;color:#334E68;">
        {html.escape(event_summary)}
      </p>
      <div style="padding:14px 16px;border-radius:12px;background:#F9F8F6;border:1px solid #E5E0D5;font-size:12px;color:#334E68;">
        <strong>IP Address:</strong> {html.escape(ip_address or 'Unknown')}<br />
        <strong>User-Agent:</strong> {html.escape((user_agent or 'Unknown')[:160])}
      </div>
    """
    return send_email(
        to_email=to_email,
        subject="Security Alert: FixSure Control Center Sign-In Activity",
        html_body=_wrap_html("Control Center Security Alert", event_summary, body),
        text_body=f"FixSure Security Alert\n\n{event_summary}\nIP: {ip_address or 'Unknown'}",
        strict=False,
    )


def send_enquiry_owner_notification_email(
    to_email: str,
    reference_code: str,
    customer_name: str,
    customer_email: str,
    enquiry_type: str,
    message: str,
    company_name: Optional[str] = None,
) -> bool:
    company_row = f"<tr><td style='color:#526071;'>Company</td><td style='font-weight:700;'>{html.escape(company_name)}</td></tr>" if company_name else ""
    body = f"""
      <p style="margin:0 0 12px;font-size:15px;">New Customer Enquiry Received (<strong>{html.escape(reference_code)}</strong>)</p>
      <table role="presentation" width="100%" cellspacing="0" cellpadding="8" style="background:#F9F8F6;border-radius:12px;border:1px solid #E5E0D5;font-size:13px;">
        <tr><td style="color:#526071;">Reference</td><td style="font-weight:700;">{html.escape(reference_code)}</td></tr>
        <tr><td style="color:#526071;">Name</td><td style="font-weight:700;">{html.escape(customer_name)}</td></tr>
        <tr><td style="color:#526071;">Email</td><td style="font-weight:700;">{html.escape(customer_email)}</td></tr>
        <tr><td style="color:#526071;">Type</td><td style="font-weight:700;">{html.escape(enquiry_type)}</td></tr>
        {company_row}
      </table>
      <p style="margin:16px 0 0;font-size:13px;line-height:1.6;color:#334E68;">{html.escape(message)}</p>
    """
    return send_email(
        to_email=to_email,
        subject=f"[FixSure Enquiry {reference_code}] {enquiry_type} — {customer_name}",
        html_body=_wrap_html("New FixSure Enquiry", f"New enquiry {reference_code} from {customer_name}", body),
        text_body=f"New Enquiry {reference_code}\nFrom: {customer_name} ({customer_email})\nType: {enquiry_type}\n\n{message}",
        strict=False,
    )


def send_enquiry_customer_ack_email(
    to_email: str,
    customer_name: str,
    reference_code: str,
    enquiry_type: str,
) -> bool:
    safe_name = html.escape(customer_name or "Customer")
    body = f"""
      <p style="margin:0 0 12px;font-size:15px;">Hi <strong>{safe_name}</strong>,</p>
      <p style="margin:0 0 16px;font-size:14px;line-height:1.6;color:#334E68;">
        Thank you for contacting FixSure. Your <strong>{html.escape(enquiry_type)}</strong> enquiry has been received under reference <strong>{html.escape(reference_code)}</strong>. Our team will review it and reply to you shortly.
      </p>
    """
    return send_email(
        to_email=to_email,
        subject=f"We received your FixSure enquiry ({reference_code})",
        html_body=_wrap_html("Enquiry Received", f"Reference {reference_code}", body),
        text_body=f"Hi {customer_name},\n\nThank you for contacting FixSure. Your enquiry reference is {reference_code}.\n\nFixSure — YOUR RELIABLE FIX",
        strict=False,
    )


def send_enquiry_reply_email(
    to_email: str,
    customer_name: str,
    reference_code: str,
    subject: str,
    reply_body: str,
) -> bool:
    safe_name = html.escape(customer_name or "Customer")
    safe_reply = html.escape(reply_body).replace("\n", "<br />")
    body = f"""
      <p style="margin:0 0 12px;font-size:15px;">Hi <strong>{safe_name}</strong>,</p>
      <p style="margin:0 0 8px;font-size:12px;color:#526071;">Regarding Enquiry Reference: <strong>{html.escape(reference_code)}</strong></p>
      <div style="margin:12px 0;padding:16px 20px;border-radius:12px;background:#F9F8F6;border-left:4px solid #C59B43;font-size:14px;line-height:1.65;color:#0B1F3A;">
        {safe_reply}
      </div>
    """
    return send_email(
        to_email=to_email,
        subject=subject,
        html_body=_wrap_html(subject, f"Reply to {reference_code}", body),
        text_body=f"Hi {customer_name},\n\nRegarding {reference_code}:\n\n{reply_body}\n\nFixSure — YOUR RELIABLE FIX",
        strict=True,
    )
