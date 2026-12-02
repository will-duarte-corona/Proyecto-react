from django.core.management.base import BaseCommand, CommandError

from api.models import IntentosAcceso
from api.serializers import USUARIOS_PERMITIDOS


class Command(BaseCommand):
    help = "Desbloquea un usuario como vía de recuperación administrativa."

    def add_arguments(self, parser):
        parser.add_argument("usuario")

    def handle(self, *args, **options):
        nombre = next(
            (permitido for permitido in USUARIOS_PERMITIDOS
             if permitido.casefold() == options["usuario"].strip().casefold()),
            None,
        )
        if not nombre:
            raise CommandError("El usuario no está autorizado.")
        actualizados = IntentosAcceso.objects.filter(usuario=nombre).update(
            intentos_fallidos=0,
            bloqueado=False,
        )
        if not actualizados:
            raise CommandError(f"{nombre} no tiene intentos registrados.")
        self.stdout.write(self.style.SUCCESS(f"{nombre} ya puede iniciar sesión."))
