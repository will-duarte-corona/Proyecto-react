import { useEffect, useState } from "react";
import { Unlock } from "lucide-react";
import { desbloquearUsuario, obtenerUsuariosBloqueados } from "../auth";
import "./UsuariosBloqueadosPage.css";

export function UsuariosBloqueadosPage() {
  const [usuarios, setUsuarios] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [desbloqueando, setDesbloqueando] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    let activa = true;
    obtenerUsuariosBloqueados()
      .then((lista) => {
        if (activa) setUsuarios(lista);
      })
      .catch((fallo) => {
        if (activa) setError(fallo.message || "No se pudieron cargar los usuarios.");
      })
      .finally(() => {
        if (activa) setCargando(false);
      });
    return () => {
      activa = false;
    };
  }, []);

  async function desbloquear(username) {
    setDesbloqueando(username);
    setError("");
    try {
      await desbloquearUsuario(username);
      setUsuarios((actuales) => actuales.filter((usuario) => usuario.usuario !== username));
    } catch (fallo) {
      setError(fallo.message || "No se pudo desbloquear al usuario.");
    } finally {
      setDesbloqueando("");
    }
  }

  return (
    <main className="paginaUsuariosBloqueados">
      <section className="panelUsuariosBloqueados" aria-labelledby="tituloUsuariosBloqueados">
        <h1 id="tituloUsuariosBloqueados">Usuarios bloqueados</h1>
        <p>Se bloquean al acumular cuatro intentos fallidos. Puedes desbloquearlos desde aquí.</p>
        {error && <p className="errorUsuariosBloqueados" role="alert">{error}</p>}
        {cargando ? (
          <p className="estadoUsuariosBloqueados">Cargando…</p>
        ) : usuarios.length === 0 ? (
          <p className="estadoUsuariosBloqueados">No hay usuarios bloqueados.</p>
        ) : (
          <ul className="listaUsuariosBloqueados">
            {usuarios.map(({ usuario, intentos }) => (
              <li key={usuario}>
                <span><strong>{usuario}</strong><small>{intentos} intentos fallidos</small></span>
                <button
                  disabled={Boolean(desbloqueando)}
                  onClick={() => desbloquear(usuario)}
                  type="button"
                >
                  <Unlock size={16} aria-hidden="true" />
                  {desbloqueando === usuario ? "Desbloqueando…" : "Desbloquear"}
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>
    </main>
  );
}
