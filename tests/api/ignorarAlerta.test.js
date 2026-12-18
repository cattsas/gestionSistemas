import { beforeEach, describe, expect, it } from "vitest";
import { POST } from "@/app/api/articulo/[id]/ignorar-alerta/route";
import { POST as POST_ENTREGA } from "@/app/api/entrega/route";
import { PUT } from "@/app/api/articulo/[id]/route";
import { getArticulosStockBajo } from "@/lib/calcStock";
import { limpiarBase, prisma, sembrarBase } from "../setup/db";
import { ctx, req } from "../fixtures";

beforeEach(async () => {
  await limpiarBase();
  await sembrarBase();
});

// sembrarBase deja el articulo id 1 con stock 0: ya entra en el aviso.

describe("ignorar la alerta de stock de un articulo", () => {
  it("lo marca, y deja de aparecer en el aviso", async () => {
    expect((await getArticulosStockBajo()).map((a) => a.id)).toEqual([1]);

    const res = await POST(req("POST"), ctx(1));
    const body = await res.json();

    expect(res.status).toBe(200);
    expect(body.data).toEqual({ id: 1, ignorar_alerta_stock: true });
    expect((await prisma.articulo.findUnique({ where: { id: 1 } })).ignorar_alerta_stock).toBe(true);
    expect(await getArticulosStockBajo()).toEqual([]);
  });

  it("es idempotente: ignorar dos veces no falla", async () => {
    await POST(req("POST"), ctx(1));
    const res = await POST(req("POST"), ctx(1));
    expect(res.status).toBe(200);
  });

  it("404 si el articulo no existe y 400 si el id no es un numero", async () => {
    expect((await POST(req("POST"), ctx(99999))).status).toBe(404);
    expect((await POST(req("POST"), ctx("abc"))).status).toBe(400);
  });

  it("una entrega de un articulo ignorado ya no trae alerta_stock", async () => {
    await prisma.articulo.update({ where: { id: 1 }, data: { stock_inicial: 3 } });
    await POST(req("POST"), ctx(1));

    const res = await POST_ENTREGA(
      req("POST", { fecha: "2026-04-02", id_articulo: 1, id_empleado: 1, cantidad: 1 })
    );
    const body = await res.json();

    expect(res.status).toBe(201);
    expect(body.data.alerta_stock).toBeUndefined();
  });

  it("se reactiva desde la edicion del articulo, y editar sin el campo no lo pisa", async () => {
    await POST(req("POST"), ctx(1));
    const base = { descripcion: "Articulo Test", categoria: "otros", id_proveedor: 1 };

    // Editar sin mandar el campo: sigue ignorado.
    await PUT(req("PUT", base), ctx(1));
    expect((await prisma.articulo.findUnique({ where: { id: 1 } })).ignorar_alerta_stock).toBe(true);

    // Desde el formulario llega como "false": se reactiva.
    const res = await PUT(req("PUT", { ...base, ignorar_alerta_stock: "false" }), ctx(1));
    expect(res.status).toBe(200);
    expect((await res.json()).data.ignorar_alerta_stock).toBe(false);
    expect((await getArticulosStockBajo()).map((a) => a.id)).toEqual([1]);
  });
});
