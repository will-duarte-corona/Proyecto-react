import { useEffect, useState } from "react";
import { ShoppingBasket, Trash2 } from "lucide-react";
import {
  crearProductoCompra,
  eliminarProductoCompra,
  obtenerListaCompra,
} from "../auth";
import "./ListaCompraPage.css";

export function ListaCompraPage() {
  const [productos, setProductos] = useState([]);
  const [nombre, setNombre] = useState("");
  const [cargando, setCargando] = useState(true);
  const [ocupado, setOcupado] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    let activa = true;
    obtenerListaCompra()
      .then((lista) => {
        if (activa) setProductos(lista);
      })
      .catch((fallo) => {
        if (activa) setError(fallo.message || "No se pudo cargar la lista.");
      })
      .finally(() => {
        if (activa) setCargando(false);
      });
    return () => {
      activa = false;
    };
  }, []);

  async function añadirProducto(event) {
    event.preventDefault();
    const texto = nombre.trim();
    if (!texto || ocupado) return;
    setOcupado(true);
    setError("");
    try {
      const producto = await crearProductoCompra(texto);
      setProductos((actuales) => [...actuales, producto]);
      setNombre("");
    } catch (fallo) {
      setError(fallo.message || "No se pudo añadir el producto.");
    } finally {
      setOcupado(false);
    }
  }

  async function borrarProducto(id) {
    if (ocupado) return;
    setOcupado(true);
    setError("");
    try {
      await eliminarProductoCompra(id);
      setProductos((actuales) =>
        actuales.filter((producto) => producto.id !== id),
      );
    } catch (fallo) {
      setError(fallo.message || "No se pudo borrar el producto.");
    } finally {
      setOcupado(false);
    }
  }

  return (
    <main className="paginaListaCompra">
      <section className="panelListaCompra" aria-labelledby="tituloListaCompra">
        <div className="encabezadoListaCompra">
          <span className="iconoListaCompra" aria-hidden="true">
            <ShoppingBasket size={22} />
          </span>
          <div>
            <h1 id="tituloListaCompra">Lista de la compra</h1>
            <p>¿Que hace falta en casa?.</p>
          </div>
        </div>

        <form className="formularioListaCompra" onSubmit={añadirProducto}>
          <label className="soloLectores" htmlFor="nuevoProducto">
            Producto
          </label>
          <input
            autoComplete="off"
            id="nuevoProducto"
            maxLength={160}
            onChange={(event) => setNombre(event.target.value)}
            placeholder="Añadir un producto…"
            value={nombre}
          />
          <button disabled={!nombre.trim() || ocupado} type="submit">
            Añadir
          </button>
        </form>

        {error && (
          <p className="errorListaCompra" role="alert">
            {error}
          </p>
        )}

        <ul className="productosCompra" aria-live="polite">
          {productos.map((producto) => (
            <li className="productoCompra" key={producto.id}>
              <span>{producto.nombre}</span>
              <button
                aria-label={`Borrar ${producto.nombre}`}
                disabled={ocupado}
                onClick={() => borrarProducto(producto.id)}
                title="Borrar producto"
                type="button"
              >
                <Trash2 size={17} aria-hidden="true" />
              </button>
            </li>
          ))}
        </ul>

        {!cargando && productos.length === 0 && !error && (
          <p className="listaCompraVacia">
            Todavía no hay productos. Añade el primero.
          </p>
        )}
        {cargando && <p className="listaCompraVacia">Cargando lista…</p>}
      </section>
    </main>
  );
}
