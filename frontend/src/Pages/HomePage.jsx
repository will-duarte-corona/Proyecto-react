import { useState } from "react";
import { AñadirFaltas } from "../Componentes/AñadirFaltas";
import "./HomePage.css";

export function HomePage({
  usuario: usuarioAutenticado,
  avisoPendientesCerrado,
  onCerrarAvisoPendientes,
}) {
  const [usuario, setUsuario] = useState(usuarioAutenticado);

  return (
    <div className="ContenedorHomePage ">
      <div className="ContenedorFaltas">
        <AñadirFaltas
          usuario={usuario}
          usuarioAutenticado={usuarioAutenticado}
          avisoPendientesCerrado={avisoPendientesCerrado}
          onCerrarAvisoPendientes={onCerrarAvisoPendientes}
          onCambiarUsuario={setUsuario}
        />
      </div>
    </div>
  );
}
