import { z } from "zod";

const ajuste = {
  name: "ajuste",
  model: "ajuste",
  label: { one: "Ajuste de stock", many: "Ajustes de stock" },
  // Se llega desde Articulos ("Ajustar stock" / "Ver ajustes"), no desde el menu.
  hideFromMenu: true,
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
      label: "Cantidad",
      control: "number",
      // El formulario pide Suma/Resta aparte y la cantidad en positivo; a la API
      // llega con signo (ver EntityForm).
      firmado: true,
      min: 1,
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
  computed: [{ name: "realizado_por", label: "Cargado por", type: "text" }],
  // Lo completa el servidor con el usuario de la sesion al crear (ver crud.create).
  registraUsuario: "realizado_por",
  list: ["id", "fecha", "id_articulo", "cantidad", "motivo", "realizado_por"],
};

export default ajuste;
