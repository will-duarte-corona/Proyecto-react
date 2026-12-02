FROM node:22-alpine AS frontend-build

WORKDIR /app/frontend
COPY frontend/package.json frontend/package-lock.json ./
RUN npm ci
COPY frontend/ ./
RUN npm run build

FROM python:3.13-slim

ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1 \
    PYTHONPATH=/app/Backend \
    DJANGO_SETTINGS_MODULE=config.settings \
    DJANGO_DEBUG=False \
    APP_DATA_DIR=/data

WORKDIR /app
COPY Backend/requirements.txt /app/Backend/requirements.txt
RUN pip install --no-cache-dir -r /app/Backend/requirements.txt
COPY Backend/ /app/Backend/
COPY --from=frontend-build /app/frontend/dist/ /app/Backend/frontend_dist/

WORKDIR /app/Backend
RUN DJANGO_SECRET_KEY=build-only-key DJANGO_ALLOWED_HOSTS=localhost python manage.py collectstatic --noinput

EXPOSE 8000
CMD ["sh", "-c", "set -eu; : \"${DJANGO_SECRET_KEY:?Define DJANGO_SECRET_KEY en Railway}\"; mkdir -p \"$APP_DATA_DIR\"; python manage.py migrate --noinput; python manage.py ensure_admin; exec gunicorn config.wsgi:application --bind 0.0.0.0:${PORT:-8000} --workers 1 --threads 4 --timeout 120"]
