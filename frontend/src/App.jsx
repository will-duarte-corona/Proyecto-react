import { useEffect, useState } from "react";
import "./App.css";
import { HomePage } from "./Pages/HomePage";
import { Routes, Route, Navigate } from "react-router";
import { NormasPage } from "./Pages/NormasPage";
import { LimpiezaSemanal } from "./Pages/LimpiezaSemanal";
import { UsuariosBloqueadosPage } from "./Pages/UsuariosBloqueadosPage";
import { ListaCompraPage } from "./Pages/ListaCompraPage";
import { LoginPage } from "./Pages/LoginPage";
import { Header } from "./Componentes/Header";
import { crearContrasena, initializeAuth, login, logout } from "./auth";

function App() {
  const [usuario, setUsuario] = useState(null);
  const [cargando, setCargando] = useState(true);
  const [avisoPendientesCerrado, setAvisoPendientesCerrado] = useState(false);

  useEffect(() => {
    let activa = true;
    initializeAuth()
      .then((nombre) => { if (activa) setUsuario(nombre); })
      .finally(() => { if (activa) setCargando(false); });
    return () => { activa = false; };
  }, []);

  async function iniciarSesion(nombre, contraseña) {
    const usuarioAutenticado = await login(nombre, contraseña);
    setAvisoPendientesCerrado(false);
    setUsuario(usuarioAutenticado);
    return usuarioAutenticado;
  }

  async function crearCuenta(nombre, contraseña) {
    const usuarioAutenticado = await crearContrasena(nombre, contraseña);
    setAvisoPendientesCerrado(false);
    setUsuario(usuarioAutenticado);
    return usuarioAutenticado;
  }

  function cerrarSesion() {
    setAvisoPendientesCerrado(false);
    setUsuario(null);
    void logout();
  }

  if (cargando) {
    return <main className="pantallaCarga">Preparando tu espacio…</main>;
  }

  if (!usuario) {
    return <LoginPage onLogin={iniciarSesion} onCreatePassword={crearCuenta} />;
  }

  return (
    <div className="aplicacion">
      <Header usuario={usuario} onLogout={cerrarSesion} />
      <Routes>
        <Route
          path="/"
          element={
            <HomePage
              usuario={usuario}
              avisoPendientesCerrado={avisoPendientesCerrado}
              onCerrarAvisoPendientes={() => setAvisoPendientesCerrado(true)}
            />
          }
        />
        <Route path="/limpiezaSemanal" element={<LimpiezaSemanal />} />
        <Route path="/normas" element={<NormasPage />} />
        <Route path="/lista-compra" element={<ListaCompraPage />} />
        {usuario === "admin" && (
          <Route path="/usuarios-bloqueados" element={<UsuariosBloqueadosPage />} />
        )}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </div>
  );
}

export default App;
