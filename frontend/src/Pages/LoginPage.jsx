import { useEffect, useState } from "react";
import { ArrowRight, KeyRound, LockKeyhole, UserRound } from "lucide-react";
import { obtenerUsuarios } from "../auth";
import "./LoginPage.css";

export function LoginPage({ onLogin, onCreatePassword }) {
  const [usuarios, setUsuarios] = useState([]);
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [confirmacion, setConfirmacion] = useState("");
  const [modo, setModo] = useState("login");
  const [error, setError] = useState("");
  const [cargandoUsuarios, setCargandoUsuarios] = useState(true);
  const [enviando, setEnviando] = useState(false);

  useEffect(() => {
    let activa = true;
    obtenerUsuarios()
      .then((lista) => {
        if (activa) setUsuarios(lista);
      })
      .catch(() => {
        if (activa)
          setError(
            "No se pudo conectar. Comprueba que el backend esté iniciado.",
          );
      })
      .finally(() => {
        if (activa) setCargandoUsuarios(false);
      });
    return () => {
      activa = false;
    };
  }, []);

  const usuarioSeleccionado = usuarios.find(
    (usuario) => usuario.username === username,
  );
  const esAdmin = username === "admin";

  function cambiarUsuario(event) {
    setUsername(event.target.value);
    setPassword("");
    setConfirmacion("");
    setModo("login");
    setError("");
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");

    if (modo === "crear" && password !== confirmacion) {
      setError("Las contraseñas no coinciden.");
      return;
    }

    setEnviando(true);
    try {
      if (modo === "crear") {
        await onCreatePassword(username, password);
      } else {
        await onLogin(username, password);
      }
    } catch (fallo) {
      setError(fallo.message || "No se pudo completar el acceso.");
    } finally {
      setEnviando(false);
    }
  }

  function cambiarModo(nuevoModo) {
    setModo(nuevoModo);
    setPassword("");
    setConfirmacion("");
    setError("");
  }

  const puedeCrearContrasena =
    usuarioSeleccionado && !usuarioSeleccionado.configurado && username !== "admin";
  const pinValido = /^[0-9]{1,6}$/.test(password);

  return (
    <main className="login-page">
      <section className="login-card" aria-labelledby="login-title">
        <div className="login-brand" aria-hidden="true">
          <KeyRound size={25} strokeWidth={2.2} />
        </div>
        <p className="login-eyebrow">CASA EN ORDEN</p>
        <h1 id="login-title">{modo === "crear" ? "Crea tu PIN" : ""}</h1>
        <p className="login-description">
          {modo === "crear"
            ? "Elige un PIN de hasta 6 números."
            : esAdmin
              ? "Entra con la contraseña de administrador."
              : "Entra con tu usuario."}
        </p>

        <form className="login-form" onSubmit={handleSubmit}>
          <label htmlFor="username">Usuario</label>
          <div className="login-input-wrap">
            <UserRound size={18} aria-hidden="true" />
            <select
              autoComplete="username"
              id="username"
              name="username"
              onChange={cambiarUsuario}
              required
              value={username}
            >
              <option value="">Selecciona tu usuario</option>
              {usuarios.map((usuario) => (
                <option key={usuario.username} value={usuario.username}>
                  {usuario.username}
                  {usuario.configurado || usuario.username === "admin" ? "" : " · primera vez"}
                </option>
              ))}
            </select>
          </div>

          <label htmlFor="password">
            {modo === "crear" ? "Nuevo PIN" : esAdmin ? "Contraseña" : "PIN"}
          </label>
          <div className="login-input-wrap">
            <LockKeyhole size={18} aria-hidden="true" />
            <input
              autoComplete={
                modo === "crear" ? "new-password" : "current-password"
              }
              id="password"
              inputMode={modo === "crear" || !esAdmin ? "numeric" : undefined}
              maxLength={modo === "crear" ? 6 : undefined}
              name="password"
              onChange={(event) =>
                setPassword(
                  modo === "crear"
                    ? event.target.value.replace(/[^0-9]/g, "").slice(0, 6)
                    : event.target.value,
                )
              }
              placeholder={
                modo === "crear"
                  ? "De 1 a 6 números"
                  : esAdmin
                    ? "Escribe tu contraseña"
                    : "Escribe tu PIN"
              }
              required
              type="password"
              value={password}
            />
          </div>

          {modo === "crear" && (
            <>
              <label htmlFor="confirmacion">Repite el PIN</label>
              <div className="login-input-wrap">
                <LockKeyhole size={18} aria-hidden="true" />
                <input
                  autoComplete="new-password"
                  id="confirmacion"
                  inputMode="numeric"
                  maxLength={6}
                  onChange={(event) =>
                    setConfirmacion(
                      event.target.value.replace(/[^0-9]/g, "").slice(0, 6),
                    )
                  }
                  placeholder="Vuelve a escribirlo"
                  required
                  type="password"
                  value={confirmacion}
                />
              </div>
            </>
          )}

          {error && (
            <p className="login-error" role="alert">
              {error}
            </p>
          )}

          <button
            className="login-submit"
            disabled={
              enviando ||
              cargandoUsuarios ||
              !username ||
              (modo === "crear" && (!puedeCrearContrasena || !pinValido))
            }
            type="submit"
          >
            {enviando
              ? "Guardando…"
              : modo === "crear"
                ? "Crear PIN"
                : "Entrar"}
            {!enviando && <ArrowRight size={18} aria-hidden="true" />}
          </button>
        </form>

        {modo === "login" && puedeCrearContrasena && (
          <button
            className="login-mode-switch"
            onClick={() => cambiarModo("crear")}
            type="button"
          >
            Crear mi PIN por primera vez
          </button>
        )}
        {modo === "crear" && (
          <button
            className="login-mode-switch"
            onClick={() => cambiarModo("login")}
            type="button"
          >
            Volver a iniciar sesión
          </button>
        )}
      </section>
    </main>
  );
}
