import { z } from "zod";

const licencias = {
  name: "licencias",
  model: "licencias",
  label: { one: "Licencia/Cert", many: "Licencias/Cert" },
  displayField: (row) => `#${row.id} · ${row.producto}`,
  fields: [
    {
      name: "producto",
      label: "Producto",
      control: "text",
      required: true,
      zod: z.string().trim().min(1, "Ingrese el producto").max(30, "Máximo 30 caracteres"),
    },
    {
      name: "clave",
      label: "Clave",
      control: "text",
      required: true,
      zod: z.string().trim().min(1, "Ingrese la clave").max(30, "Máximo 30 caracteres"),
    },
    {
      name: "vto",
      label: "Vencimiento",
      control: "date",
      required: true,
      zod: z.coerce.date({ message: "Fecha inválida" }),
    },
  ],
  // La clave no se lista: se ve en el detalle.
  list: ["id", "producto", "vto"],
};

export default licencias;
