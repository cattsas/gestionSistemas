import { z } from "zod";
import { ipv4, opcionalTexto } from "./zodUtils";

export const TIPOS_EQUIPO = ["PC", "Impresora", "Notebook", "Otros"];

const equipo = {
  name: "equipo",
  model: "equipo",
  label: { one: "Equipo", many: "Equipos" },
  displayField: (row) => `#${row.id} · ${row.tipo}`,
  fields: [
    {
      name: "tipo",
      label: "Tipo",
      control: "enum",
      required: true,
      options: TIPOS_EQUIPO,
      zod: z.enum(TIPOS_EQUIPO, { message: "Seleccione un tipo" }),
    },
    {
      name: "so",
      label: "Sistema operativo",
      control: "text",
      required: false,
      zod: opcionalTexto(30),
    },
    {
      name: "ram",
      min: 0,
      label: "RAM (GB)",
      control: "number",
      required: true,
      zod: z.coerce.number({ invalid_type_error: "Debe ser un número" }).int().min(0),
    },
    {
      name: "ip",
      label: "IP",
      control: "text",
      required: false,
      zod: ipv4(false),
    },
    {
      name: "empleado",
      label: "Asignado a",
      control: "reference",
      required: false,
      ref: { entity: "empleado", relation: "empleadoRef" },
      zod: z.coerce.number().int().positive().optional().nullable(),
    },
    {
      name: "observaciones",
      label: "Observaciones",
      control: "textarea",
      required: false,
      zod: opcionalTexto(500),
    },
  ],
  // Sale del historial de mantenimientos; lo completa el enricher.
  computed: [
    {
      name: "ultimo_mantenimiento",
      label: "Último mantenimiento",
      type: "text",
      // Al ver un equipo, un boton debajo lleva al detalle completo.
      detailLink: { entity: "mantenimiento", idKey: "ultimo_mantenimiento_id" },
    },
  ],
  list: ["id", "tipo", "so", "ram", "ip", "empleado"],
};

export default equipo;
