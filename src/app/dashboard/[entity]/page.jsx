import { notFound } from "next/navigation";
import TemplateLayout from "@/templates/layoutTemplate";
import { getEntity } from "@/lib/entities";

export default async function ListadoEntidad({ params, searchParams }) {
  const { entity } = await params;
  const { filtro, articulo } = await searchParams;
  const descriptor = getEntity(entity);
  if (!descriptor) notFound();

  // Solo licencias entiende un filtro; en el resto de las entidades se ignora.
  const filtroValido = entity === "licencias" && filtro === "por-vencer" ? filtro : undefined;

  // Solo ajuste entiende ?articulo=<id> (los ajustes de un articulo).
  const articuloValido =
    entity === "ajuste" && typeof articulo === "string" && /^[1-9]\d{0,9}$/.test(articulo)
      ? Number(articulo)
      : undefined;

  return (
    <TemplateLayout
      title={descriptor.label.many}
      end={entity}
      filtro={filtroValido}
      articulo={articuloValido}
    />
  );
}
