# Backend de ProyectoReact

Backend local con Django REST Framework. Las faltas (incluidas las fotos reducidas) se guardan en `data/faltas.json`. Django administra las cuentas y almacena las contraseñas usando sus hashes; nunca se envían ni guardan en el frontend.

## Preparar el entorno en Windows

Desde esta carpeta, en PowerShell:

```powershell
py -m venv .venv
.\.venv\Scripts\Activate.ps1
python -m pip install -r requirements.txt
python manage.py migrate
python manage.py runserver 127.0.0.1:8000
```

En otra terminal, desde `frontend`:

```powershell
npm run dev -- --host 0.0.0.0
```

Vite reenvía `/api` al servidor Django. Para entrar desde otro dispositivo, abre la dirección de red que Vite muestra en la terminal.

## Notificaciones push

Cada persona activa los avisos desde **Activar avisos** en su móvil. El navegador debe permitir las notificaciones y el sitio debe estar publicado con HTTPS (en desarrollo, `localhost` también funciona). En iPhone/iPad, primero añade la web a la pantalla de inicio y ábrela desde ese icono.

El servidor necesita un par de claves VAPID. Tras instalar `requirements.txt`, desde esta carpeta genera las claves una vez:

```powershell
.\.venv\Scripts\vapid.exe --gen
.\.venv\Scripts\vapid.exe --applicationServerKey
```

El segundo comando muestra la clave pública para `VAPID_PUBLIC_KEY`. Copia el contenido de `private_key.pem` en `VAPID_PRIVATE_KEY` y configura `VAPID_CLAIMS_SUB` con un correo de contacto en formato `mailto:correo@dominio.com`. En Railway, guarda estos valores como variables del servicio. No compartas ni subas la clave privada. Mantén el mismo par de claves para que los móviles ya suscritos sigan recibiendo avisos.

Para probarlas en local, define las tres variables en la misma terminal de PowerShell antes de iniciar `runserver`:

```powershell
$env:VAPID_PRIVATE_KEY = Get-Content .\private_key.pem -Raw
$env:VAPID_PUBLIC_KEY = & .\.venv\Scripts\vapid.exe --applicationServerKey
$env:VAPID_CLAIMS_SUB = "mailto:correo@dominio.com"
python manage.py runserver 127.0.0.1:8000
```

Cada móvil debe abrir la versión HTTPS desplegada. En desarrollo, las notificaciones funcionan en `localhost`; un teléfono no puede usar el servidor local de la computadora por HTTP normal.

## Primer acceso

Sergio, Paula y Will seleccionan su usuario y usan **Crear mi PIN por primera vez**. El PIN debe contener entre 1 y 6 números. Después podrán iniciar sesión con él. Las contraseñas creadas anteriormente siguen funcionando.

## Rutas principales

- `GET /api/auth/usuarios/`: nombres y estado de configuración.
- `POST /api/auth/primer-acceso/`: registrar la contraseña inicial.
- `POST /api/auth/login/`, `GET /api/auth/me/`, `POST /api/auth/logout/`.
- `GET /api/faltas/?usuario=Sergio`, `POST /api/faltas/`.
- `DELETE /api/faltas/<id>/`: quien creó la falta puede borrarla mientras siga pendiente y nadie la haya rechazado.
- `GET /api/lista-compra/`, `POST /api/lista-compra/`, `DELETE /api/lista-compra/<id>/`: lista compartida y persistente.
- `GET /api/push/public-key/`, `POST/DELETE /api/push/subscription/`: suscripciones push por usuario y dispositivo.
- `POST /api/faltas/<id>/aceptar/`: registrar la aceptación.

Las rutas de faltas y sesión requieren el token devuelto al iniciar sesión. Para administración local, crea un superusuario con `python manage.py createsuperuser` y entra en `/admin/`.

## Despliegue en Railway

El proyecto está preparado para desplegarse como un único servicio Docker desde la carpeta raíz. El contenedor compila React, sirve la web y la API bajo el mismo dominio, aplica las migraciones al arrancar y ejecuta Django con Gunicorn.

Antes del primer despliegue:

1. Conecta el repositorio de GitHub que contiene esta carpeta raíz a Railway.
2. Añade un volumen al servicio con punto de montaje `/data`. Allí se guardan las faltas (`faltas.json`) y la base de datos SQLite de las cuentas.
3. Configura estas variables en Railway:
   - `DJANGO_SECRET_KEY`: una clave aleatoria larga y privada.
   - `DJANGO_DEBUG`: `False`.
   - `ADMIN_INITIAL_PASSWORD`: contraseña privada de al menos 8 caracteres para crear `admin` durante el primer arranque. Quítala de Railway después de crear la cuenta; cambiarla no cambia la contraseña existente.
   - `VAPID_PUBLIC_KEY`: la clave pública mostrada por `vapid.exe --applicationServerKey`.
   - `VAPID_PRIVATE_KEY`: el contenido de `private_key.pem`; guárdalo como variable secreta.
   - `VAPID_CLAIMS_SUB`: correo de contacto en formato `mailto:correo@dominio.com`.
   - `DJANGO_ALLOWED_HOSTS`: solo hace falta si vas a usar un dominio propio; incluye el dominio sin `https://`.
4. Genera el dominio público del servicio y configura la comprobación de salud con `/healthz/`.
5. Inicia sesión como `admin`. Sergio, Paula y Will pueden crear su PIN directamente desde la pantalla de acceso. Cuando estén creadas las tres cuentas, el registro inicial se cierra automáticamente.

El contenedor usa una sola instancia y un solo proceso de Gunicorn para que SQLite y el archivo de faltas se mantengan seguros. En la aplicación, `admin` puede desbloquear cuentas desde **Usuarios**. Si `admin` se bloquea, la recuperación alternativa es ejecutar `python manage.py unlock_user admin` dentro del servicio.

No subas `.env`, `Backend/data/faltas.json` ni archivos SQLite al repositorio. Railway conserva los datos de `/data` en el volumen; haz copias de seguridad periódicas desde Railway.
