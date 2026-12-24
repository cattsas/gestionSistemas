import { z } from "zod";

// Un string vacio o el centinela de "sin asignar" tienen que llegar como null,
// no como 0 ni como "".
export const opcionalTexto = (max) =>
  z
    .string()
    .trim()
    .max(max, `Máximo ${max} caracteres`)
    .optional()
    .nullable()
    .transform((v) => (v === "" ? null : v));

// IPv4. El mensaje de ejemplo es el mismo en todas las entidades que la usan.
export const ipv4 = (requerida) => {
  const valida = (v) => z.string().ip({ version: "v4" }).safeParse(v).success;
  return requerida
    ? z.string().trim().min(1, "Ingrese una IP").refine(valida, { message: "IP inválida (ej: 192.168.1.10)" })
    : z
        .string()
        .trim()
        .optional()
        .nullable()
        .transform((v) => (v === "" ? null : v))
        .refine((v) => v === null || v === undefined || valida(v), {
          message: "IP inválida (ej: 192.168.1.10)",
        });
};

// Entero opcional: vacio, null o ausente llegan como null (z.coerce.number
// convertiria el "" en 0).
export const opcionalEntero = (max = 2147483647) =>
  z.preprocess(
    (v) => (v === "" || v === undefined || v === null ? null : v),
    z.coerce
      .number({ invalid_type_error: "Debe ser un número" })
      .int("Debe ser un entero")
      .min(0, "No puede ser negativo")
      .max(max, "Número demasiado grande")
      .nullable()
  );

// IPv4 con puerto opcional ("192.168.1.10" o "192.168.1.10:8080"), como se
// cargan las IP de los DVR. Entra en VARCHAR(20): 15 de la IP + ":" + 4 digitos
// del puerto; los puertos de 5 digitos solo caben con IP corta.
export const ipv4ConPuerto = (max = 20) =>
  z
    .string()
    .trim()
    .min(1, "Ingrese una IP")
    .max(max, `Máximo ${max} caracteres`)
    .refine(
      (v) => {
        const [ip, puerto, ...resto] = v.split(":");
        if (resto.length > 0) return false;
        if (!z.string().ip({ version: "v4" }).safeParse(ip).success) return false;
        if (puerto === undefined) return true;
        return /^\d{1,5}$/.test(puerto) && Number(puerto) >= 1 && Number(puerto) <= 65535;
      },
      { message: "IP inválida (ej: 192.168.1.10 o 192.168.1.10:8080)" }
    );
