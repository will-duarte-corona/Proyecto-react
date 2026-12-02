import os

from django.contrib.auth import get_user_model
from django.core.management.base import BaseCommand, CommandError


class Command(BaseCommand):
    help = "Crea la cuenta superadministradora admin si todavía no existe."

    def handle(self, *args, **options):
        User = get_user_model()
        admin = User.objects.filter(username__iexact="admin").first()
        if admin is None:
            password = os.environ.get("ADMIN_INITIAL_PASSWORD", "")
            if len(password) < 8:
                raise CommandError(
                    "Define ADMIN_INITIAL_PASSWORD con al menos 8 caracteres para crear admin."
                )
            admin = User(username="admin")
            admin.set_password(password)
            admin.is_staff = True
            admin.is_superuser = True
            admin.save()
            self.stdout.write(self.style.SUCCESS("Cuenta admin creada."))
            return

        cambios = []
        if not admin.is_staff:
            admin.is_staff = True
            cambios.append("is_staff")
        if not admin.is_superuser:
            admin.is_superuser = True
            cambios.append("is_superuser")
        if not admin.is_active:
            admin.is_active = True
            cambios.append("is_active")
        if cambios:
            admin.save(update_fields=cambios)
        self.stdout.write(self.style.SUCCESS("Cuenta admin comprobada."))
