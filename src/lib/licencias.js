import prisma from "@/lib/prisma";

/** Se avisa cuando faltan este numero de dias o menos para el vencimiento. */
export const DIAS_AVISO = 7;

const DIA_MS = 24 * 60 * 60 * 1000;

/** Medianoche UTC del dia local de `ahora`: las fechas de la base son DATE, sin hora. */
function inicioDeHoy(ahora) {
  return Date.UTC(ahora.getFullYear(), ahora.getMonth(), ahora.getDate());
}

/**
 * Dias que faltan para `vto` (YYYY-MM-DD o Date). 0 es "vence hoy" y los
 * negativos son licencias ya vencidas. Se compara dia contra dia, sin horas,
 * para que no cambie segun la hora a la que se mira.
 */
export function diasHasta(vto, ahora = new Date()) {
  const [a, m, d] =
    vto instanceof Date
      ? [vto.getUTCFullYear(), vto.getUTCMonth() + 1, vto.getUTCDate()]
      : String(vto).slice(0, 10).split("-").map(Number);
  return Math.round((Date.UTC(a, m - 1, d) - inicioDeHoy(ahora)) / DIA_MS);
}

/** Texto corto para mostrar el estado de una licencia segun sus dias restantes. */
export function textoVencimiento(dias) {
  if (dias < 0) return dias === -1 ? "Venció ayer" : `Venció hace ${-dias} días`;
  if (dias === 0) return "Vence hoy";
  if (dias === 1) return "Vence mañana";
  return `Vence en ${dias} días`;
}

/**
 * Licencias vencidas o que vencen dentro de DIAS_AVISO dias, de la mas urgente
 * a la menos. Incluye las ya vencidas: siguen sin renovarse.
 */
export async function getLicenciasPorVencer(ahora = new Date()) {
  const limite = new Date(inicioDeHoy(ahora) + DIAS_AVISO * DIA_MS);
  const filas = await prisma.licencias.findMany({
    where: { vto: { lte: limite } },
    orderBy: [{ vto: "asc" }, { id: "asc" }],
    select: { id: true, producto: true, vto: true },
  });
  return filas.map((l) => ({
    id: l.id,
    producto: l.producto,
    vto: l.vto.toISOString().slice(0, 10),
    dias: diasHasta(l.vto, ahora),
  }));
}
