import { beforeEach, describe, expect, it } from "vitest";
import {
  STOCK_BAJO,
  getAlertaStockBajo,
  getArticulosStockBajo,
  getStockMap,
  getStockRestante,
} from "@/lib/calcStock";
import { limpiarBase, prisma, sembrarBase } from "../setup/db";

beforeEach(async () => {
  await limpiarBase();
  await sembrarBase();
});

const comprar = (cantidad) =>
  prisma.lista.create({
    data: { compra: 1, articulo: 1, cantidad, precio_unitario: 100, precio_total: cantidad * 100 },
  });

const entregar = () =>
  prisma.entrega.create({
    data: { id_articulo: 1, id_empleado: 1, fecha: new Date("2026-03-01T00:00:00Z") },
  });

describe("calculo de stock", () => {
  it("un articulo sin movimientos da 0 y no lanza", () => {
    // Regresion: la version anterior devolvia NaN cuando no habia compras,
    // y eso rompia el listado entero con un 500.
    return expect(getStockRestante(1)).resolves.toBe(0);
  });

  it("un articulo inexistente da 0", async () => {
    await expect(getStockRestante(99999)).resolves.toBe(0);
  });

  it("stock = comprado - entregado", async () => {
    await comprar(10);
    await comprar(5);
    await entregar();
    await entregar();

    await expect(getStockRestante(1)).resolves.toBe(13);
  });

  it("puede quedar negativo si se entrego mas de lo comprado", async () => {
    await comprar(1);
    await entregar();
    await entregar();

    await expect(getStockRestante(1)).resolves.toBe(-1);
  });

  it("resuelve todos los articulos de una vez, sin una consulta por fila", async () => {
    await prisma.articulo.create({
      data: { id: 2, descripcion: "Otro", categoria: "discos", id_proveedor: 1 },
    });
    await comprar(7);

    const mapa = await getStockMap();

    expect(mapa.get(1)).toBe(7);
    // Todo articulo entra en el mapa aunque no tenga movimientos: parte de su
    // stock_inicial (0 por default).
    expect(mapa.get(2)).toBe(0);
  });

  it("el stock inicial cargado a mano suma al de compras y resta el de entregas", async () => {
    await prisma.articulo.update({ where: { id: 1 }, data: { stock_inicial: 20 } });
    await comprar(5);
    await entregar();

    await expect(getStockRestante(1)).resolves.toBe(24);
  });
});

describe("stock bajo", () => {
  it("el umbral es de 2 unidades", () => {
    expect(STOCK_BAJO).toBe(2);
  });

  it("incluye un articulo en 0, 1 y 2, y excluye uno en 3", async () => {
    await prisma.articulo.createMany({
      data: [
        { id: 2, descripcion: "Con 1", categoria: "otros", id_proveedor: 1, stock_inicial: 1 },
        { id: 3, descripcion: "Con 2", categoria: "otros", id_proveedor: 1, stock_inicial: 2 },
        { id: 4, descripcion: "Con 3", categoria: "otros", id_proveedor: 1, stock_inicial: 3 },
      ],
    });

    const bajos = await getArticulosStockBajo();

    // El articulo 1 de sembrarBase esta en 0: el mas urgente va primero.
    expect(bajos.map((a) => [a.id, a.stock])).toEqual([
      [1, 0],
      [2, 1],
      [3, 2],
    ]);
  });

  it("descuenta las entregas antes de comparar con el umbral", async () => {
    await prisma.articulo.update({ where: { id: 1 }, data: { stock_inicial: 3 } });
    expect(await getArticulosStockBajo()).toHaveLength(0);

    await entregar();
    expect((await getArticulosStockBajo()).map((a) => a.id)).toEqual([1]);
  });

  it("la alerta trae la descripcion y el stock, o null si no hace falta", async () => {
    await prisma.articulo.update({ where: { id: 1 }, data: { stock_inicial: 2 } });
    expect(await getAlertaStockBajo(1)).toEqual({ id: 1, descripcion: "Articulo Test", stock: 2 });

    await prisma.articulo.update({ where: { id: 1 }, data: { stock_inicial: 3 } });
    expect(await getAlertaStockBajo(1)).toBeNull();
    expect(await getAlertaStockBajo(99999)).toBeNull();
  });

  it("un articulo marcado para ignorar no aparece en el aviso ni en la alerta", async () => {
    await prisma.articulo.update({
      where: { id: 1 },
      data: { stock_inicial: 1, ignorar_alerta_stock: true },
    });

    expect(await getArticulosStockBajo()).toEqual([]);
    expect(await getAlertaStockBajo(1)).toBeNull();

    // Reactivarlo lo devuelve.
    await prisma.articulo.update({ where: { id: 1 }, data: { ignorar_alerta_stock: false } });
    expect((await getArticulosStockBajo()).map((a) => a.id)).toEqual([1]);
    expect(await getAlertaStockBajo(1)).not.toBeNull();
  });
});

describe("ajustes de stock", () => {
  const ajustar = (cantidad, id_articulo = 1) =>
    prisma.ajuste.create({
      data: { id_articulo, cantidad, motivo: "Prueba", fecha: new Date("2026-03-01T00:00:00Z") },
    });

  it("un ajuste positivo suma y uno negativo resta, en la consulta puntual y en el mapa", async () => {
    await comprar(10);
    await ajustar(3);
    await ajustar(-1);

    expect(await getStockRestante(1)).toBe(12);
    expect((await getStockMap()).get(1)).toBe(12);
  });

  it("el stock puntual coincide con el del mapa con compras, entregas y ajustes", async () => {
    await prisma.articulo.update({ where: { id: 1 }, data: { stock_inicial: 4 } });
    await comprar(6);
    await entregar();
    await ajustar(-2);

    expect(await getStockRestante(1)).toBe(7);
    expect((await getStockMap()).get(1)).toBe(7);
  });
});
