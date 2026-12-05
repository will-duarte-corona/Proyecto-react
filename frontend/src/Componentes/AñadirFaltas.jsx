import { useEffect, useRef, useState } from "react";
import { Camera, Check, ChevronDown, X } from "lucide-react";
import { aceptarFaltaApi, crearFaltaApi, eliminarFaltaApi, obtenerFaltas, rechazarFaltaApi } from "../auth";
import "./AñadirFaltas.css";

const nombresUsuarios = ["Sergio", "Paula", "Will"];

function claveDelMes(fecha) {
  return fecha.getFullYear() * 12 + fecha.getMonth();
}

function fechaDesdeClaveMes(clave) {
  const año = Math.floor(clave / 12);
  const mes = ((clave % 12) + 12) % 12;
  return new Date(año, mes, 1);
}

function formatearMes(fecha) {
  return new Intl.DateTimeFormat("es-ES", { month: "long" }).format(fecha);
}

function cargarImagenReducida(archivo) {
  return new Promise((resolve, reject) => {
    const lector = new FileReader();
    lector.onerror = () => reject(new Error("No se pudo leer la imagen."));
    lector.onload = () => {
      const imagen = new Image();
      imagen.onerror = () => reject(new Error("No se pudo abrir la imagen."));
      imagen.onload = () => {
        const escala = Math.min(
          1,
          1000 / Math.max(imagen.width, imagen.height),
        );
        const canvas = document.createElement("canvas");
        canvas.width = Math.round(imagen.width * escala);
        canvas.height = Math.round(imagen.height * escala);
        canvas
          .getContext("2d")
          .drawImage(imagen, 0, 0, canvas.width, canvas.height);
        resolve({
          nombre: archivo.name,
          url: canvas.toDataURL("image/jpeg", 0.76),
        });
      };
      imagen.src = lector.result;
    };
    lector.readAsDataURL(archivo);
  });
}

