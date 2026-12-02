from django.db import models


class IntentosAcceso(models.Model):
    usuario = models.CharField(max_length=150, unique=True)
    intentos_fallidos = models.PositiveSmallIntegerField(default=0)
    bloqueado = models.BooleanField(default=False)
    actualizado_en = models.DateTimeField(auto_now=True)

    def __str__(self):
        return self.usuario
