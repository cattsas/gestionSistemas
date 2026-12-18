import bcrypt from "bcryptjs";
import prisma from "@/lib/prisma";
import { getSession } from "@/lib/auth/getSession";
import { ApiError } from "@/lib/api/respond";

/**
 * Exige la contrasena de quien esta logueado para una accion sensible sobre
 * usuarios (crear, modificar, borrar). Es la propia, no la del usuario
 * afectado: sirve para probar que sos vos y no alguien con la sesion abierta.
 * Devuelve el usuario logueado. `campo` es el nombre del campo del formulario
 * al que se le asigna el error.
 */
export async function exigirPassActual(pass, campo = "pass") {
  const session = await getSession();
  if (!session) throw new ApiError("UNAUTHENTICATED", "Sesión requerida");

  const actual = await prisma.usuario.findUnique({ where: { id: Number(session.sub) } });
  const valido = actual && (await bcrypt.compare(typeof pass === "string" ? pass : "", actual.pass));

  if (!valido) {
    throw new ApiError("VALIDATION", "Contraseña incorrecta", { [campo]: "Contraseña incorrecta" });
  }
  return actual;
}
