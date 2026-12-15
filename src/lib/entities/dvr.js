import { z } from "zod";
import { ipv4, opcionalTexto } from "./zodUtils";

const dvr = {
  name: "dvr",
  model: "dvr",
  label: { one: "DVR", many: "DVRs" },
  displayField: (row) => `#${row.id} · ${row.ip}`,
  fields: [
    {
      name: "ip",
      label: "IP",
      control: "text",
      required: true,
      zod: ipv4(true),
    },
    {
      // control "text" y no "password": esa clave se guarda tal cual (hay que
      // poder leerla de vuelta) y el control "password" la hashearia.
      name: "pass",
      label: "Contraseña",
      control: "text",
      required: true,
      zod: z.string().trim().min(1, "Ingrese la contraseña").max(30, "Máximo 30 caracteres"),
    },
    {
      name: "red24",
      label: "Red 24",
      control: "boolean",
      required: true,
      zod: z.union([z.boolean(), z.enum(["true", "false"])], { message: "Seleccione una opción" }).transform(
        (v) => v === true || v === "true"
      ),
    },
    {
      name: "patron",
      label: "Patrón",
      control: "text",
      required: false,
      zod: opcionalTexto(1),
    },
  ],
  // La contraseña no se lista: se ve en el detalle.
  list: ["id", "ip", "red24", "patron"],
};

export default dvr;
