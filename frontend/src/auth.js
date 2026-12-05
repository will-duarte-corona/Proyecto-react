const TOKEN_KEY = "proyectoReact.apiToken";

async function solicitarApi(ruta, { method = "GET", body, authenticated = true } = {}) {
  const headers = {};
  const token = authenticated ? localStorage.getItem(TOKEN_KEY) : null;
  if (token) headers.Authorization = `Token ${token}`;
  if (body !== undefined) headers["Content-Type"] = "application/json";

  const response = await fetch(`/api/${ruta}`, {
    method,
    headers,
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const data = response.status === 204 ? null : await response.json().catch(() => ({}));

  if (!response.ok) {
    const detalle = typeof data?.detail === "string"
      ? data.detail
      : Object.values(data ?? {}).flat(Infinity).find((valor) => typeof valor === "string");
    const error = new Error(detalle || "No se pudo completar la solicitud.");
    error.status = response.status;
    throw error;
  }
  return data;
}

function guardarSesion(data) {
  localStorage.setItem(TOKEN_KEY, data.token);
  return data.usuario;
}

export async function initializeAuth() {
  const token = localStorage.getItem(TOKEN_KEY);
  if (!token) return null;
  try {
    const data = await solicitarApi("auth/me/");
    return data.usuario;
  } catch (error) {
    if (error.status === 401 || error.status === 403) localStorage.removeItem(TOKEN_KEY);
    return null;
  }
}

export function obtenerUsuarios() {
  return solicitarApi("auth/usuarios/", { authenticated: false });
}

export async function login(username, password) {
  const data = await solicitarApi("auth/login/", {
    method: "POST",
    body: { username, password },
    authenticated: false,
  });
  return guardarSesion(data);
}

export async function crearContrasena(username, password) {
  const data = await solicitarApi("auth/primer-acceso/", {
    method: "POST",
    body: { username, password },
    authenticated: false,
  });
  return guardarSesion(data);
}

export async function logout() {
  const token = localStorage.getItem(TOKEN_KEY);
  try {
    if (token) {
      await fetch("/api/auth/logout/", {
        method: "POST",
        headers: { Authorization: `Token ${token}` },
      });
    }
  } finally {
    localStorage.removeItem(TOKEN_KEY);
  }
}

export function obtenerFaltas(usuario) {
  const filtro = usuario ? `?usuario=${encodeURIComponent(usuario)}` : "";
  return solicitarApi(`faltas/${filtro}`);
}

export function crearFaltaApi(falta) {
  return solicitarApi("faltas/", { method: "POST", body: falta });
}

export function aceptarFaltaApi(id) {
  return solicitarApi(`faltas/${encodeURIComponent(id)}/aceptar/`, { method: "POST", body: {} });
}

export function rechazarFaltaApi(id) {
  return solicitarApi(`faltas/${encodeURIComponent(id)}/rechazar/`, { method: "POST", body: {} });
}

export function eliminarFaltaApi(id) {
  return solicitarApi(`faltas/${encodeURIComponent(id)}/`, { method: "DELETE" });
}

export function obtenerListaCompra() {
  return solicitarApi("lista-compra/");
}

export function crearProductoCompra(nombre) {
  return solicitarApi("lista-compra/", { method: "POST", body: { nombre } });
}

export function eliminarProductoCompra(id) {
  return solicitarApi(`lista-compra/${encodeURIComponent(id)}/`, { method: "DELETE" });
}

export function obtenerClavePush() {
  return solicitarApi("push/public-key/", { authenticated: false });
}

export function guardarSuscripcionPush(subscription) {
  return solicitarApi("push/subscription/", { method: "POST", body: subscription.toJSON() });
}

export function eliminarSuscripcionPush(endpoint) {
  return solicitarApi("push/subscription/", { method: "DELETE", body: { endpoint } });
}

export function obtenerUsuariosBloqueados() {
  return solicitarApi("admin/usuarios-bloqueados/");
}

export function desbloquearUsuario(username) {
  return solicitarApi(`admin/usuarios/${encodeURIComponent(username)}/desbloquear/`, {
    method: "POST",
    body: {},
  });
}
