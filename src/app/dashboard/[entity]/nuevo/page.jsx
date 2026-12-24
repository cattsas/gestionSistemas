import { notFound } from "next/navigation";
import PageTitle from "@/components/dashboard/PageTitle";
import EntityForm from "@/components/EntityForm";
import UsuarioNuevoForm from "@/components/dashboard/UsuarioNuevoForm";
import { getEntity } from "@/lib/entities";
import { valoresDesdeQuery } from "@/lib/entities/helpers";
import { getOne, optionsForForm } from "@/lib/services/crud";

export default async function NuevaEntidad({ params, searchParams }) {
  const { entity } = await params;
  const descriptor = getEntity(entity);
  if (!descriptor) notFound();

  // Crear un usuario pide reautenticacion antes de mostrar el formulario: es
  // un flujo propio, no el generico.
  if (entity === "usuario") {
    return (
      <section>
        <PageTitle title={`Nuevo ${descriptor.label.one.toLowerCase()}`} />
        <UsuarioNuevoForm />
      </section>
    );
  }

  // Ej. "Entregar" en la fila de un articulo abre /entrega/nuevo?id_articulo=3.
  const query = await searchParams;
  const initialValues = valoresDesdeQuery(descriptor, query);

  // Alta de un ajuste desde "Ver ajustes" de un articulo (?articulo=<id>): el
  // ajuste es de ese articulo, que no se puede cambiar. Sin el parametro (alta
  // desde el listado general) el formulario pide el articulo como siempre.
  let fixedValues;
  let subtitulo;
  let volverA;
  if (entity === "ajuste") {
    const crudo = Array.isArray(query.articulo) ? query.articulo[0] : query.articulo;
    if (typeof crudo === "string" && /^[1-9]\d{0,9}$/.test(crudo)) {
      try {
        const articulo = await getOne("articulo", Number(crudo));
        fixedValues = { id_articulo: String(articulo.id) };
        subtitulo = `Artículo: ${articulo.descripcion} (#${articulo.id})`;
        volverA = `/dashboard/ajuste?articulo=${articulo.id}`;
      } catch {
        // articulo inexistente: se ignora y queda el formulario general
      }
    }
  }

  // Las opciones de las FK se resuelven en el servidor y llegan listas.
  const options = await optionsForForm(entity);

  // Al crear una compra, el siguiente paso natural es cargarle las lineas:
  // en vez de volver al listado, se va directo al modo editar de la compra
  // recien creada, que es donde vive el formulario para agregar lineas.
  const afterCreateRedirect =
    entity === "compra" ? "/dashboard/compra/{id}?editar=1" : volverA;

  return (
    <section>
      <PageTitle title={`Nuevo ${descriptor.label.one.toLowerCase()}`} />
      {subtitulo && <p className="mb-4 text-center text-lg text-slate-800">{subtitulo}</p>}
      <EntityForm
        entityName={entity}
        fixedValues={fixedValues}
        cancelHref={volverA}
        options={options}
        mode="create"
        initialValues={initialValues}
        afterCreateRedirect={afterCreateRedirect}
      />
    </section>
  );
}
