import { z } from "zod";

const entrega = {
  name: "entrega",
  model: "entrega",
  label: { one: "Entrega", many: "Entregas" },
  displayField: (row) => `Entrega #${row.id}`,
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
      zod: z.coerce.number().int().positive("Seleccione un artículo"),
    },
    {
      name: "id_empleado",
      label: "Entregado a",
      control: "reference",
      required: true,
      ref: { entity: "empleado", relation: "empleado" },
      zod: z.coerce.number().int().positive("Seleccione un empleado"),
    },
    {
      name: "cantidad",
      label: "Cantidad",
      control: "number",
      min: 1,
      required: true,
      defaultValue: "1",
      zod: z.coerce
        .number({ invalid_type_error: "Debe ser un número" })
        .int("Debe ser un número entero")
        .positive("Debe ser mayor a 0"),
    },
  ],
  computed: [{ name: "realizado_por", label: "Realizado por", type: "text" }],
  // Lo completa el servidor con el usuario de la sesion al crear (ver crud.create).
  registraUsuario: "realizado_por",
  list: ["id", "fecha", "id_articulo", "id_empleado", "cantidad", "realizado_por"],
};

export default entrega;
