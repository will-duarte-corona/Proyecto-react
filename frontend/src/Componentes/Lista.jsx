import "./Lista.css";

export function Lista({ listaOrdenada, subtitulo, array }) {
  function TipoLista({ children }) {
    return listaOrdenada ? <ol start={1}>{children}</ol> : <ul>{children}</ul>;
  }
  return (
    <>
      <TipoLista>
        <h2>{subtitulo}</h2>
        {array.map((elementos, indice) => {
          return (
            <li key={indice}>
              <p>{elementos}</p>
            </li>
          );
        })}
      </TipoLista>
    </>
  );
}
