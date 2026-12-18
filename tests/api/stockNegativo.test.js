import { beforeEach, describe, expect, it } from "vitest";
import { collection, item } from "@/lib/api/crudRoute";
import { POST as entregar } from "@/app/api/entrega/route";
import { getStockRestante } from "@/lib/calcStock";
import { limpiarBase, prisma, sembrarBase } from "../setup/db";
import { ctx, req } from "../fixtures";

const lineas = { ...collection("lista"), ...item("lista") };
const compras = item("compra");
const ajustes = { ...collection("ajuste"), ...item("ajuste") };

// sembrarBase: articulo 1 con stock 0, proveedor 1, empleado 1, compra 1.

beforeEach(async () => {
  await limpiarBase();
  await sembrarBase();
});

const linea = async (cantidad, articulo = 1, compra = 1) =>
  (
    await (
      await lineas.POST(req("POST", { compra, articulo, cantidad, precio_unitario: 10 }))
    ).json()
  ).data;

const entregasDirectas = (n, id_articulo = 1) =>
  prisma.entrega.createMany({
    data: Array.from({ length: n }, () => ({
      id_articulo,
      id_empleado: 1,
      fecha: new Date("2026-04-01T00:00:00Z"),
    })),
  });

const otroArticulo = () =>
  prisma.articulo.create({
    data: { id: 2, descripcion: "Otro articulo", categoria: "otros", id_proveedor: 1 },
  });

describe("lineas de compra: no se puede dejar el stock en negativo", () => {
  it("achicar una linea por debajo de lo ya entregado se rechaza y no cambia nada", async () => {
    const l = await linea(3);
    await entregasDirectas(2);

    const mal = await lineas.PUT(
      req("PUT", { compra: 1, articulo: 1, cantidad: 1, precio_unitario: 10 }),
      ctx(l.id)
    );
    const body = await mal.json();

    expect(mal.status).toBe(409);
    expect(body.error.message).toMatch(/stock negativo/);
    expect((await prisma.lista.findUnique({ where: { id: l.id } })).cantidad).toBe(3);
    expect(await getStockRestante(1)).toBe(1);

    // Hasta lo entregado si se puede.
    const bien = await lineas.PUT(
      req("PUT", { compra: 1, articulo: 1, cantidad: 2, precio_unitario: 10 }),
      ctx(l.id)
    );
    expect(bien.status).toBe(200);
    expect(await getStockRestante(1)).toBe(0);
  });

  it("borrar una linea cuyo stock ya salio se rechaza y el importe de la compra no cambia", async () => {
    const l = await linea(2);
    await entregasDirectas(2);

    const res = await lineas.DELETE(req("DELETE"), ctx(l.id));

    expect(res.status).toBe(409);
    expect(await prisma.lista.count()).toBe(1);
    expect((await prisma.compra.findUnique({ where: { id: 1 } })).importe_total).toBe(20);
  });

  it("borrar una linea sin entregas sigue funcionando", async () => {
    const l = await linea(2);
    expect((await lineas.DELETE(req("DELETE"), ctx(l.id))).status).toBe(200);
  });

  it("mover una linea a otro articulo se rechaza si al original le falta stock", async () => {
    await otroArticulo();
    const l = await linea(2);
    await entregasDirectas(1);

    const res = await lineas.PUT(
      req("PUT", { compra: 1, articulo: 2, cantidad: 2, precio_unitario: 10 }),
      ctx(l.id)
    );

    expect(res.status).toBe(409);
    expect((await prisma.lista.findUnique({ where: { id: l.id } })).articulo).toBe(1);
  });

  it("agrandar una linea nunca se bloquea", async () => {
    const l = await linea(2);
    await entregasDirectas(2);

    const res = await lineas.PUT(
      req("PUT", { compra: 1, articulo: 1, cantidad: 5, precio_unitario: 10 }),
      ctx(l.id)
    );
    expect(res.status).toBe(200);
  });

  it("editar otra cosa de una linea no se bloquea aunque el stock ya viniera en negativo", async () => {
    // Dato viejo: 3 entregas con una sola unidad comprada.
    const l = await linea(1);
    await entregasDirectas(3);
    expect(await getStockRestante(1)).toBe(-2);

    const res = await lineas.PUT(
      req("PUT", { compra: 1, articulo: 1, cantidad: 1, precio_unitario: 99 }),
      ctx(l.id)
    );
    expect(res.status).toBe(200);
  });
});

