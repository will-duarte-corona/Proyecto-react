from django.contrib import admin
from django.http import FileResponse, Http404, JsonResponse
from django.conf import settings
from django.urls import include, path, re_path


def frontend_app(_request):
    index = settings.FRONTEND_DIST_DIR / "index.html"
    if not index.is_file():
        raise Http404("No se encontró la aplicación web.")
    return FileResponse(index.open("rb"), content_type="text/html; charset=utf-8")


def health_check(_request):
    return JsonResponse({"status": "ok"})

urlpatterns = [
    path("admin/", admin.site.urls),
    path("api/", include("api.urls")),
    path("healthz/", health_check),
    re_path(r"^(?!api/|admin/|static/).*$", frontend_app),
]
