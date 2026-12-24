import Link from "next/link";
import { notFound } from "next/navigation";
import { DataTable } from "@/components/DataTable";
import { getEntity } from "@/lib/entities";
import { columnsFor } from "@/lib/entities/helpers";
import { list } from "@/lib/services/crud";
import { getSession } from "@/lib/auth/getSession";
import { DIAS_AVISO, diasHasta } from "@/lib/licencias";

/**
 * Tabla de una entidad.
 *
 * Antes hacia fetch a http://localhost:3000/api/... desde el servidor: eso
 * fijaba el host, agregaba un viaje HTTP innecesario y se habria roto al
 * activar el middleware, porque un fetch server-side no lleva la cookie.
 * Ahora llama directo a la capa de servicio.
 */
export default async function GenerateTable({ end, filtro, articulo }) {
  const entity = getEntity(end);
  if (!entity) notFound();

  const todos = await list(end);
  // "por-vencer" (solo licencias): las vencidas y las que vencen en DIAS_AVISO
  // dias o menos, las mismas que cuenta la card del dashboard.
  let data =
    filtro === "por-vencer" ? todos.filter((l) => diasHasta(l.vto) <= DIAS_AVISO) : todos;
  // "articulo" (solo ajuste): los ajustes de ese articulo.
  if (articulo) data = data.filter((a) => a.id_articulo === articulo);
  const articuloLabel = articulo ? (data[0]?.id_articulo_label ?? `#${articulo}`) : null;

  // Sin adjetivo a proposito: "cargados" no concuerda con los femeninos
  // (entregas, compras, lineas de compra).
  const emptyMessage = articulo
    ? "Este artículo no tiene ajustes"
    : filtro
    ? `No hay ${entity.label.many.toLowerCase()} vencidas ni por vencer`
    : `No hay ${entity.label.many.toLowerCase()} para mostrar`;

  // Solo hace falta para deshabilitar "Borrar" en la propia fila de usuario:
  // el servidor ya lo rechaza igual, esto es nada mas para no ofrecer una
  // accion que sabemos que va a fallar.
  const session = end === "usuario" ? await getSession() : null;

  return (
    <div className="container mt-10">
      {filtro === "por-vencer" && (
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2 rounded-md border border-amber-300 bg-amber-50 p-3 text-sm text-amber-900">
          <span>
            Mostrando {data.length} de {todos.length} licencias: las vencidas y las que vencen en{" "}
            {DIAS_AVISO} días o menos.
          </span>
          <Link href={`/dashboard/${end}`} className="font-medium underline">
            Ver todas
          </Link>
        </div>
      )}
      {articulo && (
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2 rounded-md border border-slate-300 bg-slate-50 p-3 text-sm text-slate-800">
          <span>
            Ajustes del artículo {articuloLabel} ({data.length}).
          </span>
          <span className="flex gap-4 font-medium">
            <Link href={`/dashboard/articulo/${articulo}`} className="underline">
              Volver al artículo
            </Link>
            <Link href={`/dashboard/${end}`} className="underline">
              Ver todos
            </Link>
          </span>
        </div>
      )}
      <DataTable
        end={end}
        columns={columnsFor(entity)}
        data={data}
        emptyMessage={emptyMessage}
        agregarHref={articulo ? `/dashboard/${end}/nuevo?articulo=${articulo}` : undefined}
        currentUserId={session ? Number(session.sub) : null}
      />
    </div>
  );
}
