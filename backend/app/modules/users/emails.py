from app.core.config import settings
from app.core.email import render_email_template, send_email


def send_new_account_email(email_to: str, username: str) -> None:
    if not settings.emails_enabled:
        return

    html_content = render_email_template(
        template_name="new_account.html",
        context={
            "project_name": settings.PROJECT_NAME,
            "username": username,
            "link": f"{settings.FRONTEND_HOST.rstrip('/')}/recover-password",
        },
    )
    send_email(
        email_to=email_to,
        subject=f"{settings.PROJECT_NAME} - New account for user {username}",
        html_content=html_content,
    )
