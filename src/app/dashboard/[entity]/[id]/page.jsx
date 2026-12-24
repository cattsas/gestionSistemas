import { notFound } from "next/navigation";
import PageTitle from "@/components/dashboard/PageTitle";
import EntityForm from "@/components/EntityForm";
import AjustarStockButton from "@/components/dashboard/AjustarStockButton";
import CompraDetalle from "@/components/dashboard/CompraDetalle";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import prisma from "@/lib/prisma";
import { getEntity } from "@/lib/entities";
import { getOne, listOptions, optionsForForm } from "@/lib/services/crud";
import { getCompraDetalle } from "@/lib/services/compra";

function displayName(descriptor, registro) {
  const df = descriptor.displayField;
  const valor = typeof df === "function" ? df(registro) : registro[df];
  return String(valor ?? "");
}

export default async function DetalleEntidad({ params, searchParams }) {
  const { entity, id } = await params;
  const { editar, origen } = await searchParams;
  // Si se llego aca desde el boton "Ver detalle" de otra entidad (ver
  // EntityForm), "Volver" tiene que volver a esa pantalla y no al listado.
  // "origen" es un query param, asi que cualquiera puede armar el link a
  // mano: solo se acepta una ruta interna, nunca una URL externa.
  const cancelHref =
    typeof origen === "string" && origen.startsWith("/dashboard/") && !origen.includes("://")
      ? origen
      : undefined;

  const descriptor = getEntity(entity);
  if (!descriptor) notFound();

  const parsedId = Number.parseInt(id, 10);
  if (!Number.isInteger(parsedId) || parsedId <= 0) notFound();

  const modo = editar ? "update" : "view";

  // Compra tiene su propia vista, en los dos modos: la tabla de lineas de esa
  // compra se muestra siempre. El formulario para agregar lineas nuevas solo
  // aparece al editar (o recien creada, que redirige aca con ?editar=1): al
  // solo ver una compra ya cargada no tiene sentido seguir agregandole.
  if (entity === "compra") {
    let detalle;
    try {
      detalle = await getCompraDetalle(parsedId);
    } catch {
      notFound();
    }

    if (modo === "update") {
      const [registro, headerOptions, articuloOptions] = await Promise.all([
        getOne(entity, parsedId),
        optionsForForm(entity),
        listOptions("articulo"),
      ]);
      return (
        <section>
          <PageTitle title={`${descriptor.label.one} #${parsedId}`} />
          <CompraDetalle
            compra={detalle}
            editable
            registro={registro}
            headerOptions={headerOptions}
            articuloOptions={articuloOptions}
          />
        </section>
      );
    }

    return (
      <section>
        <PageTitle title={`${descriptor.label.one} #${parsedId}`} />
        <CompraDetalle compra={detalle} />
      </section>
    );
  }

  let registro;
  try {
    registro = await getOne(entity, parsedId);
  } catch {
    notFound();
  }

  const options = await optionsForForm(entity);

  // "Ver ajustes" solo aparece si el articulo tiene alguno cargado.
  const hayAjustes =
    entity === "articulo" && modo === "view"
      ? (await prisma.ajuste.count({ where: { id_articulo: parsedId } })) > 0
      : false;

  return (
    <section>
      <PageTitle title={`${descriptor.label.one} #${parsedId}`} />
      <EntityForm
        entityName={entity}
        initialData={registro}
        options={options}
        mode={modo}
        cancelHref={cancelHref}
        accionesLectura={
          hayAjustes ? (
            <Button asChild variant="outline" className="text-accent-foreground">
              <Link href={`/dashboard/ajuste?articulo=${parsedId}`}>Ver ajustes</Link>
            </Button>
          ) : null
        }
        accionDerecha={
          entity === "articulo" && modo === "update" ? (
            <AjustarStockButton articuloId={parsedId} descripcion={displayName(descriptor, registro)} />
          ) : null
        }
      />
    </section>
  );
}
