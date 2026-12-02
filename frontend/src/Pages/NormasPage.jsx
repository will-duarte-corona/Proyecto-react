import { Lista } from "../Componentes/Lista";
import imagenNormas from "../assets/Normas.jpg";
import "./NormasPage.css";
export function NormasPage() {
  let arrayNormas = [
    "Cada vez que se cocine limpiar platos, placa y utensilios",
    "Llevar los platos de la sala a la cocina",
    "Pasar trapo a la mesa de la sala si esta sucia",
    "Dar de comer y beber a los conejos",
    " Quien use la manta la dobla",
    "Limpiar lavamanos si se ensucia",
    "Guardar platos y utensilios secos",
    "Quien trae amigos limpia lo que ensucien",
  ];

  return (
    <div className="paginaContenidoNormas">
      <Lista
        listaOrdenada={true}
        subtitulo="Normas Diarias"
        array={arrayNormas}
      />
      <img
        className="imagenNormas"
        src={imagenNormas}
        alt="Normas de la casa"
      />
    </div>
  );
}
