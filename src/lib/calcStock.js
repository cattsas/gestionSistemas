import prisma from "@/lib/prisma";

/**
 * Stock = stock_inicial + compras - SUM(cantidad de entregas) + ajustes.
 *
 * Stock de todos los articulos en pocas consultas.
 *
 * Antes se hacia una funcion por articulo dentro de un map, y cada llamada
 * disparaba 3 consultas: con N articulos eran 3N viajes a la base.
 */
export async function getStockMap() {
  const [articulos, comprado, entregado, ajustado] = await Promise.all([
    prisma.articulo.findMany({ select: { id: true, stock_inicial: true } }),
    prisma.lista.groupBy({ by: ["articulo"], _sum: { cantidad: true } }),
    prisma.entrega.groupBy({ by: ["id_articulo"], _sum: { cantidad: true } }),
    prisma.ajuste.groupBy({ by: ["id_articulo"], _sum: { cantidad: true } }),
  ]);

  const stock = new Map();
  // El stock inicial se carga a mano una sola vez, al alta del articulo: es
  // el punto de partida sobre el que se suman compras y se restan entregas.
  for (const a of articulos) stock.set(a.id, a.stock_inicial ?? 0);
  for (const c of comprado) {
    stock.set(c.articulo, (stock.get(c.articulo) ?? 0) + (c._sum.cantidad ?? 0));
  }
  for (const e of entregado) {
    stock.set(e.id_articulo, (stock.get(e.id_articulo) ?? 0) - (e._sum.cantidad ?? 0));
  }
  // Los ajustes manuales suman (cantidad > 0) o restan (cantidad < 0).
  for (const a of ajustado) {
    stock.set(a.id_articulo, (stock.get(a.id_articulo) ?? 0) + (a._sum.cantidad ?? 0));
  }
  return stock;
}

/** Con esta cantidad o menos se avisa que un articulo esta por agotarse. */
export const STOCK_BAJO = 2;

/**
 * Articulos con stock bajo (incluye los que estan en 0), del mas urgente al
 * menos. Sale de dos consultas mas la del catalogo, sin recorrer articulo por
 * articulo.
 */
export async function getArticulosStockBajo() {
  const [stock, articulos] = await Promise.all([
    getStockMap(),
    // Los que se marcaron para ignorar no vuelven a aparecer en el aviso.
    prisma.articulo.findMany({
      where: { ignorar_alerta_stock: false },
      select: { id: true, descripcion: true },
    }),
  ]);

  return articulos
    .map((a) => ({ ...a, stock: stock.get(a.id) ?? 0 }))
    .filter((a) => a.stock <= STOCK_BAJO)
    .sort((a, b) => a.stock - b.stock || a.id - b.id);
}

/**
 * Aviso para mostrar tras una entrega: { id, descripcion, stock } si lo que
 * le queda al articulo es STOCK_BAJO o menos, null si no hay nada que avisar
 * (tambien si el articulo esta marcado para ignorar su alerta).
 */
export async function getAlertaStockBajo(id) {
  const [stock, articulo] = await Promise.all([
    getStockRestante(id),
    prisma.articulo.findUnique({
      where: { id },
      select: { id: true, descripcion: true, ignorar_alerta_stock: true },
    }),
  ]);
  if (!articulo || articulo.ignorar_alerta_stock || stock > STOCK_BAJO) return null;
  return { id: articulo.id, descripcion: articulo.descripcion, stock };
}

/**
 * Stock de un articulo puntual. Un articulo sin movimientos da 0, no error.
 * `client` permite calcularlo dentro de una transaccion (ver stockGuard), que
 * es donde hace falta ver los movimientos recien escritos.
 */
export async function getStockRestante(id, client = prisma) {
  const [articulo, comprado, entregado, ajustado] = await Promise.all([
    client.articulo.findUnique({ where: { id }, select: { stock_inicial: true } }),
    client.lista.aggregate({ where: { articulo: id }, _sum: { cantidad: true } }),
    client.entrega.aggregate({ where: { id_articulo: id }, _sum: { cantidad: true } }),
    client.ajuste.aggregate({ where: { id_articulo: id }, _sum: { cantidad: true } }),
  ]);

  return (
    (articulo?.stock_inicial ?? 0) +
    (comprado._sum.cantidad ?? 0) -
    (entregado._sum.cantidad ?? 0) +
    (ajustado._sum.cantidad ?? 0)
  );
}

export default getStockRestante;
