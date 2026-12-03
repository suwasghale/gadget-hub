"""
Create two ready-to-use accounts for local testing and demos:

    customer  demo_customer / DemoPass#2026   (verified email, normal user)
    staff     demo_admin    / DemoAdmin#2026  (staff: frontend /admin and Django admin)

    python manage.py create_demo_accounts

Never run this against a production database.
"""
from django.conf import settings
from django.contrib.auth import get_user_model
from django.core.management.base import BaseCommand, CommandError

ACCOUNTS = [
    {
        "username": "demo_customer",
        "email": "customer@gadgethub.test",
        "password": "DemoPass#2026",
        "first_name": "Demo",
        "last_name": "Customer",
        "role": "USER",
    },
    {
        "username": "demo_admin",
        "email": "admin@gadgethub.test",
        "password": "DemoAdmin#2026",
        "first_name": "Shop",
        "last_name": "Admin",
        "role": "SUPERADMIN",
    },
]


class Command(BaseCommand):
    help = "Create a demo customer and a demo staff account (local development only)."

    def handle(self, *args, **options):
        if not settings.DEBUG:
            raise CommandError("Refusing to create demo accounts when DEBUG is off.")
        User = get_user_model()
        for data in ACCOUNTS:
            data = dict(data)
            password = data.pop("password")
            user, created = User.objects.update_or_create(
                username=data["username"],
                defaults={**data, "is_email_verified": True, "is_active": True},
            )
            user.set_password(password)
            user.failed_login_attempts = 0
            user.is_locked = False
            user.save()
            self.stdout.write(f"{'Created' if created else 'Updated'} {user.username} ({user.role})")
