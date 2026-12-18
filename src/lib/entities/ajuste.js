import { z } from "zod";

const ajuste = {
  name: "ajuste",
  model: "ajuste",
  label: { one: "Ajuste de stock", many: "Ajustes de stock" },
  displayField: (row) => `Ajuste #${row.id}`,
  fields: [
    {
      name: "fecha",
      label: "Fecha",
      control: "date",
      required: true,
      zod: z.coerce.date({ message: "Fecha inválida" }),
    },
    {
      name: "id_articulo",
      label: "Artículo",
      control: "reference",
      required: true,
      ref: { entity: "articulo", relation: "articulo" },
      // Ademas del desplegable, se puede escribir el codigo del articulo.
      lookupByCode: true,
      zod: z.coerce.number().int().positive("Seleccione un artículo"),
    },
    {
      name: "cantidad",
      label: "Cantidad (+ suma, − resta)",
      control: "number",
      required: true,
      zod: z.coerce
        .number({ invalid_type_error: "Debe ser un número" })
        .int("Debe ser un número entero")
        .refine((n) => n !== 0, { message: "No puede ser 0" }),
    },
    {
      name: "motivo",
      label: "Motivo",
      control: "text",
      required: true,
      zod: z.string().trim().min(3, "Mínimo 3 caracteres").max(100, "Máximo 100 caracteres"),
    },
  ],
  list: ["id", "fecha", "id_articulo", "cantidad", "motivo"],
};

export default ajuste;
