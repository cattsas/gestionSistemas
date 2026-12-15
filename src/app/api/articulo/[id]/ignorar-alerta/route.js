import { handleError, ok, parseId } from "@/lib/api/respond";
import { ignorarAlertaStock } from "@/lib/services/articulo";

/** POST /api/articulo/[id]/ignorar-alerta: no volver a avisar del stock bajo de este articulo. */
export async function POST(request, context) {
  let id;
  try {
    id = parseId((await context.params).id);
    return ok(await ignorarAlertaStock(id), { message: "Alerta de stock ignorada" });
  } catch (error) {
    return handleError(error, { label: "artículo", id });
  }
}
