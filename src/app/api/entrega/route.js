import { usuarioDe } from "@/lib/auth/session";
import { collection } from "@/lib/api/crudRoute";
import { handleError, ok, readJson } from "@/lib/api/respond";
import { getAlertaStockBajo } from "@/lib/calcStock";
import * as crud from "@/lib/services/crud";

export const { GET } = collection("entrega");

/**
 * Cada entrega resta su `cantidad` (por defecto 1) al stock del articulo. Que haya stock lo verifica la
 * guarda de crud.create (ver services/stockGuard), dentro de la transaccion:
 * hacerlo aca antes dejaba pasar dos entregas simultaneas de la ultima unidad.
 */
export async function POST(request) {
  try {
    const creada = await crud.create("entrega", await readJson(request), {
      usuario: await usuarioDe(request),
    });
    // Si esta entrega deja al articulo con poco stock, el formulario lo
    // muestra en un modal antes de volver al listado.
    const alerta = await getAlertaStockBajo(creada.id_articulo);
    return ok(alerta ? { ...creada, alerta_stock: alerta } : creada, { status: 201 });
  } catch (error) {
    return handleError(error, { label: "entrega" });
  }
}
