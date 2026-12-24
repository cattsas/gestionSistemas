import { beforeEach, describe, expect, it } from "vitest";
import {
  DIAS_AVISO,
  diasHasta,
  getLicenciasPorVencer,
  textoVencimiento,
} from "@/lib/licencias";
import { limpiarBase, prisma, sembrarBase } from "../setup/db";

// Mediodia local, para probar que la hora del dia no cambia el resultado.
const AHORA = new Date(2026, 11, 15, 12, 0, 0);

/** YYYY-MM-DD a `n` dias de AHORA. */
function enDias(n) {
  const d = new Date(Date.UTC(2026, 11, 15 + n));
  return d.toISOString().slice(0, 10);
}

describe("diasHasta", () => {
  it("cuenta dias de calendario, sin importar la hora", () => {
    expect(diasHasta("2026-12-15", AHORA)).toBe(0);
    expect(diasHasta("2026-12-22", AHORA)).toBe(7);
    expect(diasHasta("2026-12-14", AHORA)).toBe(-1);
    expect(diasHasta("2026-12-15", new Date(2026, 11, 15, 0, 0, 1))).toBe(0);
    expect(diasHasta("2026-12-15", new Date(2026, 11, 15, 23, 59, 59))).toBe(0);
  });

  it("acepta un Date (lo que devuelve Prisma) igual que un string", () => {
    expect(diasHasta(new Date("2026-12-20T00:00:00Z"), AHORA)).toBe(5);
  });
});

describe("textoVencimiento", () => {
  it("describe vencidas, hoy, mañana y proximas", () => {
    expect(textoVencimiento(-3)).toBe("Venció hace 3 días");
    expect(textoVencimiento(-1)).toBe("Venció ayer");
    expect(textoVencimiento(0)).toBe("Vence hoy");
    expect(textoVencimiento(1)).toBe("Vence mañana");
    expect(textoVencimiento(6)).toBe("Vence en 6 días");
  });
});

describe("getLicenciasPorVencer", () => {
  beforeEach(async () => {
    await limpiarBase();
    await sembrarBase();
  });

  const crear = (producto, dias) =>
    prisma.licencias.create({
      data: { tipo: "licencia", producto, clave: "X", vto: new Date(`${enDias(dias)}T00:00:00Z`) },
    });

  it("el umbral es de 7 dias", () => {
    expect(DIAS_AVISO).toBe(7);
  });

  it("trae vencidas y hasta 7 dias, y deja afuera las de 8 o mas", async () => {
    await crear("Vencida", -3);
    await crear("Hoy", 0);
    await crear("Justo 7", 7);
    await crear("Justo 8", 8);
    await crear("Lejana", 90);

    const lista = await getLicenciasPorVencer(AHORA);

    expect(lista.map((l) => [l.producto, l.dias])).toEqual([
      ["Vencida", -3],
      ["Hoy", 0],
      ["Justo 7", 7],
    ]);
  });

  it("ordena de la mas urgente a la menos", async () => {
    await crear("B", 5);
    await crear("A", 2);
    await crear("C", -10);

    const lista = await getLicenciasPorVencer(AHORA);
    expect(lista.map((l) => l.producto)).toEqual(["C", "A", "B"]);
  });

  it("sin licencias en esa situacion devuelve un array vacio", async () => {
    await crear("Lejana", 30);
    expect(await getLicenciasPorVencer(AHORA)).toEqual([]);
  });
});
