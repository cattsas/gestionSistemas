import Link from "next/link";
import PageTitle from "@/components/dashboard/PageTitle";
import { listEntities } from "@/lib/entities";
import { countAll } from "@/lib/services/crud";
import { STOCK_BAJO, getArticulosStockBajo } from "@/lib/calcStock";

// Los conteos y el stock bajo salen de la base: sin esto Next generaria la
// pagina una sola vez al compilar y los numeros quedarian congelados.
export const dynamic = "force-dynamic";

export default async function Dashboard() {
  const [conteos, stockBajo] = await Promise.all([countAll(), getArticulosStockBajo()]);

  return (
    <article className="w-full pb-12">
      <PageTitle title="Dashboard" />

      <div className="mx-auto grid max-w-5xl grid-cols-2 gap-4 px-6 md:grid-cols-3">
        {/* Ocupa todo el ancho: es lo unico del dashboard que pide una accion. */}
        <section
          aria-labelledby="stock-bajo-titulo"
          className={`col-span-2 rounded-lg border p-4 md:col-span-3 ${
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
                <li key={a.id}>
                  <Link
                    href={`/dashboard/articulo/${a.id}`}
                    className="flex items-center justify-between gap-4 py-1.5 hover:underline"
                  >
                    <span className="text-slate-800">
                      #{a.id} · {a.descripcion}
                    </span>
                    <span className="font-semibold text-red-700">
                      {a.stock === 0 ? "Sin stock" : a.stock === 1 ? "1 unidad" : `${a.stock} unidades`}
                    </span>
                  </Link>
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

        {listEntities()
          .filter((entity) => !entity.hideFromMenu && !entity.hideFromDashboard)
          .map((entity) => (
            <Link
              key={entity.name}
              href={`/dashboard/${entity.name}`}
              className="rounded-lg border bg-white/70 p-4 transition hover:border-slate-400 hover:shadow-sm"
            >
              <p className="text-3xl font-bold text-slate-800">{conteos[entity.name]}</p>
              <p className="text-sm text-slate-600">{entity.label.many}</p>
            </Link>
          ))}
      </div>
    </article>
  );
}
