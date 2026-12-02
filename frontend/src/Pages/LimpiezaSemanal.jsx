import { useEffect, useState } from "react";
import { Lista } from "../Componentes/Lista";
import "./LimpiezaSemanal.css";
import { Carrusel } from "../Componentes/Carrusel";

const listas = [
  {
    titulo: "Sala",
    tareas: ["Ventilar", "Barrer y fregar", "Limpiar mesa", "Doblar mantas"],
  },
  {
    titulo: "Cocina",
    tareas: [
      "Ventilar",
      "Limpiar mesa",
      "Limpiar placa y encimera",
      "Rellenar agua de la nevera",
      "Limpiar microondas por dentro",
      "Barrer y fregar",
      "Tirar basura",
    ],
  },
  {
    titulo: "Baño",
    tareas: [
      "Limpiar espejo",
      "Limpiar váter",
      "Limpiar mampara",
      "Limpiar ducha",
      "Ordenar jabones",
      "Barrer y fregar",
    ],
  },
  {
    titulo: "Balcón",
    tareas: [
      "Limpiar a Lua y Leo",
      "Limpiar jaula",
      "Darles de comer y beber",
      "Lavar sus mantas",
      "Pasar aspiradora",
      "Ventilar",
    ],
  },
  { titulo: "Pasillo y entrada", tareas: ["Barrer y fregar"] },
];

const personas = ["Sergio", "Will", "Paula"];
const milisegundosSemana = 7 * 24 * 60 * 60 * 1000;
const lunesAncla = Date.UTC(2026, 10, 30);

function obtenerLunes(fecha) {
  const lunes = new Date(
    Date.UTC(fecha.getFullYear(), fecha.getMonth(), fecha.getDate()),
  );
  const diasDesdeLunes = (lunes.getUTCDay() + 6) % 7;
  lunes.setUTCDate(lunes.getUTCDate() - diasDesdeLunes);
  return lunes;
}

function indiceCircular(indice, total) {
  return ((indice % total) + total) % total;
}

function formatearFecha(fecha) {
  return new Intl.DateTimeFormat("es-ES", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  }).format(fecha);
}

export function LimpiezaSemanal() {
  const [lunesActual, setLunesActual] = useState(() =>
    obtenerLunes(new Date()),
  );
  const [desfaseSemana, setDesfaseSemana] = useState(0);

  useEffect(() => {
    const temporizador = window.setInterval(() => {
      const nuevoLunes = obtenerLunes(new Date());
      setLunesActual((actual) =>
        actual.getTime() === nuevoLunes.getTime() ? actual : nuevoLunes,
      );
    }, 60_000);

    return () => window.clearInterval(temporizador);
  }, []);

  const semanaActual = Math.floor(
    (lunesActual.getTime() - lunesAncla) / milisegundosSemana,
  );
  const semanaMostrada = semanaActual + desfaseSemana;
  const indicePersona = indiceCircular(semanaMostrada, personas.length);
  const lunesMostrado = new Date(
    lunesAncla + semanaMostrada * milisegundosSemana,
  );
  const nombreAnterior =
    personas[indiceCircular(indicePersona - 1, personas.length)];
  const nombreActual = personas[indicePersona];
  const nombreSiguiente =
    personas[indiceCircular(indicePersona + 1, personas.length)];

  return (
    <main className="paginaContenido limpieza-semanal">
      <header className="limpieza-turno" aria-label="Turno semanal de limpieza">
        <button
          className="limpieza-turno-anterior"
          type="button"
          disabled={desfaseSemana <= -1}
          onClick={() =>
            setDesfaseSemana((desfase) => Math.max(-1, desfase - 1))
          }
          aria-label={
            desfaseSemana <= -1
              ? "No hay más semanas anteriores"
              : `Ver la semana anterior: ${nombreAnterior}`
          }
        >
          <span className="limpieza-turno-direccion">‹ Anterior</span>
          {desfaseSemana > -1 && (
            <span className="limpieza-turno-nombre-lateral">
              {nombreAnterior}
            </span>
          )}
        </button>

        <div className="limpieza-turno-centro" aria-live="polite">
          <h1>{nombreActual}</h1>
          <time dateTime={lunesMostrado.toISOString().slice(0, 10)}>
            {formatearFecha(lunesMostrado)}
          </time>
        </div>

        <button
          className="limpieza-turno-siguiente"
          type="button"
          onClick={() => setDesfaseSemana((desfase) => desfase + 1)}
          aria-label={`Ver la semana siguiente: ${nombreSiguiente}`}
        >
          <span className="limpieza-turno-direccion">Siguiente ›</span>
          <span className="limpieza-turno-nombre-lateral">
            {nombreSiguiente}
          </span>
        </button>
      </header>
      <Carrusel>
        {listas.map(({ titulo, tareas }) => (
          <Lista
            key={titulo}
            listaOrdenada={false}
            subtitulo={titulo}
            array={tareas}
          />
        ))}
      </Carrusel>
    </main>
  );
}
