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


def frontend_asset(_request, filename, content_type):
    asset = settings.FRONTEND_DIST_DIR / filename
    if not asset.is_file():
        raise Http404("No se encontró el recurso de la aplicación.")
    return FileResponse(asset.open("rb"), content_type=content_type)

urlpatterns = [
    path("admin/", admin.site.urls),
    path("api/", include("api.urls")),
    path("healthz/", health_check),
    path("service-worker.js", lambda request: frontend_asset(request, "service-worker.js", "application/javascript; charset=utf-8")),
    path("manifest.webmanifest", lambda request: frontend_asset(request, "manifest.webmanifest", "application/manifest+json; charset=utf-8")),
    path("favicon.svg", lambda request: frontend_asset(request, "favicon.svg", "image/svg+xml")),
    re_path(r"^(?!api/|admin/|static/).*$", frontend_app),
]
