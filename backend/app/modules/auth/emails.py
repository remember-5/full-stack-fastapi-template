from app.core.config import settings
from app.core.email import render_email_template, send_email


def send_reset_password_email(email: str, token: str) -> None:
    link = f"{settings.FRONTEND_HOST.rstrip('/')}/reset-password?token={token}"
    html_content = render_email_template(
        template_name="reset_password.html",
        context={
            "project_name": settings.PROJECT_NAME,
            "username": email,
            "valid_hours": settings.EMAIL_RESET_TOKEN_EXPIRE_HOURS,
            "link": link,
        },
    )
    send_email(
        email_to=email,
        subject=f"{settings.PROJECT_NAME} - Password recovery for user {email}",
        html_content=html_content,
    )
