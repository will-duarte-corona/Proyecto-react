from uuid import uuid4

from django.conf import settings
from django.contrib.auth import authenticate, get_user_model
from django.utils import timezone
from rest_framework import status
from rest_framework.authtoken.models import Token
from rest_framework.exceptions import APIException, AuthenticationFailed, PermissionDenied, ValidationError
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from .models import IntentosAcceso, ProductoCompra, PushSubscription
from .serializers import CrearContrasenaSerializer, CrearFaltaSerializer, CredencialesSerializer, ProductoCompraSerializer, PushEndpointSerializer, PushSubscriptionSerializer, USUARIOS_PERMITIDOS
from .storage import ArchivoFaltasError, actualizar_falta, agregar_falta, eliminar_falta_pendiente, listar_faltas, registrar_rechazo

User = get_user_model()


class ErrorArchivoAPI(APIException):
    status_code = status.HTTP_500_INTERNAL_SERVER_ERROR
    default_detail = "No se pudo acceder al archivo de faltas."
    default_code = "error_archivo_faltas"


class CuentaBloqueada(APIException):
    status_code = status.HTTP_423_LOCKED
    default_detail = "La cuenta está bloqueada. Pide a admin que la desbloquee."
    default_code = "cuenta_bloqueada"


def _nombre_permitido(nombre):
    if not isinstance(nombre, str):
        return None
    return next((usuario for usuario in USUARIOS_PERMITIDOS if usuario.casefold() == nombre.strip().casefold()), None)


def _respuesta_sesion(usuario, codigo=status.HTTP_200_OK):
    token, _ = Token.objects.get_or_create(user=usuario)
    return Response({"token": token.key, "usuario": usuario.username}, status=codigo)


class UsuariosDisponiblesView(APIView):
    permission_classes = [AllowAny]
    authentication_classes = []

    def get(self, request):
        configurados = {
            nombre.casefold()
            for nombre in User.objects.filter(is_active=True, username__in=USUARIOS_PERMITIDOS)
            .values_list("username", flat=True)
        }
        return Response([
            {"username": nombre, "configurado": nombre.casefold() in configurados}
            for nombre in USUARIOS_PERMITIDOS
        ])


class PrimerAccesoView(APIView):
    permission_classes = [AllowAny]
    authentication_classes = []

    def post(self, request):
        serializer = CrearContrasenaSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        nombre = _nombre_permitido(serializer.validated_data["username"])
        if not nombre:
            raise ValidationError({"username": "El usuario no está autorizado."})
        if nombre == "admin":
            raise ValidationError({"detail": "La cuenta admin se configura durante el despliegue."})
        usuarios_casa = [usuario for usuario in USUARIOS_PERMITIDOS if usuario != "admin"]
        configurados = set(
            User.objects.filter(is_active=True, username__in=usuarios_casa)
            .values_list("username", flat=True)
        )
        if all(usuario in configurados for usuario in usuarios_casa):
            raise ValidationError({"detail": "La configuración inicial ya se ha completado."})
        if User.objects.filter(username__iexact=nombre).exists():
            return Response(
                {"detail": "Este usuario ya tiene una contraseña. Inicia sesión."},
                status=status.HTTP_409_CONFLICT,
            )

        usuario = User(username=nombre)
        usuario.set_password(serializer.validated_data["password"])
        usuario.save()
        return _respuesta_sesion(usuario, status.HTTP_201_CREATED)


class LoginView(APIView):
    permission_classes = [AllowAny]
    authentication_classes = []

    def post(self, request):
        serializer = CredencialesSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        nombre = _nombre_permitido(serializer.validated_data["username"])
        if not nombre:
            raise AuthenticationFailed("El usuario o la contraseña no son correctos.")
        intentos, _ = IntentosAcceso.objects.get_or_create(usuario=nombre)
        if intentos.bloqueado:
            raise CuentaBloqueada()
        usuario = authenticate(
            request,
            username=nombre,
            password=serializer.validated_data["password"],
        )
        if usuario is None or not usuario.is_active:
            intentos.intentos_fallidos += 1
            if intentos.intentos_fallidos >= 4:
                intentos.intentos_fallidos = 4
                intentos.bloqueado = True
                intentos.save(update_fields=["intentos_fallidos", "bloqueado", "actualizado_en"])
                raise CuentaBloqueada()
            intentos.save(update_fields=["intentos_fallidos", "actualizado_en"])
            raise AuthenticationFailed("El usuario o la contraseña no son correctos.")
        intentos.intentos_fallidos = 0
        intentos.bloqueado = False
        intentos.save(update_fields=["intentos_fallidos", "bloqueado", "actualizado_en"])
        return _respuesta_sesion(usuario)


