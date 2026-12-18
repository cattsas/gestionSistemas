import { ApiError, handleError, ok, parseId, readJson } from "@/lib/api/respond";
import { item } from "@/lib/api/crudRoute";
import { exigirPassActual } from "@/lib/auth/reauth";
import { remove, update } from "@/lib/services/crud";

// bcryptjs es JS puro, pero la ruta consulta la base: runtime Node, no Edge.
export const runtime = "nodejs";

export const { GET } = item("usuario");

/**
 * Modificar un usuario (por ejemplo, su contrasena) reautentica a quien esta
 * logueado, igual que crearlo o borrarlo. Antes usaba el PUT generico: con
 * cualquier sesion abierta se podia cambiar la clave de otro usuario sin
 * volver a probar la propia.
 */
export async function PUT(request, context) {
  let id;
  try {
    id = parseId((await context.params).id);
    const { confirmarPass, ...body } = await readJson(request);
    await exigirPassActual(confirmarPass, "confirmarPass");
    return ok(await update("usuario", id, body), { message: "Usuario actualizado" });
  } catch (error) {
    return handleError(error, { label: "usuario", id });
  }
}

/**
 * Borrar un usuario reautentica a quien esta logueado: hay que probar que sos
 * vos con tu propia contrasena, no la del usuario que se borra. Por eso no
 * usa el factory generico como GET.
 */
export async function DELETE(request, context) {
  let id;
  try {
    id = parseId((await context.params).id);
    const { pass } = await readJson(request);
    const actual = await exigirPassActual(pass, "pass");

    if (actual.id === id) {
      throw new ApiError("CONFLICT", "No podés eliminar tu propio usuario");
    }

    return ok(await remove("usuario", id), { message: "Usuario eliminado" });
  } catch (error) {
    return handleError(error, { label: "usuario", id });
  }
}
