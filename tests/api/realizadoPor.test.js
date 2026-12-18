import { beforeEach, describe, expect, it } from "vitest";
import { collection, item } from "@/lib/api/crudRoute";
import { POST as entregar } from "@/app/api/entrega/route";
import { limpiarBase, prisma, sembrarBase } from "../setup/db";
import { ctx, req, reqComo } from "../fixtures";

// Cada movimiento guarda el usuario de la sesion que lo cargo. sembrarBase deja
// articulo 1 (stock 0), proveedor 1, empleado 1, equipo 1 y compra 1.

beforeEach(async () => {
  await limpiarBase();
  await sembrarBase();
  await prisma.articulo.update({ where: { id: 1 }, data: { stock_inicial: 10 } });
});

const FECHA = "2026-04-02";

const ALTAS = {
  compra: { fecha: FECHA, nro_comprobante: "A-1", proveedor: 1 },
  ajuste: { fecha: FECHA, id_articulo: 1, cantidad: 2, motivo: "Inventario" },
  mantenimiento: { equipo: 1, fecha: FECHA, tarea: "Limpieza", realizo: 1, observaciones: "ok" },
};

describe("realizado_por al crear", () => {
  it.each(Object.keys(ALTAS))("%s guarda el usuario de la sesion", async (nombre) => {
    const res = await collection(nombre).POST(await reqComo("maria", "POST", ALTAS[nombre]));
    const body = await res.json();

    expect(res.status).toBe(201);
    expect(body.data.realizado_por).toBe("maria");
    const fila = await prisma[nombre].findUnique({ where: { id: body.data.id } });
    expect(fila.realizado_por).toBe("maria");
  });

  it("entrega (ruta propia) guarda el usuario de la sesion", async () => {
    const res = await entregar(
      await reqComo("maria", "POST", { fecha: FECHA, id_articulo: 1, id_empleado: 1, cantidad: 1 })
    );
    expect(res.status).toBe(201);
    expect((await res.json()).data.realizado_por).toBe("maria");
  });

  it("sin sesion queda en null", async () => {
    const res = await collection("ajuste").POST(req("POST", ALTAS.ajuste));
    expect((await res.json()).data.realizado_por).toBeNull();
  });

  it("una cookie alterada no cuenta como sesion", async () => {
    const r = await reqComo("maria", "POST", ALTAS.ajuste);
    const falsa = new Request(r.url, {
      method: "POST",
      headers: { "Content-Type": "application/json", Cookie: "gs_session=basura.token.falso" },
      body: JSON.stringify(ALTAS.ajuste),
    });
    expect((await (await collection("ajuste").POST(falsa)).json()).data.realizado_por).toBeNull();
  });

  it("el cliente no puede mandar otro usuario en el body", async () => {
    const res = await collection("ajuste").POST(
      await reqComo("maria", "POST", { ...ALTAS.ajuste, realizado_por: "otro" })
    );
    expect((await res.json()).data.realizado_por).toBe("maria");
  });
});

describe("realizado_por al editar", () => {
  it("no cambia aunque otro usuario edite o mande el campo", async () => {
    const creado = await (
      await collection("ajuste").POST(await reqComo("maria", "POST", ALTAS.ajuste))
    ).json();

    const res = await item("ajuste").PUT(
      await reqComo("pedro", "PUT", { ...ALTAS.ajuste, motivo: "Corregido", realizado_por: "pedro" }),
      ctx(creado.data.id)
    );
    const body = await res.json();

    expect(res.status).toBe(200);
    expect(body.data.motivo).toBe("Corregido");
    expect(body.data.realizado_por).toBe("maria");
  });

  it("el GET lo devuelve y reenviarlo al PUT no rompe nada", async () => {
    const creado = await (
      await collection("mantenimiento").POST(await reqComo("maria", "POST", ALTAS.mantenimiento))
    ).json();
    const leido = await (await item("mantenimiento").GET(req("GET"), ctx(creado.data.id))).json();

    expect(leido.data.realizado_por).toBe("maria");
    const res = await item("mantenimiento").PUT(req("PUT", leido.data), ctx(creado.data.id));
    expect(res.status).toBe(200);
    expect((await res.json()).data.realizado_por).toBe("maria");
  });

  it("los registros anteriores (sin usuario) se listan con null", async () => {
    const lista = await (await collection("compra").GET()).json();
    expect(lista.data[0].realizado_por).toBeNull();
  });
});
