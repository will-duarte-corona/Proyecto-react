import json
import logging

from django.conf import settings
from pywebpush import WebPushException, webpush
from py_vapid import Vapid

from .models import PushSubscription

logger = logging.getLogger(__name__)


def enviar_aviso_falta(falta):
    private_key = settings.VAPID_PRIVATE_KEY
    if not private_key:
        logger.info("Notificaciones push omitidas: falta configurar VAPID_PRIVATE_KEY.")
        return
    if "-----BEGIN" in private_key:
        private_key = Vapid.from_pem(private_key.encode("utf-8"))

    payload = json.dumps({
        "title": "Nueva falta",
        "body": f"{falta['creadaPor']} ha añadido una falta de {falta['usuario']}: {falta['concepto']}",
        "url": "/",
    })

    for subscription in PushSubscription.objects.select_related("usuario").all():
        try:
            webpush(
                subscription_info={
                    "endpoint": subscription.endpoint,
                    "keys": {"p256dh": subscription.p256dh, "auth": subscription.auth},
                },
                data=payload,
                vapid_private_key=private_key,
                vapid_claims={"sub": settings.VAPID_CLAIMS_SUB},
                ttl=86400,
                timeout=5,
            )
        except WebPushException as error:
            response = getattr(error, "response", None)
            if response is not None and response.status_code in (404, 410):
                subscription.delete()
            else:
                logger.warning("No se pudo enviar un aviso push: %s", error)
