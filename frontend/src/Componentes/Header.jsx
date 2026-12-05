import { useEffect, useRef, useState } from "react";
import { NavLink } from "react-router";
import { LogOut, Menu, X } from "lucide-react";
import { NotificacionesPush } from "./NotificacionesPush";
import Sergio from "../assets/Sergio.jpg";
import Paula from "../assets/Paula.jpg";
import Will from "../assets/Will.jpg";
import "./Header.css";

const imagenesUsuario = { Sergio, Paula, Will };

export function Header({ usuario, onLogout }) {
  const [menuAbierto, setMenuAbierto] = useState(false);
  const menuRef = useRef(null);

  useEffect(() => {
    if (!menuAbierto) return undefined;

    function cerrarAlHacerClicFuera(evento) {
      if (!menuRef.current?.contains(evento.target)) setMenuAbierto(false);
    }

    function cerrarConEscape(evento) {
      if (evento.key === "Escape") setMenuAbierto(false);
    }

    document.addEventListener("pointerdown", cerrarAlHacerClicFuera);
    document.addEventListener("keydown", cerrarConEscape);
    return () => {
      document.removeEventListener("pointerdown", cerrarAlHacerClicFuera);
      document.removeEventListener("keydown", cerrarConEscape);
    };
  }, [menuAbierto]);

  return (
    <header className="barraAplicacion">
      <section className="perfilUsuario" aria-label={`Sesión iniciada como ${usuario}`}>
        <div className="tarjetaUsuario">
          {imagenesUsuario[usuario] ? (
            <img className="imagenTarjetaUsuario" src={imagenesUsuario[usuario]} alt={`Imagen de ${usuario}`} />
          ) : (
            <span aria-hidden="true">{usuario.slice(0, 1).toUpperCase()}</span>
          )}
        </div>
        <p className="nombreUsuarioSesion">{usuario}</p>
        <div className="sesionUsuario">
          <div className="menuUsuario" ref={menuRef}>
            <button
              aria-controls="opcionesUsuario"
              aria-expanded={menuAbierto}
              aria-label={menuAbierto ? "Cerrar menú" : "Abrir menú"}
              className="botonMenuUsuario"
              onClick={() => setMenuAbierto((abierto) => !abierto)}
              type="button"
            >
              {menuAbierto
                ? <X size={20} aria-hidden="true" />
                : <Menu size={20} aria-hidden="true" />}
            </button>
            {menuAbierto && (
              <div className="opcionesMenuUsuario" id="opcionesUsuario">
                <NotificacionesPush />
                <button
                  className="botonCerrarSesion"
                  onClick={() => {
                    setMenuAbierto(false);
                    onLogout();
                  }}
                  type="button"
                >
                  <LogOut size={16} aria-hidden="true" />
                  <span>Salir</span>
                </button>
              </div>
            )}
          </div>
        </div>
      </section>

      <nav className="rejillaNavegacion" aria-label="Navegación principal">
        <NavLink end className={({ isActive }) => `enlaceCabecero${isActive ? " enlaceActivo" : " enlaceInactivo"}`} to="/">
          Faltas
        </NavLink>
        <NavLink className={({ isActive }) => `enlaceCabecero${isActive ? " enlaceActivo" : " enlaceInactivo"}`} to="/normas">
          Normas
        </NavLink>
        <NavLink className={({ isActive }) => `enlaceCabecero${isActive ? " enlaceActivo" : " enlaceInactivo"}`} to="/lista-compra">
          Lista de la compra
        </NavLink>
        <NavLink className={({ isActive }) => `enlaceCabecero${isActive ? " enlaceActivo" : " enlaceInactivo"}`} to="/limpiezaSemanal">
          Limpieza semanal
        </NavLink>
        {usuario === "admin" && (
          <NavLink className={({ isActive }) => `enlaceCabecero${isActive ? " enlaceActivo" : " enlaceInactivo"}`} to="/usuarios-bloqueados">
            Usuarios
          </NavLink>
        )}
      </nav>
    </header>
  );
}
