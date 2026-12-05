import { useEffect, useState } from "react";
import { Bell, BellOff } from "lucide-react";
import {
  eliminarSuscripcionPush,
  guardarSuscripcionPush,
  obtenerClavePush,
} from "../auth";
import "./NotificacionesPush.css";

function claveDesdeBase64Url(valor) {
  const relleno = "=".repeat((4 - (valor.length % 4)) % 4);
  const base64 = (valor + relleno).replace(/-/g, "+").replace(/_/g, "/");
  return Uint8Array.from(atob(base64), (caracter) => caracter.charCodeAt(0));
}

function navegadorCompatible() {
  return Boolean(
    window.isSecureContext &&
    "serviceWorker" in navigator &&
    "PushManager" in window &&
    "Notification" in window,
  );
}

export function NotificacionesPush() {
  const [compatible] = useState(navegadorCompatible);
  const [activa, setActiva] = useState(false);
  const [mensaje, setMensaje] = useState("");
  const [ocupado, setOcupado] = useState(false);

  useEffect(() => {
    if (!compatible) return;
    let montado = true;
    async function comprobarSuscripcion() {
      try {
        const registro = await navigator.serviceWorker.getRegistration("/");
        const suscripcion = await registro?.pushManager.getSubscription();
        if (!montado) return;
        setActiva(Boolean(suscripcion));
        if (suscripcion) await guardarSuscripcionPush(suscripcion);
      } catch (fallo) {
        if (montado) setMensaje(fallo.message || "No se pudo comprobar la suscripción.");
      }
    }

    void comprobarSuscripcion();
    return () => {
      montado = false;
    };
  }, [compatible]);

  async function cambiarSuscripcion() {
    if (ocupado || !compatible) return;
    setOcupado(true);
    setMensaje("");
    try {
      if (activa) {
        const registro = await navigator.serviceWorker.getRegistration("/");
        const suscripcion = await registro?.pushManager.getSubscription();
        if (suscripcion) {
          await eliminarSuscripcionPush(suscripcion.endpoint);
          await suscripcion.unsubscribe();
        }
        setActiva(false);
        setMensaje("Avisos desactivados.");
        return;
      }

      const permiso = Notification.permission === "default"
        ? await Notification.requestPermission()
        : Notification.permission;
      if (permiso !== "granted") {
        setMensaje("Permiso denegado. Puedes habilitarlo en los ajustes del navegador.");
        return;
      }

      const registroExistente = await navigator.serviceWorker.getRegistration("/");
      const registro = registroExistente
        || await navigator.serviceWorker.register("/service-worker.js");
      let suscripcion = await registro.pushManager.getSubscription();
      const creadaAhora = !suscripcion;
      if (!suscripcion) {
        const { publicKey } = await obtenerClavePush();
        suscripcion = await registro.pushManager.subscribe({
          userVisibleOnly: true,
          applicationServerKey: claveDesdeBase64Url(publicKey),
        });
      }

      try {
        await guardarSuscripcionPush(suscripcion);
      } catch (fallo) {
        if (creadaAhora) await suscripcion.unsubscribe();
        throw fallo;
      }
      setActiva(true);
      setMensaje("Avisos activados.");
    } catch (fallo) {
      setMensaje(fallo.message || "No se pudo cambiar la configuración de avisos.");
    } finally {
      setOcupado(false);
    }
  }

  return (
    <div className="controlNotificaciones">
      <button
        aria-pressed={activa}
        className="botonNotificaciones"
        disabled={ocupado || !compatible}
        onClick={cambiarSuscripcion}
        type="button"
      >
        {activa
          ? <BellOff size={16} aria-hidden="true" />
          : <Bell size={16} aria-hidden="true" />}
        <span>
          {!compatible
            ? "Avisos no disponibles"
            : activa
              ? "Desactivar notificaciones"
              : "Activar notificaciones"}
        </span>
      </button>
      {mensaje && <span className="mensajeNotificaciones" role="status">{mensaje}</span>}
    </div>
  );
}