class MiUsuarioView(APIView):
    def get(self, request):
        return Response({"usuario": request.user.username})


class LogoutView(APIView):
    def post(self, request):
        if request.auth:
            request.auth.delete()
        return Response(status=status.HTTP_204_NO_CONTENT)


class PushPublicKeyView(APIView):
    permission_classes = [AllowAny]
    authentication_classes = []

    def get(self, request):
        if not settings.VAPID_PUBLIC_KEY or not settings.VAPID_PRIVATE_KEY:
            return Response({"detail": "Las notificaciones todavía no están configuradas."}, status=status.HTTP_503_SERVICE_UNAVAILABLE)
        return Response({"publicKey": settings.VAPID_PUBLIC_KEY})


class PushSubscriptionView(APIView):
    def post(self, request):
        serializer = PushSubscriptionSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        endpoint = serializer.validated_data["endpoint"]
        keys = serializer.validated_data["keys"]
        PushSubscription.objects.update_or_create(
            endpoint=endpoint,
            defaults={"usuario": request.user, "p256dh": keys["p256dh"], "auth": keys["auth"]},
        )
        return Response(status=status.HTTP_204_NO_CONTENT)

    def delete(self, request):
        serializer = PushEndpointSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        PushSubscription.objects.filter(
            usuario=request.user,
            endpoint=serializer.validated_data["endpoint"],
        ).delete()
        return Response(status=status.HTTP_204_NO_CONTENT)


class ListaCompraView(APIView):
    def get(self, request):
        productos = ProductoCompra.objects.select_related("creado_por").all()
        return Response([
            {"id": producto.id, "nombre": producto.nombre, "creadoPor": producto.creado_por.username}
            for producto in productos
        ])

    def post(self, request):
        serializer = ProductoCompraSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        producto = ProductoCompra.objects.create(
            nombre=serializer.validated_data["nombre"],
            creado_por=request.user,
        )
        return Response(
            {"id": producto.id, "nombre": producto.nombre, "creadoPor": request.user.username},
            status=status.HTTP_201_CREATED,
        )


class ProductoCompraView(APIView):
    def delete(self, request, producto_id):
        eliminado, _ = ProductoCompra.objects.filter(id=producto_id).delete()
        if not eliminado:
            return Response({"detail": "No se encontró el producto."}, status=status.HTTP_404_NOT_FOUND)
        return Response(status=status.HTTP_204_NO_CONTENT)


class FaltasView(APIView):
    def get(self, request):
        usuario = request.query_params.get("usuario")
        try:
            faltas = listar_faltas()
        except ArchivoFaltasError as error:
            raise ErrorArchivoAPI() from error
        if usuario:
            nombre = _nombre_permitido(usuario)
            if not nombre:
                raise ValidationError({"usuario": "El usuario no está autorizado."})
            faltas = [falta for falta in faltas if falta.get("usuario") == nombre]
        return Response(faltas)

    def post(self, request):
        serializer = CrearFaltaSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        nueva_falta = {
            "id": str(uuid4()),
            "usuario": serializer.validated_data["usuario"],
            "concepto": serializer.validated_data["concepto"],
            "foto": serializer.validated_data.get("foto"),
            "creadaPor": request.user.username,
            "aceptadaPor": [request.user.username],
            "rechazadaPor": [],
            "estado": "pendiente",
            "creadaEn": timezone.now().isoformat(),
        }
        try:
            falta = agregar_falta(nueva_falta)
        except ArchivoFaltasError as error:
            raise ErrorArchivoAPI() from error
        try:
            from .push import enviar_aviso_falta

            enviar_aviso_falta(falta)
        except Exception:
            import logging

            logging.getLogger(__name__).exception("No se pudieron enviar las notificaciones push de la falta.")
        return Response(falta, status=status.HTTP_201_CREATED)


