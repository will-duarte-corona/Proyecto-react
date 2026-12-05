import json
import os
import tempfile
import threading
from pathlib import Path

from django.conf import settings

DATA_FILE = settings.APP_DATA_DIR / "faltas.json"
_LOCK = threading.RLock()


class ArchivoFaltasError(Exception):
    """Error leyendo o guardando el archivo local de faltas."""


def _leer_archivo():
    DATA_FILE.parent.mkdir(parents=True, exist_ok=True)
    if not DATA_FILE.exists():
        return []
    try:
        with DATA_FILE.open("r", encoding="utf-8") as archivo:
            faltas = json.load(archivo)
    except (OSError, json.JSONDecodeError) as error:
        raise ArchivoFaltasError("No se pudo leer el archivo de faltas.") from error
    if not isinstance(faltas, list):
        raise ArchivoFaltasError("El archivo de faltas tiene un formato no válido.")
    return faltas


def _escribir_archivo(faltas):
    DATA_FILE.parent.mkdir(parents=True, exist_ok=True)
    nombre_temporal = None
    try:
        with tempfile.NamedTemporaryFile(
            "w",
            encoding="utf-8",
            dir=DATA_FILE.parent,
            delete=False,
            suffix=".tmp",
        ) as archivo:
            nombre_temporal = archivo.name
            json.dump(faltas, archivo, ensure_ascii=False, indent=2)
            archivo.write("\n")
        os.replace(nombre_temporal, DATA_FILE)
    except OSError as error:
        if nombre_temporal and Path(nombre_temporal).exists():
            Path(nombre_temporal).unlink(missing_ok=True)
        raise ArchivoFaltasError("No se pudo guardar el archivo de faltas.") from error


def listar_faltas():
    with _LOCK:
        return _leer_archivo()


def agregar_falta(falta):
    with _LOCK:
        faltas = _leer_archivo()
        faltas.insert(0, falta)
        _escribir_archivo(faltas)
        return falta


def actualizar_falta(falta_id, actualizar):
    with _LOCK:
        faltas = _leer_archivo()
        for indice, falta in enumerate(faltas):
            if falta.get("id") == str(falta_id):
                actualizada = actualizar(falta)
                faltas[indice] = actualizada
                _escribir_archivo(faltas)
                return actualizada
    return None


def eliminar_falta_pendiente(falta_id, usuario):
    with _LOCK:
        faltas = _leer_archivo()
        for indice, falta in enumerate(faltas):
            if falta.get("id") != str(falta_id):
                continue
            if falta.get("creadaPor") != usuario:
                return "no_autorizada", falta
            if falta.get("estado") != "pendiente" or falta.get("rechazadaPor"):
                return "no_pendiente", falta
            del faltas[indice]
            _escribir_archivo(faltas)
            return "eliminada", falta
    return "no_encontrada", None


def registrar_rechazo(falta_id, usuario):
    with _LOCK:
        faltas = _leer_archivo()
        for indice, falta in enumerate(faltas):
            if falta.get("id") != str(falta_id):
                continue
            if falta.get("estado") != "pendiente":
                return "no_pendiente", falta
            aceptadas = falta.get("aceptadaPor") or [falta.get("creadaPor")]
            if usuario in aceptadas:
                return "ya_aceptada", falta
            rechazadas = list(falta.get("rechazadaPor") or [])
            if usuario in rechazadas:
                return "ya_rechazada", falta
            rechazadas.append(usuario)
            if len(set(rechazadas)) >= 2:
                del faltas[indice]
                _escribir_archivo(faltas)
                return "eliminada", {**falta, "rechazadaPor": rechazadas}
            actualizada = {**falta, "rechazadaPor": rechazadas}
            faltas[indice] = actualizada
            _escribir_archivo(faltas)
            return "actualizada", actualizada
    return "no_encontrada", None
