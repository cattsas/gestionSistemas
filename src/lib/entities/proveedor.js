import { z } from "zod";
import { opcionalEntero, opcionalTexto } from "./zodUtils";

const proveedor = {
  name: "proveedor",
  model: "proveedor",
  label: { one: "Proveedor", many: "Proveedores" },
  displayField: "nombre",
  fields: [
    {
      name: "nombre",
      label: "Nombre",
      control: "text",
      required: true,
      zod: z.string().trim().min(2, "Mínimo 2 caracteres").max(30, "Máximo 30 caracteres"),
    },
    {
      name: "domicilio",
      label: "Domicilio",
      control: "text",
      required: true,
      zod: z.string().trim().min(2, "Mínimo 2 caracteres").max(30, "Máximo 30 caracteres"),
    },
    {
      name: "telefono",
      sinFlechas: true,
      label: "Teléfono",
      control: "number",
      required: true,
      zod: z.coerce.number({ invalid_type_error: "Debe ser un número" }).int().nonnegative(),
    },
    {
      name: "Cuenta_BIT",
      min: 0,
      label: "Cuenta BIT",
      control: "number",
      required: false,
      zod: opcionalEntero(),
    },
    {
      name: "CBU",
      label: "CBU",
      control: "text",
      required: false,
      zod: opcionalTexto(22),
    },
  ],
  list: ["id", "nombre", "domicilio", "telefono", "Cuenta_BIT", "CBU"],
};

export default proveedor;