export function AñadirFaltas({
  usuario,
  usuarioAutenticado,
  avisoPendientesCerrado,
  onCerrarAvisoPendientes,
  onCambiarUsuario,
}) {
  const [conceptoFalta, setConceptoFalta] = useState("");
  const [faltas, setFaltas] = useState([]);
  const [faltasParaAviso, setFaltasParaAviso] = useState([]);
  const [fotoPendiente, setFotoPendiente] = useState(null);
  const [pestanaActiva, setPestanaActiva] = useState("confirmadas");
  const [faltaAbierta, setFaltaAbierta] = useState(null);
  const [error, setError] = useState("");
  const [cargando, setCargando] = useState(true);
  const [cargandoAvisos, setCargandoAvisos] = useState(true);
  const [guardando, setGuardando] = useState(false);
  const entradaFoto = useRef(null);
  const [ahora, setAhora] = useState(() => new Date());
  const [seleccionMes, setSeleccionMes] = useState(() => ({
    claveBase: claveDelMes(new Date()),
    desfase: 0,
  }));

  useEffect(() => {
    let activa = true;
    setCargando(true);
    obtenerFaltas(usuario)
      .then((lista) => {
        if (activa) {
          setFaltas(lista);
          setError("");
        }
      })
      .catch((fallo) => {
        if (activa)
          setError(fallo.message || "No se pudieron cargar las faltas.");
      })
      .finally(() => {
        if (activa) setCargando(false);
      });
    return () => {
      activa = false;
    };
  }, [usuario]);

  useEffect(() => {
    let activa = true;
    obtenerFaltas()
      .then((lista) => {
        if (activa) setFaltasParaAviso(lista);
      })
      .catch((fallo) => {
        if (activa) setError(fallo.message || "No se pudieron cargar las faltas pendientes.");
      })
      .finally(() => {
        if (activa) setCargandoAvisos(false);
      });
    return () => {
      activa = false;
    };
  }, []);

  useEffect(() => {
    const temporizador = window.setInterval(() => {
      const nuevaFecha = new Date();
      setAhora((actual) =>
        claveDelMes(actual) === claveDelMes(nuevaFecha) ? actual : nuevaFecha,
      );
    }, 60_000);

    return () => window.clearInterval(temporizador);
  }, []);

  async function seleccionarFoto(event) {
    const archivo = event.target.files?.[0];
    if (!archivo) return;
    try {
      setFotoPendiente(await cargarImagenReducida(archivo));
      setError("");
    } catch {
      setError("No se pudo cargar la foto. Prueba con otra imagen.");
    }
  }

  async function crearFalta(event) {
    event.preventDefault();
    const concepto = conceptoFalta.trim();
    if (!concepto || guardando) return;
    setGuardando(true);
    setError("");
    try {
      const nueva = await crearFaltaApi({
        usuario,
        concepto,
        foto: fotoPendiente,
      });
      setFaltas((actuales) => [nueva, ...actuales]);
      setFaltasParaAviso((actuales) => [nueva, ...actuales]);
      setConceptoFalta("");
      setFotoPendiente(null);
      setPestanaActiva("pendientes");
      setFaltaAbierta(null);
      if (entradaFoto.current) entradaFoto.current.value = "";
    } catch (fallo) {
      setError(fallo.message || "No se pudo guardar la falta.");
    } finally {
      setGuardando(false);
    }
  }

  async function aceptarFalta(id) {
    setGuardando(true);
    setError("");
    try {
      const actualizada = await aceptarFaltaApi(id);
      setFaltas((actuales) =>
        actuales.map((falta) => (falta.id === id ? actualizada : falta)),
      );
      setFaltasParaAviso((actuales) =>
        actuales.map((falta) => (falta.id === id ? actualizada : falta)),
      );
      if (actualizada.estado === "confirmada") {
        setPestanaActiva("confirmadas");
        setFaltaAbierta(id);
      }
    } catch (fallo) {
      setError(fallo.message || "No se pudo aceptar la falta.");
    } finally {
      setGuardando(false);
    }
  }

  async function rechazarFalta(id) {
    setGuardando(true);
    setError("");
    try {
      const resultado = await rechazarFaltaApi(id);
      if (resultado.eliminada) {
        setFaltas((actuales) => actuales.filter((falta) => falta.id !== id));
        setFaltasParaAviso((actuales) => actuales.filter((falta) => falta.id !== id));
        setFaltaAbierta(null);
      } else {
        setFaltas((actuales) =>
          actuales.map((falta) => (falta.id === id ? resultado : falta)),
        );
        setFaltasParaAviso((actuales) =>
          actuales.map((falta) => (falta.id === id ? resultado : falta)),
        );
      }
    } catch (fallo) {
      setError(fallo.message || "No se pudo rechazar la falta.");
    } finally {
      setGuardando(false);
    }
  }

  async function eliminarFalta(id) {
    setGuardando(true);
    setError("");
    try {
      await eliminarFaltaApi(id);
      setFaltas((actuales) => actuales.filter((falta) => falta.id !== id));
      setFaltasParaAviso((actuales) => actuales.filter((falta) => falta.id !== id));
      setFaltaAbierta(null);
    } catch (fallo) {
      setError(fallo.message || "No se pudo eliminar la falta.");
    } finally {
      setGuardando(false);
    }
  }

  const claveMesActual = claveDelMes(ahora);
  const desfaseMes = seleccionMes.claveBase === claveMesActual
    ? seleccionMes.desfase
    : 0;
  const claveMesSeleccionado = claveMesActual + desfaseMes;
  const fechaMesSeleccionado = fechaDesdeClaveMes(claveMesSeleccionado);
  const etiquetaMes = formatearMes(fechaMesSeleccionado);
  const etiquetaMesAnterior = formatearMes(fechaDesdeClaveMes(claveMesActual - 1));
  const faltasDelUsuario = faltas.filter((falta) => falta.usuario === usuario);
  const faltasDelMes = faltasDelUsuario.filter((falta) => {
    if (!falta.creadaEn) return false;
    const fechaFalta = new Date(falta.creadaEn);
    return (
      !Number.isNaN(fechaFalta.getTime()) &&
      claveDelMes(fechaFalta) === claveMesSeleccionado
    );
  });
  const confirmadas = faltasDelMes.filter(
    (falta) => falta.estado === "confirmada",
  );
  const pendientes = faltasDelMes.filter(
    (falta) => falta.estado === "pendiente",
  );
  const pendientesDeOtros = faltasParaAviso.filter(
    (falta) => falta.estado === "pendiente" && falta.creadaPor !== usuarioAutenticado,
  ).filter((falta) => {
    if (!falta.creadaEn) return false;
    const fechaFalta = new Date(falta.creadaEn);
    return !Number.isNaN(fechaFalta.getTime()) && claveDelMes(fechaFalta) === claveMesActual;
  });
  const usuariosConPendientes = [...new Set(
    pendientesDeOtros.map((falta) => falta.usuario),
  )];
  const mostrarAvisoPendientes =
    !cargandoAvisos && pendientesDeOtros.length > 0 && !avisoPendientesCerrado;
  const faltasVisibles =
    pestanaActiva === "confirmadas" ? confirmadas : pendientes;

  return (
    <section className="panelFaltas">
      {mostrarAvisoPendientes && (
        <div className="fondoAvisoPendientes">
          <div
            aria-labelledby="tituloAvisoPendientes"
            aria-modal="true"
            className="modalAvisoPendientes"
            role="dialog"
          >
            <p id="tituloAvisoPendientes">
              Hay faltas pendientes de estos usuarios:
            </p>
            <ul className="listaUsuariosPendientes">
              {usuariosConPendientes.map((nombreUsuario) => (
                <li key={nombreUsuario}>
                  <button
                    className="botonVerPendientes"
                    onClick={() => {
                      onCerrarAvisoPendientes();
                      onCambiarUsuario(nombreUsuario);
                      setPestanaActiva("pendientes");
                    }}
                    type="button"
                  >
                    {nombreUsuario}
                  </button>
                </li>
              ))}
            </ul>
            <button
              aria-label="Cerrar aviso de faltas pendientes"
              className="botonCerrarAvisoPendientes"
              onClick={onCerrarAvisoPendientes}
              type="button"
            >
              <X size={16} aria-hidden="true" />
            </button>
          </div>
        </div>
      )}
      <div className="encabezadoFaltas">
        <label className="selectorUsuarioFaltas" htmlFor="usuarioFaltas">
          <span>Faltas de</span>
          <select
            className="selectUsuarios"
            id="usuarioFaltas"
            onChange={(event) => onCambiarUsuario(event.target.value)}
            value={usuario}
          >
            {nombresUsuarios.map((nombre) => (
              <option key={nombre} value={nombre}>
                {nombre}
              </option>
            ))}
          </select>
        </label>
        <button
          className="botonMesFaltas"
          type="button"
          aria-label={desfaseMes === 0 ? `Ver las faltas de ${etiquetaMesAnterior}` : "Volver al mes actual"}
          onClick={() =>
            setSeleccionMes({
              claveBase: claveMesActual,
              desfase: desfaseMes === 0 ? -1 : 0,
            })
          }
        >
          <span aria-hidden="true">{desfaseMes === 0 ? "←" : "→"}</span>
          <span>{etiquetaMes}</span>
        </button>
      </div>
      {desfaseMes === 0 ? (
      <form className="formularioFalta" onSubmit={crearFalta}>
        <label className="etiquetaNuevaFalta" htmlFor="conceptoFalta">
          Añadir falta
        </label>
        <div className="accionesFormularioFalta">
          <input
            id="conceptoFalta"
            onChange={(event) => setConceptoFalta(event.target.value)}
            placeholder="Describe la falta"
            type="text"
            value={conceptoFalta}
          />
          <input
            ref={entradaFoto}
            accept="image/*"
            className="entradaFotoOculta"
            onChange={seleccionarFoto}
            type="file"
          />
          <button
            aria-label="Añadir una foto opcional"
            className="botonFotoFalta"
            onClick={() => entradaFoto.current?.click()}
            type="button"
          >
            <Camera size={19} aria-hidden="true" />
          </button>
          <button
            aria-label="Crear falta"
            className="botonCrearFalta"
            disabled={!conceptoFalta.trim() || guardando}
            type="submit"
          >
            <Check size={20} aria-hidden="true" />
          </button>
        </div>
        {fotoPendiente && (
          <div className="fotoPendiente">
            <img
              src={fotoPendiente.url}
              alt={`Foto seleccionada: ${fotoPendiente.nombre}`}
            />
            <span>{fotoPendiente.nombre}</span>
            <button
              aria-label="Quitar foto"
              onClick={() => {
                setFotoPendiente(null);
                if (entradaFoto.current) entradaFoto.current.value = "";
              }}
              type="button"
            >
              <X size={15} aria-hidden="true" />
            </button>
          </div>
        )}
        {error && (
          <p className="errorFaltas" role="alert">
            {error}
          </p>
        )}
      </form>
      ) : (
        <p className="avisoMesArchivado">Mes cerrado: solo consulta.</p>
      )}
      <div
        className="pestanasFaltas"
        role="tablist"
        aria-label="Estado de las faltas"
      >
        <button
          aria-selected={pestanaActiva === "confirmadas"}
          className={`pestanaFalta${pestanaActiva === "confirmadas" ? " pestanaActiva" : ""}`}
          onClick={() => setPestanaActiva("confirmadas")}
          role="tab"
          type="button"
        >
          <span>Confirmadas</span>
          <span className="contadorPestana">{confirmadas.length}</span>
        </button>
        <button
          aria-selected={pestanaActiva === "pendientes"}
          className={`pestanaFalta${pestanaActiva === "pendientes" ? " pestanaActiva" : ""}`}
          onClick={() => setPestanaActiva("pendientes")}
          role="tab"
          type="button"
        >
          <span>Pendientes</span>
          <span className="contadorPestana">{pendientes.length}</span>
        </button>
      </div>
      <div className="listaFaltas" role="tabpanel">
        {cargando && <p className="listaFaltasVacia">Cargando faltas…</p>}
        {!cargando &&
          faltasVisibles.map((falta) => {
            const expandida = faltaAbierta === falta.id;
            const aceptadaPor = falta.aceptadaPor ?? [falta.creadaPor];
            const yaAcepto = aceptadaPor.includes(usuarioAutenticado);
            const rechazadaPor = falta.rechazadaPor ?? [];
            const yaRechazo = rechazadaPor.includes(usuarioAutenticado);
            const puedeEliminar =
              falta.estado === "pendiente" &&
              falta.creadaPor === usuarioAutenticado &&
              rechazadaPor.length === 0;
            return (
              <article className="elementoFalta" key={falta.id}>
                <div className="filaResumenFalta">
                  <button
                    aria-controls={`detalle-falta-${falta.id}`}
                    aria-expanded={expandida}
                    className="resumenFalta"
                    onClick={() => setFaltaAbierta(expandida ? null : falta.id)}
                    type="button"
                  >
                    <span>{falta.concepto}</span>
                    <ChevronDown
                      className={
                        expandida ? "flechaFalta flechaAbierta" : "flechaFalta"
                      }
                      size={19}
                      aria-hidden="true"
                    />
                  </button>
                  {puedeEliminar && (
                    <button
                      aria-label="Eliminar esta falta"
                      className="botonEliminarFalta"
                      disabled={guardando}
                      onClick={() => eliminarFalta(falta.id)}
                      title="Eliminar falta"
                      type="button"
                    >
                      <X size={18} aria-hidden="true" />
                    </button>
                  )}
                </div>
                {expandida && (
                  <div
                    className="detalleFalta"
                    id={`detalle-falta-${falta.id}`}
                  >
                    <p>
                      <strong>Falta de:</strong> {falta.usuario}
                    </p>
                    <p>
                      <strong>Añadida por:</strong> {falta.creadaPor}
                    </p>
                    <p>
                      <strong>Aceptaciones:</strong> {aceptadaPor.join(", ")} (
                      {aceptadaPor.length}/2)
                    </p>
                    <p>
                      <strong>Rechazos:</strong> {rechazadaPor.join(", ") || "Ninguno"} (
                      {rechazadaPor.length}/2)
                    </p>
                    {falta.creadaEn && (
                      <time dateTime={falta.creadaEn}>
                        {new Date(falta.creadaEn).toLocaleString("es-ES")}
                      </time>
                    )}
                    {falta.foto && (
                      <img
                        className="fotoFalta"
                        src={falta.foto.url}
                        alt={falta.foto.nombre}
                      />
                    )}
                    {falta.estado === "pendiente" &&
                      (desfaseMes === -1 ? (
                        <p className="mensajeAceptacion">Mes cerrado: solo consulta.</p>
                      ) : yaAcepto ? (
                        <p className="mensajeAceptacion">
                          Tu aceptación ya está registrada.
                        </p>
                      ) : yaRechazo ? (
                        <p className="mensajeAceptacion">
                          Tu rechazo ya está registrado.
                        </p>
                      ) : (
                        <div className="accionesDecisionFalta">
                          <button
                            className="botonAceptarFalta"
                            disabled={guardando}
                            onClick={() => aceptarFalta(falta.id)}
                            type="button"
                          >
                            <Check size={17} aria-hidden="true" /> Aceptar falta
                          </button>
                          <button
                            className="botonRechazarFalta"
                            disabled={guardando}
                            onClick={() => rechazarFalta(falta.id)}
                            type="button"
                          >
                            <X size={17} aria-hidden="true" /> Rechazar
                          </button>
                        </div>
                      ))}
                  </div>
                )}
              </article>
            );
          })}
        {!cargando && faltasVisibles.length === 0 && (
          <p className="listaFaltasVacia">
            {pestanaActiva === "confirmadas"
              ? "No hay faltas confirmadas en este mes."
              : "No hay faltas pendientes en este mes."}
          </p>
        )}
      </div>
    </section>
  );
}




