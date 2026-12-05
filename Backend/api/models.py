from django.db import models
from django.conf import settings


class IntentosAcceso(models.Model):
    usuario = models.CharField(max_length=150, unique=True)
    intentos_fallidos = models.PositiveSmallIntegerField(default=0)
    bloqueado = models.BooleanField(default=False)
    actualizado_en = models.DateTimeField(auto_now=True)

    def __str__(self):
        return self.usuario


class PushSubscription(models.Model):
    usuario = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="push_subscriptions")
    endpoint = models.URLField(max_length=2048, unique=True)
    p256dh = models.CharField(max_length=255)
    auth = models.CharField(max_length=255)
    creado_en = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return f"Notificaciones de {self.usuario.username}"


class ProductoCompra(models.Model):
    nombre = models.CharField(max_length=160)
    creado_por = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE)
    creado_en = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["creado_en", "id"]

    def __str__(self):
        return self.nombre
