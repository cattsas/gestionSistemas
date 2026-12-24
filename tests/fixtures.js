import { COOKIE, signSession } from "@/lib/auth/session";
/**
 * Payloads validos e invalidos por entidad, para la suite parametrizada.
 * `sembrarBase` deja creados con id 1: proveedor, empleado, articulo,
 * equipo, mantenimiento y compra.
 */
export const CASOS = {
  proveedor: {
    valido: { nombre: "ACME SRL", domicilio: "Av. Siempreviva 742", telefono: 1145000000 },
    invalido: { nombre: "", domicilio: "", telefono: "no es un numero" },
  },
  empleado: {
    valido: { nombre: "Ana Perez", sector: "Compras" },
    invalido: { nombre: "A", sector: "" },
  },
  articulo: {
    valido: { descripcion: "Fuente 500W", categoria: "fuentes", id_proveedor: 1 },
    invalido: { descripcion: "ab", categoria: "inexistente", id_proveedor: 0 },
  },
  equipo: {
    valido: {
      tipo: "PC",
      so: "Windows 11",
      ram: 8,
      ip: "192.168.0.5",
      empleado: 1,
      observaciones: "",
    },
    invalido: { tipo: "Tostadora", ram: "mucha", ip: "999.999.999.999" },
  },
  mantenimiento: {
    valido: {
      equipo: 1,
      fecha: "2026-05-10",
      tarea: "Limpieza de gabinete",
      realizo: 1,
      observaciones: "ok",
    },
    invalido: { fecha: "no es fecha", tarea: "x", realizo: 0, observaciones: "" },
  },
  dvr: {
    valido: { descripcion: "DVR deposito", ip: "192.168.1.20", user: "admin", pass: "dvr-clave", red24: true, patron: "" },
    invalido: { ip: "999.1.1.1", pass: "", red24: "tal vez", patron: "ab" },
  },
  licencias: {
    valido: { tipo: "licencia", producto: "Office 2021", clave: "AAAAA-BBBBB-CCCCC", vto: "2027-12-31" },
    invalido: { tipo: "otro", producto: "", clave: "", vto: "no es fecha" },
  },
  ajuste: {
    valido: { fecha: "2026-06-01", id_articulo: 1, cantidad: 5, motivo: "Conteo fisico" },
    invalido: { fecha: "ayer", id_articulo: 0, cantidad: 0, motivo: "" },
  },
  compra: {
    valido: { fecha: "2026-03-20", nro_comprobante: "A-0001-00000001", proveedor: 1 },
    invalido: { fecha: "ayer", nro_comprobante: "", proveedor: 0 },
  },
  lista: {
    valido: { compra: 1, articulo: 1, cantidad: 4, precio_unitario: 2500 },
    invalido: { compra: 0, articulo: 0, cantidad: -1, precio_unitario: "gratis" },
  },
  entrega: {
    valido: { fecha: "2026-04-02", id_articulo: 1, id_empleado: 1, cantidad: 1 },
    invalido: { fecha: "", id_articulo: 0, id_empleado: 0, cantidad: 0 },
  },
  usuario: {
    valido: { usuario: "operador1", pass: "unaClaveSegura9" },
    invalido: { usuario: "a b", pass: "corta" },
  },
};

export const ENTIDADES = Object.keys(CASOS);

/** Construye un Request como el que recibiria un route handler. */
export function req(method, body) {
  return new Request("http://test.local/api", {
    method,
    headers: { "Content-Type": "application/json" },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
}

/**
 * Igual que req, pero con la cookie de sesion de `usuario` (lo que hace el
 * navegador tras el login). Para probar lo que depende de quien carga.
 */
export async function reqComo(usuario, method, body) {
  const token = await signSession({ sub: 1, usuario });
  return new Request("http://test.local/api", {
    method,
    headers: { "Content-Type": "application/json", Cookie: `${COOKIE}=${token}` },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
}

/** Segundo argumento de un handler [id]: params es una promesa. */
export function ctx(id) {
  return { params: Promise.resolve({ id: String(id) }) };
}
