/**
 * Guarda contra el stock negativo.
 *
 * El stock no es una columna: sale de stock_inicial + compras - entregas +
 * ajustes. Por eso cualquier operacion que lo reduzca (entregar, achicar o
 * borrar una linea de compra, borrar una compra entera, restar con un ajuste)
 * puede dejarlo por debajo de 0. Aca se decide, para cada entidad, que
 * articulos pueden haber bajado, y se verifica dentro de la misma transaccion
 * de la escritura: si queda negativo se lanza y todo se deshace.
 *
 * Concurrencia: antes de escribir se bloquea la fila del articulo (FOR UPDATE)
 * y la transaccion corre en READ COMMITTED. Asi, dos operaciones sobre el
 * mismo articulo se serializan, y la segunda calcula el stock viendo lo que la
 * primera ya confirmo. Sin esto, dos entregas simultaneas de la ultima unidad
 * pasaban las dos.
 *
 * Solo para el servidor: los descriptores no pueden importar Prisma.
 */
import { ApiError } from "@/lib/api/respond";
import { getStockRestante } from "@/lib/calcStock";

/** Nivel de aislamiento para las transacciones que usan la guarda. */
export const AISLAMIENTO = "ReadCommitted";

const unicos = (ids) => [...new Set(ids.filter((id) => Number.isInteger(id)))];

// Por entidad y accion: que articulos pueden haber perdido stock.
// `data` es lo que se va a escribir; `previo` es la fila antes del cambio (o
// la fila borrada, en "remove").
const REGLAS = {
  entrega: {
    create: ({ data }) => [data.id_articulo],
    // Editar una entrega baja el stock si cambia de articulo o si entrega mas unidades.
    update: ({ data, previo }) =>
      data.id_articulo !== previo.id_articulo || data.cantidad > previo.cantidad
        ? [data.id_articulo]
        : [],
    remove: () => [],
  },
  lista: {
    create: () => [],
    update: ({ data, previo }) =>
      data.articulo === previo.articulo
        ? data.cantidad < previo.cantidad
          ? [previo.articulo]
          : []
        : [previo.articulo],
    remove: ({ previo }) => [previo.articulo],
  },
  compra: {
    // Borrar la compra borra sus lineas en cascada: hay que mirar cuales eran.
    remove: async ({ previo, tx }) => {
      const lineas = await tx.lista.findMany({
        where: { compra: previo.id },
        select: { articulo: true },
      });
      return lineas.map((l) => l.articulo);
    },
  },
  ajuste: {
    create: ({ data }) => (data.cantidad < 0 ? [data.id_articulo] : []),
    update: ({ data, previo }) =>
      data.id_articulo === previo.id_articulo
        ? data.cantidad < previo.cantidad
          ? [data.id_articulo]
          : []
        : [
            ...(previo.cantidad > 0 ? [previo.id_articulo] : []),
            ...(data.cantidad < 0 ? [data.id_articulo] : []),
          ],
    remove: ({ previo }) => (previo.cantidad > 0 ? [previo.id_articulo] : []),
  },
};

/** true si alguna operacion de esta entidad puede reducir el stock. */
export function tieneGuarda(nombre) {
  return nombre in REGLAS;
}

/** Opciones de $transaction para las entidades con guarda. */
export function opcionesTransaccion(nombre) {
  // maxWait/timeout: las operaciones sobre el mismo articulo se serializan con
  // FOR UPDATE, asi que varias a la vez esperan turno. Con los 2 s por defecto
  // de Prisma, una rafaga fallaba con "Unable to start a transaction".
  return tieneGuarda(nombre)
    ? { isolationLevel: AISLAMIENTO, maxWait: 15000, timeout: 15000 }
    : undefined;
}

/** Articulos que la operacion puede haber dejado con menos stock. */
export async function articulosAfectados(nombre, accion, { data, previo, tx }) {
  const regla = REGLAS[nombre]?.[accion];
  if (!regla) return [];
  return unicos(await regla({ data, previo, tx })).sort((a, b) => a - b);
}

/** Bloquea las filas de esos articulos hasta que termine la transaccion. */
export async function bloquear(tx, ids) {
  // En orden creciente: dos transacciones que toquen los mismos articulos los
  // piden en el mismo orden y no se traban entre si.
  for (const id of ids) {
    await tx.$queryRaw`SELECT id FROM articulo WHERE id = ${id} FOR UPDATE`;
  }
}

/** Lanza si alguno de esos articulos quedo con stock negativo. */
export async function verificar(nombre, tx, ids) {
  for (const id of ids) {
    const stock = await getStockRestante(id, tx);
    if (stock >= 0) continue;

    // Entregar sin stock es un error del campo "articulo", como siempre.
    if (nombre === "entrega") {
      throw new ApiError("VALIDATION", "Hay campos con errores", {
        id_articulo: "No hay stock suficiente para entregar esa cantidad",
      });
    }

    const articulo = await tx.articulo.findUnique({
      where: { id },
      select: { descripcion: true },
    });
    throw new ApiError(
      "CONFLICT",
      `No se puede completar: "${articulo?.descripcion ?? `#${id}`}" (#${id}) quedaría con stock negativo (${stock}).`
    );
  }
}