describe("compras: borrarla entera tampoco puede dejar stock negativo", () => {
  it("se rechaza si alguna de sus lineas ya se entrego, y no se pierde nada", async () => {
    await linea(2);
    await entregasDirectas(2);

    const res = await compras.DELETE(req("DELETE"), ctx(1));
    const body = await res.json();

    expect(res.status).toBe(409);
    expect(body.error.message).toMatch(/Articulo Test/);
    expect(await prisma.compra.count()).toBe(1);
    expect(await prisma.lista.count()).toBe(1);
  });

  it("se borra si el stock alcanza igual", async () => {
    await linea(2);
    await entregasDirectas(1);
    await prisma.articulo.update({ where: { id: 1 }, data: { stock_inicial: 5 } });

    const res = await compras.DELETE(req("DELETE"), ctx(1));
    expect(res.status).toBe(200);
    expect(await prisma.lista.count()).toBe(0);
  });
});

describe("ajustes de stock", () => {
  const ajuste = (cantidad, extra = {}) => ({
    fecha: "2026-06-01",
    id_articulo: 1,
    cantidad,
    motivo: "Conteo fisico",
    ...extra,
  });
  const crear = (cantidad, extra) => ajustes.POST(req("POST", ajuste(cantidad, extra)));

  it("un ajuste positivo suma al stock", async () => {
    expect((await crear(5)).status).toBe(201);
    expect(await getStockRestante(1)).toBe(5);
  });

  it("una baja mayor al stock se rechaza y no se guarda", async () => {
    await crear(2);
    const res = await crear(-3);

    expect(res.status).toBe(409);
    expect(await prisma.ajuste.count()).toBe(1);
    expect(await getStockRestante(1)).toBe(2);
  });

  it("una baja que entra en el stock se acepta", async () => {
    await crear(5);
    expect((await crear(-5)).status).toBe(201);
    expect(await getStockRestante(1)).toBe(0);
  });

  it("borrar un ajuste positivo que sostiene entregas se rechaza", async () => {
    const creado = (await (await crear(2)).json()).data;
    await entregasDirectas(2);

    const res = await ajustes.DELETE(req("DELETE"), ctx(creado.id));
    expect(res.status).toBe(409);
    expect(await prisma.ajuste.count()).toBe(1);
  });

  it("achicar un ajuste positivo por debajo de lo usado se rechaza", async () => {
    const creado = (await (await crear(4)).json()).data;
    await entregasDirectas(3);

    const res = await ajustes.PUT(req("PUT", ajuste(2)), ctx(creado.id));
    expect(res.status).toBe(409);
    expect((await prisma.ajuste.findUnique({ where: { id: creado.id } })).cantidad).toBe(4);
  });

  it("borrar una baja devuelve el stock y nunca se bloquea", async () => {
    await crear(5);
    const baja = (await (await crear(-3)).json()).data;

    expect((await ajustes.DELETE(req("DELETE"), ctx(baja.id))).status).toBe(200);
    expect(await getStockRestante(1)).toBe(5);
  });

  it("rechaza una cantidad en 0 y un motivo vacio", async () => {
    const res = await crear(0, { motivo: "" });
    const body = await res.json();

    expect(res.status).toBe(422);
    expect(body.error.fields.cantidad).toBeTypeOf("string");
    expect(body.error.fields.motivo).toBeTypeOf("string");
  });

  it("no se puede borrar un articulo que tiene ajustes", async () => {
    await crear(1);
    const res = await item("articulo").DELETE(req("DELETE"), ctx(1));
    expect(res.status).toBe(409);
  });
});

describe("entregas simultaneas", () => {
  const pedido = () =>
    entregar(req("POST", { fecha: "2026-04-02", id_articulo: 1, id_empleado: 1, cantidad: 1 }));

  it("dos entregas a la vez de la ultima unidad: una entra y la otra no", async () => {
    await prisma.articulo.update({ where: { id: 1 }, data: { stock_inicial: 1 } });

    const estados = (await Promise.all([pedido(), pedido()])).map((r) => r.status).sort();

    expect(estados).toEqual([201, 422]);
    expect(await prisma.entrega.count()).toBe(1);
    expect(await getStockRestante(1)).toBe(0);
  });

  it("con stock 3 y 8 pedidos a la vez, entran exactamente 3 y nunca queda negativo", async () => {
    await prisma.articulo.update({ where: { id: 1 }, data: { stock_inicial: 3 } });

    const respuestas = await Promise.all(Array.from({ length: 8 }, pedido));
    const estados = respuestas.map((r) => r.status);

    expect(estados.filter((s) => s === 201)).toHaveLength(3);
    expect(estados.filter((s) => s === 422)).toHaveLength(5);
    expect(await prisma.entrega.count()).toBe(3);
    expect(await getStockRestante(1)).toBe(0);
  });
});
