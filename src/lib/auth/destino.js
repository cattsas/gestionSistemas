/**
 * Destino al que volver despues de iniciar sesion.
 *
 * El login recibe `?next=` por URL, asi que cualquiera puede armar un enlace
 * con un valor propio. Solo se acepta una ruta interna del dashboard: una URL
 * absoluta, "//otro-sitio" o una con barras invertidas (que el navegador
 * trata como "/") mandarian al usuario a otro dominio justo despues de
 * autenticarse. Sin dependencias de servidor: lo usa un Client Component.
 */
export function destinoSeguro(valor, porDefecto = "/dashboard") {
  if (typeof valor !== "string") return porDefecto;
  if (!/^\/dashboard(?:[/?#]|$)/.test(valor)) return porDefecto;
  if (/[\\\u0000-\u001f]/.test(valor) || valor.includes("://")) return porDefecto;
  return valor;
}
