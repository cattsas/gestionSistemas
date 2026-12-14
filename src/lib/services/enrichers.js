/**
 * Campos calculados que necesitan consultar la base.
 *
 * Viven aca y no en los descriptores porque estos importan solo zod: si
 * importaran Prisma dejarian de poder usarse en el navegador.
 *
 * Reciben TODAS las filas de una vez, para poder resolverlas en una consulta
 * agregada en lugar de una por fila.
 */
import { getStockMap } from "@/lib/calcStock";
import prisma from "@/lib/prisma";
import { getEntity } from "@/lib/entities";
import { labelOf } from "@/lib/entities/helpers";

export const ENRICHERS = {
  equipo: async (rows) => {
    if (rows.length === 0) return rows;
    // Vienen del mas nuevo al mas viejo: distinct se queda con el primero de
    // cada equipo.
    const ultimos = await prisma.mantenimiento.findMany({
      where: { equipo: { in: rows.map((row) => row.id) } },
      orderBy: [{ fecha: "desc" }, { id: "desc" }],
      distinct: ["equipo"],
    });
    const porEquipo = new Map(ultimos.map((m) => [m.equipo, m]));
    return rows.map((row) => {
      const ultimo = porEquipo.get(row.id);
      return {
        ...row,
        ultimo_mantenimiento: ultimo ? labelOf(getEntity("mantenimiento"), ultimo) : null,
        ultimo_mantenimiento_id: ultimo?.id ?? null,
      };
    });
  },
  articulo: async (rows) => {
    if (rows.length === 0) return rows;
    const stock = await getStockMap();
    return rows.map((row) => ({ ...row, stock: stock.get(row.id) ?? 0 }));
  },
};

export function enrich(entityName, rows) {
  const fn = ENRICHERS[entityName];
  return fn ? fn(rows) : rows;
}
