import { useState } from "react";
import { AñadirFaltas } from "../Componentes/AñadirFaltas";
import "./HomePage.css";

export function HomePage({ usuario: usuarioAutenticado }) {
  const [usuario, setUsuario] = useState(usuarioAutenticado);

  return (
    <div className="ContenedorHomePage ">
      <div className="ContenedorFaltas">
        <AñadirFaltas
          usuario={usuario}
          usuarioAutenticado={usuarioAutenticado}
          onCambiarUsuario={setUsuario}
        />
      </div>
    </div>
  );
}
