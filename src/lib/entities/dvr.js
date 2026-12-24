import { z } from "zod";
import { ipv4ConPuerto, opcionalTexto } from "./zodUtils";

const dvr = {
  name: "dvr",
  model: "dvr",
  label: { one: "DVR", many: "DVRs" },
  displayField: (row) => `#${row.id} · ${row.ip}`,
  fields: [
    {
      name: "descripcion",
      label: "Descripción",
      control: "text",
      required: true,
      zod: z.string().trim().min(1, "Ingrese la descripción").max(30, "Máximo 30 caracteres"),
    },
    {
      name: "ip",
      label: "IP",
      control: "text",
      required: true,
      zod: ipv4ConPuerto(20),
    },
    {
      name: "user",
      label: "Usuario",
      control: "text",
      required: true,
      zod: z.string().trim().min(1, "Ingrese el usuario").max(20, "Máximo 20 caracteres"),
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
  // La contraseña y el patrón no se listan: se ven en el detalle.
  list: ["id", "descripcion", "ip", "user", "red24"],
};

export default dvr;
