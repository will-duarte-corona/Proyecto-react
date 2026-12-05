from django.urls import path

from .views import (
    AceptarFaltaView,
    DesbloquearUsuarioView,
    EliminarFaltaView,
    FaltasView,
    LoginView,
    ListaCompraView,
    LogoutView,
    MiUsuarioView,
    PrimerAccesoView,
    PushPublicKeyView,
    PushSubscriptionView,
    ProductoCompraView,
    RechazarFaltaView,
    UsuariosDisponiblesView,
    UsuariosBloqueadosView,
)

urlpatterns = [
    path("auth/usuarios/", UsuariosDisponiblesView.as_view(), name="usuarios-disponibles"),
    path("auth/primer-acceso/", PrimerAccesoView.as_view(), name="primer-acceso"),
    path("auth/login/", LoginView.as_view(), name="login"),
    path("auth/me/", MiUsuarioView.as_view(), name="mi-usuario"),
    path("auth/logout/", LogoutView.as_view(), name="logout"),
    path("push/public-key/", PushPublicKeyView.as_view(), name="push-public-key"),
    path("push/subscription/", PushSubscriptionView.as_view(), name="push-subscription"),
    path("lista-compra/", ListaCompraView.as_view(), name="lista-compra"),
    path("lista-compra/<int:producto_id>/", ProductoCompraView.as_view(), name="eliminar-producto-compra"),
    path("admin/usuarios-bloqueados/", UsuariosBloqueadosView.as_view(), name="usuarios-bloqueados"),
    path("admin/usuarios/<str:username>/desbloquear/", DesbloquearUsuarioView.as_view(), name="desbloquear-usuario"),
    path("faltas/", FaltasView.as_view(), name="faltas"),
    path("faltas/<uuid:falta_id>/", EliminarFaltaView.as_view(), name="eliminar-falta"),
    path("faltas/<uuid:falta_id>/aceptar/", AceptarFaltaView.as_view(), name="aceptar-falta"),
    path("faltas/<uuid:falta_id>/rechazar/", RechazarFaltaView.as_view(), name="rechazar-falta"),
]
