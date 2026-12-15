import Link from "next/link";
import PageTitle from "@/components/dashboard/PageTitle";
import IgnorarAlertaButton from "@/components/dashboard/IgnorarAlertaButton";
import { STOCK_BAJO, getArticulosStockBajo } from "@/lib/calcStock";
import { DIAS_AVISO, getLicenciasPorVencer, textoVencimiento } from "@/lib/licencias";

const fechaCorta = (iso) => iso.split("-").reverse().join("/");

// El stock bajo y las licencias por vencer salen de la base: sin esto Next generaria la
// pagina una sola vez al compilar y los numeros quedarian congelados.
export const dynamic = "force-dynamic";

export default async function Dashboard() {
  const [stockBajo, porVencer] = await Promise.all([
    getArticulosStockBajo(),
    getLicenciasPorVencer(),
  ]);

  return (
    <article className="w-full pb-12">
      <PageTitle title="Dashboard" />

      <div className="mx-auto flex max-w-5xl flex-col gap-4 px-6">
        {/* El dashboard solo muestra lo que pide una accion: stock bajo y licencias por vencer. */}
        <section
          aria-labelledby="stock-bajo-titulo"
          className={`rounded-lg border p-4 ${
            stockBajo.length > 0 ? "border-red-300 bg-red-50" : "bg-white/70"
          }`}
        >
          <div className="flex items-baseline gap-3">
            <p
              className={`text-3xl font-bold ${
                stockBajo.length > 0 ? "text-red-700" : "text-slate-800"
              }`}
            >
              {stockBajo.length}
            </p>
            <h2 id="stock-bajo-titulo" className="text-sm font-medium text-slate-700">
              {stockBajo.length === 1 ? "Artículo con" : "Artículos con"} stock bajo (
              {STOCK_BAJO} unidades o menos)
            </h2>
          </div>

          {stockBajo.length > 0 ? (
            <ul className="mt-3 divide-y divide-red-200 text-sm">
              {stockBajo.slice(0, 8).map((a) => (
                <li key={a.id} className="flex items-center justify-between gap-4 py-1.5">
                  <Link href={`/dashboard/articulo/${a.id}`} className="text-slate-800 hover:underline">
                    #{a.id} · {a.descripcion}
                  </Link>
                  <span className="flex items-center gap-3">
                    <span className="font-semibold text-red-700">
                      {a.stock === 0 ? "Sin stock" : a.stock === 1 ? "1 unidad" : `${a.stock} unidades`}
                    </span>
                    <IgnorarAlertaButton articuloId={a.id} descripcion={a.descripcion} />
                  </span>
                </li>
              ))}
              {stockBajo.length > 8 && (
                <li className="pt-2">
                  <Link href="/dashboard/articulo" className="text-slate-600 hover:underline">
                    Ver los {stockBajo.length - 8} restantes en Artículos
                  </Link>
                </li>
              )}
            </ul>
          ) : (
            <p className="mt-1 text-sm text-slate-600">Todo el stock está por encima del mínimo.</p>
          )}
        </section>

        <section
          aria-labelledby="licencias-titulo"
          className={`rounded-lg border p-4 ${
            porVencer.length > 0 ? "border-amber-300 bg-amber-50" : "bg-white/70"
          }`}
        >
          <div className="flex flex-wrap items-baseline gap-3">
            <p
              className={`text-3xl font-bold ${
                porVencer.length > 0 ? "text-amber-700" : "text-slate-800"
              }`}
            >
              {porVencer.length}
            </p>
            <h2 id="licencias-titulo" className="text-sm font-medium text-slate-700">
              {porVencer.length === 1 ? "Licencia vencida o por" : "Licencias vencidas o por"} vencer
              ({DIAS_AVISO} días o menos)
            </h2>
            {porVencer.length > 0 && (
              <Link
                href="/dashboard/licencias?filtro=por-vencer"
                className="ml-auto rounded-md border border-amber-400 bg-white px-3 py-1 text-sm font-medium text-amber-800 hover:bg-amber-100"
              >
                Ver
              </Link>
            )}
          </div>

          {porVencer.length > 0 ? (
            <ul className="mt-3 divide-y divide-amber-200 text-sm">
              {porVencer.slice(0, 5).map((l) => (
                <li key={l.id} className="flex items-center justify-between gap-4 py-1.5">
                  <span className="text-slate-800">
                    {l.producto} · {fechaCorta(l.vto)}
                  </span>
                  <span className={`font-semibold ${l.dias < 0 ? "text-red-700" : "text-amber-700"}`}>
                    {textoVencimiento(l.dias)}
                  </span>
                </li>
              ))}
              {porVencer.length > 5 && (
                <li className="pt-2 text-slate-600">y {porVencer.length - 5} más</li>
              )}
            </ul>
          ) : (
            <p className="mt-1 text-sm text-slate-600">No hay licencias por vencer.</p>
          )}
        </section>
      </div>
    </article>
  );
}
