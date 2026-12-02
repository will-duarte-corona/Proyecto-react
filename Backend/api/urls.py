from django.urls import path

from .views import (
    AceptarFaltaView,
    DesbloquearUsuarioView,
    FaltasView,
    LoginView,
    LogoutView,
    MiUsuarioView,
    PrimerAccesoView,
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
    path("admin/usuarios-bloqueados/", UsuariosBloqueadosView.as_view(), name="usuarios-bloqueados"),
    path("admin/usuarios/<str:username>/desbloquear/", DesbloquearUsuarioView.as_view(), name="desbloquear-usuario"),
    path("faltas/", FaltasView.as_view(), name="faltas"),
    path("faltas/<uuid:falta_id>/aceptar/", AceptarFaltaView.as_view(), name="aceptar-falta"),
    path("faltas/<uuid:falta_id>/rechazar/", RechazarFaltaView.as_view(), name="rechazar-falta"),
]
