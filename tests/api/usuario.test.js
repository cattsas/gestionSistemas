import bcrypt from "bcryptjs";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { POST } from "@/app/api/usuario/route";
import { DELETE, PUT } from "@/app/api/usuario/[id]/route";
import { POST as reauth } from "@/app/api/reauth/route";
import { limpiarBase, prisma } from "../setup/db";
import { ctx, req } from "../fixtures";

// getSession lee cookies() de Next, que solo existe dentro de un pedido real.
const estado = vi.hoisted(() => ({ sesion: null }));
vi.mock("@/lib/auth/getSession", () => ({ getSession: async () => estado.sesion }));

const PASS_ADMIN = "claveDelAdmin99";
let admin;
let otro;

beforeEach(async () => {
  await limpiarBase();
  admin = await prisma.usuario.create({
    data: { usuario: "admin", pass: await bcrypt.hash(PASS_ADMIN, 10) },
  });
  otro = await prisma.usuario.create({
    data: { usuario: "otro", pass: await bcrypt.hash("claveDelOtro99", 10) },
  });
  estado.sesion = { sub: String(admin.id), usuario: "admin" };
});

const passDe = async (id) => (await prisma.usuario.findUnique({ where: { id } })).pass;

describe("modificar un usuario exige la contrasena de quien esta logueado", () => {
  const cambio = (extra = {}) => ({ usuario: "otro", pass: "claveNueva1234", ...extra });

  it("sin confirmarPass responde 422 y no cambia nada", async () => {
    const antes = await passDe(otro.id);
    const res = await PUT(req("PUT", cambio()), ctx(otro.id));
    const body = await res.json();

    expect(res.status).toBe(422);
    expect(body.error.fields.confirmarPass).toBeTypeOf("string");
    expect(await passDe(otro.id)).toBe(antes);
  });

  it("con una confirmarPass incorrecta responde 422 y no cambia nada", async () => {
    const antes = await passDe(otro.id);
    const res = await PUT(req("PUT", cambio({ confirmarPass: "incorrecta123" })), ctx(otro.id));

    expect(res.status).toBe(422);
    expect(await passDe(otro.id)).toBe(antes);
  });

  it("sin sesion responde 401", async () => {
    estado.sesion = null;
    const res = await PUT(req("PUT", cambio({ confirmarPass: PASS_ADMIN })), ctx(otro.id));
    expect(res.status).toBe(401);
  });

  it("con la contrasena correcta cambia la clave, guardada con hash", async () => {
    const res = await PUT(req("PUT", cambio({ confirmarPass: PASS_ADMIN })), ctx(otro.id));
    const body = await res.json();

    expect(res.status).toBe(200);
    expect(JSON.stringify(body)).not.toContain("claveNueva1234");
    expect(await bcrypt.compare("claveNueva1234", await passDe(otro.id))).toBe(true);
  });

  it("un confirmarPass que no es texto no rompe: se trata como incorrecto", async () => {
    const res = await PUT(req("PUT", cambio({ confirmarPass: 12345 })), ctx(otro.id));
    expect(res.status).toBe(422);
  });
});

describe("crear y borrar siguen exigiendo la contrasena", () => {
  it("crear sin confirmarPass responde 422 y no crea nada", async () => {
    const res = await POST(req("POST", { usuario: "nuevo", pass: "claveNueva1234" }));
    expect(res.status).toBe(422);
    expect(await prisma.usuario.count()).toBe(2);
  });

  it("crear con confirmarPass correcta responde 201", async () => {
    const res = await POST(
      req("POST", { usuario: "nuevo", pass: "claveNueva1234", confirmarPass: PASS_ADMIN })
    );
    expect(res.status).toBe(201);
  });

  it("borrar sin la contrasena responde 422", async () => {
    const res = await DELETE(req("DELETE", {}), ctx(otro.id));
    expect(res.status).toBe(422);
    expect(await prisma.usuario.count()).toBe(2);
  });

  it("no permite borrar el propio usuario", async () => {
    const res = await DELETE(req("DELETE", { pass: PASS_ADMIN }), ctx(admin.id));
    expect(res.status).toBe(409);
  });

  it("borra a otro usuario con la contrasena correcta", async () => {
    const res = await DELETE(req("DELETE", { pass: PASS_ADMIN }), ctx(otro.id));
    expect(res.status).toBe(200);
    expect(await prisma.usuario.count()).toBe(1);
  });
});

describe("/api/reauth", () => {
  it("verifica sin efectos de lado", async () => {
    expect((await reauth(req("POST", { pass: PASS_ADMIN }))).status).toBe(200);
    expect((await reauth(req("POST", { pass: "mal" }))).status).toBe(422);
  });
});
