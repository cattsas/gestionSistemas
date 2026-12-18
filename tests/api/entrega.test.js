import { beforeEach, describe, expect, it } from "vitest";
import { POST } from "@/app/api/entrega/route";
import { PUT } from "@/app/api/entrega/[id]/route";
import { getStockRestante } from "@/lib/calcStock";
import { limpiarBase, prisma, sembrarBase } from "../setup/db";
import { ctx, req } from "../fixtures";

beforeEach(async () => {
  await limpiarBase();
  await sembrarBase();
});

// sembrarBase deja el articulo id 1 sin movimientos: stock 0.

describe("entregas respetan el stock disponible", () => {
  it("no permite entregar un articulo sin stock", async () => {
    const res = await POST(req("POST", { fecha: "2026-04-02", id_articulo: 1, id_empleado: 1, cantidad: 1 }));
    const body = await res.json();

    expect(res.status).toBe(422);
    expect(body.error.code).toBe("VALIDATION");
    expect(body.error.fields.id_articulo).toBeTypeOf("string");
    expect(await prisma.entrega.count()).toBe(0);
  });

  it("permite entregar si hay stock", async () => {
    await prisma.articulo.update({ where: { id: 1 }, data: { stock_inicial: 1 } });

    const res = await POST(req("POST", { fecha: "2026-04-02", id_articulo: 1, id_empleado: 1, cantidad: 1 }));
    expect(res.status).toBe(201);
  });

  it("al editar sin cambiar el articulo, no vuelve a exigir stock", async () => {
    await prisma.articulo.update({ where: { id: 1 }, data: { stock_inicial: 1 } });
    const creado = await (
      await POST(req("POST", { fecha: "2026-04-02", id_articulo: 1, id_empleado: 1, cantidad: 1 }))
    ).json();

    // El stock de 1 ya quedo en 0 (se entrego su unica unidad); editar otro
    // campo sin tocar id_articulo no debe volver a chequear stock.
    const res = await PUT(
      req("PUT", { fecha: "2026-05-01", id_articulo: 1, id_empleado: 1, cantidad: 1 }),
      ctx(creado.data.id)
    );
    expect(res.status).toBe(200);
  });

  it("al editar cambiando a un articulo sin stock, lo rechaza", async () => {
    await prisma.articulo.update({ where: { id: 1 }, data: { stock_inicial: 1 } });
    await prisma.articulo.create({
      data: { id: 2, descripcion: "Otro articulo", categoria: "otros", id_proveedor: 1 },
    });
    const creado = await (
      await POST(req("POST", { fecha: "2026-04-02", id_articulo: 1, id_empleado: 1, cantidad: 1 }))
    ).json();

    const res = await PUT(
      req("PUT", { fecha: "2026-04-02", id_articulo: 2, id_empleado: 1, cantidad: 1 }),
      ctx(creado.data.id)
    );
    const body = await res.json();

    expect(res.status).toBe(422);
    expect(body.error.fields.id_articulo).toBeTypeOf("string");
  });
});

describe("aviso de stock bajo en la respuesta", () => {
  const entregar = async (stockInicial) => {
    await prisma.articulo.update({ where: { id: 1 }, data: { stock_inicial: stockInicial } });
    const res = await POST(req("POST", { fecha: "2026-04-02", id_articulo: 1, id_empleado: 1, cantidad: 1 }));
    return (await res.json()).data;
  };

  it("avisa si la entrega deja 2 unidades", async () => {
    const data = await entregar(3);
    expect(data.alerta_stock).toEqual({ id: 1, descripcion: "Articulo Test", stock: 2 });
  });

  it("avisa que se agoto si la entrega deja 0", async () => {
    const data = await entregar(1);
    expect(data.alerta_stock.stock).toBe(0);
  });

  it("no avisa si quedan 3 o mas", async () => {
    const data = await entregar(4);
    expect(data.alerta_stock).toBeUndefined();
  });

  it("al editar solo avisa si cambia de articulo", async () => {
    await prisma.articulo.update({ where: { id: 1 }, data: { stock_inicial: 10 } });
    await prisma.articulo.create({
      data: { id: 2, descripcion: "Casi sin stock", categoria: "otros", id_proveedor: 1, stock_inicial: 3 },
    });
    const creada = (
      await (await POST(req("POST", { fecha: "2026-04-02", id_articulo: 1, id_empleado: 1, cantidad: 1 }))).json()
    ).data;

    // Mismo articulo (stock 9): nada que avisar.
    const mismo = await (
      await PUT(req("PUT", { fecha: "2026-05-01", id_articulo: 1, id_empleado: 1, cantidad: 1 }), ctx(creada.id))
    ).json();
    expect(mismo.data.alerta_stock).toBeUndefined();

    // Pasa al articulo 2, que queda en 2.
    const otro = await (
      await PUT(req("PUT", { fecha: "2026-05-01", id_articulo: 2, id_empleado: 1, cantidad: 1 }), ctx(creada.id))
    ).json();
    expect(otro.data.alerta_stock).toEqual({ id: 2, descripcion: "Casi sin stock", stock: 2 });
  });
});

describe("entregas de mas de una unidad", () => {
  const entregar = (cantidad, extra = {}) =>
    POST(req("POST", { fecha: "2026-04-02", id_articulo: 1, id_empleado: 1, cantidad, ...extra }));

  beforeEach(async () => {
    await prisma.articulo.update({ where: { id: 1 }, data: { stock_inicial: 5 } });
  });

  it("descuenta toda la cantidad entregada del stock", async () => {
    const res = await entregar(3);
    const body = await res.json();

    expect(res.status).toBe(201);
    expect(body.data.cantidad).toBe(3);
    expect(await getStockRestante(1)).toBe(2);
  });

  it("rechaza entregar mas unidades que el stock y no guarda nada", async () => {
    const res = await entregar(6);
    const body = await res.json();

    expect(res.status).toBe(422);
    expect(body.error.fields.id_articulo).toBeTypeOf("string");
    expect(await prisma.entrega.count()).toBe(0);
    expect(await getStockRestante(1)).toBe(5);
  });

  it("permite entregar justo todo el stock", async () => {
    expect((await entregar(5)).status).toBe(201);
    expect(await getStockRestante(1)).toBe(0);
  });

  it.each([0, -2, 1.5])("rechaza una cantidad invalida (%s)", async (cantidad) => {
    const res = await entregar(cantidad);
    expect(res.status).toBe(422);
    expect((await res.json()).error.fields.cantidad).toBeTypeOf("string");
  });

  it("la alerta de stock bajo usa lo que queda tras la cantidad entregada", async () => {
    const body = await (await entregar(4)).json();
    expect(body.data.alerta_stock).toEqual({ id: 1, descripcion: "Articulo Test", stock: 1 });
  });

  it("al editar, subir la cantidad por encima del stock se rechaza", async () => {
    const creado = await (await entregar(3)).json();
    const editar = (cantidad) =>
      PUT(
        req("PUT", { fecha: "2026-04-02", id_articulo: 1, id_empleado: 1, cantidad }),
        ctx(creado.data.id)
      );

    const rechazada = await editar(6); // stock 5: 6 no entra
    expect(rechazada.status).toBe(422);
    expect((await prisma.entrega.findUnique({ where: { id: creado.data.id } })).cantidad).toBe(3);

    expect((await editar(5)).status).toBe(200); // justo todo el stock
    expect(await getStockRestante(1)).toBe(0);
    expect((await editar(1)).status).toBe(200); // bajar siempre se puede
    expect(await getStockRestante(1)).toBe(4);
  });
});
