import { handleError, ok, readJson } from "@/lib/api/respond";
import { collection } from "@/lib/api/crudRoute";
import { exigirPassActual } from "@/lib/auth/reauth";
import { create } from "@/lib/services/crud";

// bcryptjs es JS puro, pero la ruta consulta la base: runtime Node, no Edge.
export const runtime = "nodejs";

export const { GET } = collection("usuario");

/**
 * Crear un usuario reautentica a quien esta logueado: la contrasena que se
 * confirma es la propia, no la del usuario nuevo, igual que al borrar.
 */
export async function POST(request) {
  try {
    const { confirmarPass, ...body } = await readJson(request);
    await exigirPassActual(confirmarPass, "confirmarPass");
    return ok(await create("usuario", body), { status: 201 });
  } catch (error) {
    return handleError(error, { label: "usuario" });
  }
}
