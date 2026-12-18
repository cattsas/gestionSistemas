import { item } from "@/lib/api/crudRoute";
import { handleError, ok, parseId, readJson } from "@/lib/api/respond";
import { getAlertaStockBajo } from "@/lib/calcStock";
import * as crud from "@/lib/services/crud";

export const { GET, DELETE } = item("entrega");

/**
 * Editar una entrega solo exige stock si cambia de articulo: si es el mismo
 * de siempre, esta entrega ya esta descontada de su stock actual. Eso lo
 * resuelve la guarda de crud.update (ver services/stockGuard).
 */
export async function PUT(request, context) {
  let id;
  try {
    id = parseId((await context.params).id);
    const raw = await readJson(request);
    const previa = await crud.getOne("entrega", id);
    const actualizada = await crud.update("entrega", id, raw);

    // Solo avisa si la edicion movio la entrega a otro articulo: cambiar la
    // fecha o el empleado no altera ningun stock.
    const alerta =
      previa.id_articulo !== actualizada.id_articulo
        ? await getAlertaStockBajo(actualizada.id_articulo)
        : null;
    return ok(alerta ? { ...actualizada, alerta_stock: alerta } : actualizada, {
      message: "Entrega actualizada",
    });
  } catch (error) {
    return handleError(error, { label: "entrega", id });
  }
}
