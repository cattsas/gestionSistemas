/**
 * La sesion (JWT) solo prueba que el token lo firmamos nosotros; no sabe si el
 * usuario sigue existiendo. Sin esta comprobacion, un usuario borrado seguia
 * operando hasta 8 horas, lo que dura el token.
 *
 * Se consulta la base, pero con un cache corto: el middleware corre en cada
 * request y no hace falta una consulta por cada uno. Un usuario borrado
 * pierde el acceso, como mucho, VIGENCIA_TTL_MS despues.
 */
import prisma from "@/lib/prisma";

export const VIGENCIA_TTL_MS = 15_000;

// id de usuario -> { nombre (null si no existe), hasta }
const cache = new Map();

/** Solo para los tests. */
export function olvidarVigencia() {
  cache.clear();
}

/**
 * true si el usuario de la sesion sigue existiendo (y con el mismo nombre: si
 * lo renombraron, hay que volver a entrar para que lo que se registre a su
 * nombre sea correcto).
 *
 * Si la base no responde NO se corta la sesion: no se puede saber, y el
 * request va a fallar de todos modos por su cuenta con un error mas claro.
 */
export async function usuarioVigente(session, ahora = Date.now()) {
  const id = Number.parseInt(session?.sub, 10);
  if (!Number.isInteger(id) || id <= 0) return false;

  let nombre;
  const guardado = cache.get(id);
  if (guardado && guardado.hasta > ahora) {
    nombre = guardado.nombre;
  } else {
    try {
      const fila = await prisma.usuario.findUnique({ where: { id }, select: { usuario: true } });
      nombre = fila?.usuario ?? null;
    } catch (error) {
      console.error("[auth] no se pudo verificar el usuario de la sesion", error);
      return true;
    }
    cache.set(id, { nombre, hasta: ahora + VIGENCIA_TTL_MS });
  }

  return nombre !== null && nombre === session.usuario;
}