class EliminarFaltaView(APIView):
    def delete(self, request, falta_id):
        try:
            resultado, _ = eliminar_falta_pendiente(falta_id, request.user.username)
        except ArchivoFaltasError as error:
            raise ErrorArchivoAPI() from error
        if resultado == "no_encontrada":
            return Response({"detail": "No se encontró la falta."}, status=status.HTTP_404_NOT_FOUND)
        if resultado == "no_autorizada":
            raise PermissionDenied("Solo quien creó esta falta puede eliminarla.")
        if resultado == "no_pendiente":
            raise ValidationError({"detail": "Ya no se puede eliminar una falta confirmada o rechazada."})
        return Response(status=status.HTTP_204_NO_CONTENT)


class AceptarFaltaView(APIView):
    def post(self, request, falta_id):
        def aceptar(falta):
            if falta.get("estado") != "pendiente":
                raise ValidationError({"detail": "La falta ya no está pendiente."})
            if request.user.username in (falta.get("rechazadaPor") or []):
                raise ValidationError({"detail": "Ya has rechazado esta falta."})
            aceptadas = falta.get("aceptadaPor") or [falta.get("creadaPor")]
            if request.user.username not in aceptadas:
                aceptadas = [*aceptadas, request.user.username]
            falta["aceptadaPor"] = aceptadas
            if len(set(aceptadas)) >= 2:
                falta["estado"] = "confirmada"
            return falta

        try:
            falta = actualizar_falta(falta_id, aceptar)
        except ArchivoFaltasError as error:
            raise ErrorArchivoAPI() from error
        if falta is None:
            return Response({"detail": "No se encontró la falta."}, status=status.HTTP_404_NOT_FOUND)
        return Response(falta)


class RechazarFaltaView(APIView):
    def post(self, request, falta_id):
        try:
            resultado, falta = registrar_rechazo(falta_id, request.user.username)
        except ArchivoFaltasError as error:
            raise ErrorArchivoAPI() from error
        if resultado == "no_encontrada":
            return Response({"detail": "No se encontró la falta."}, status=status.HTTP_404_NOT_FOUND)
        if resultado == "ya_rechazada":
            raise ValidationError({"detail": "Ya has rechazado esta falta."})
        if resultado == "ya_aceptada":
            raise ValidationError({"detail": "Ya has aceptado esta falta."})
        if resultado == "no_pendiente":
            raise ValidationError({"detail": "La falta ya no está pendiente."})
        if resultado == "eliminada":
            return Response({"id": falta["id"], "eliminada": True, "rechazadaPor": falta["rechazadaPor"]})
        return Response(falta)


class UsuariosBloqueadosView(APIView):
    def get(self, request):
        if not request.user.is_superuser:
            raise PermissionDenied("Solo admin puede gestionar los bloqueos.")
        bloqueados = IntentosAcceso.objects.filter(bloqueado=True).order_by("usuario")
        return Response([
            {"usuario": intento.usuario, "intentos": intento.intentos_fallidos}
            for intento in bloqueados
        ])


class DesbloquearUsuarioView(APIView):
    def post(self, request, username):
        if not request.user.is_superuser:
            raise PermissionDenied("Solo admin puede gestionar los bloqueos.")
        nombre = _nombre_permitido(username)
        if not nombre:
            raise ValidationError({"usuario": "El usuario no está autorizado."})
        actualizados = IntentosAcceso.objects.filter(usuario=nombre, bloqueado=True).update(
            intentos_fallidos=0,
            bloqueado=False,
        )
        if not actualizados:
            return Response({"detail": "El usuario no está bloqueado."}, status=status.HTTP_404_NOT_FOUND)
        return Response({"usuario": nombre, "desbloqueado": True})
