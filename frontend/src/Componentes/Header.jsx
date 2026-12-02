import { NavLink } from "react-router";
import { LogOut } from "lucide-react";
import Sergio from "../assets/Sergio.jpg";
import Paula from "../assets/Paula.jpg";
import Will from "../assets/Will.jpg";
import "./Header.css";

const imagenesUsuario = { Sergio, Paula, Will };

export function Header({ usuario, onLogout }) {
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
          <button className="botonCerrarSesion" onClick={onLogout} type="button">
            <LogOut size={16} aria-hidden="true" />
            <span>Salir</span>
          </button>
        </div>
      </section>

      <nav className="rejillaNavegacion" aria-label="Navegación principal">
        <NavLink end className={({ isActive }) => `enlaceCabecero${isActive ? " enlaceActivo" : " enlaceInactivo"}`} to="/">
          Faltas
        </NavLink>
        <NavLink className={({ isActive }) => `enlaceCabecero${isActive ? " enlaceActivo" : " enlaceInactivo"}`} to="/normas">
          Normas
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
