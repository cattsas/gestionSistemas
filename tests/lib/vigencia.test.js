import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { VIGENCIA_TTL_MS, olvidarVigencia, usuarioVigente } from "@/lib/auth/vigencia";
import { limpiarBase, prisma } from "../setup/db";

let usuario;

beforeEach(async () => {
  await limpiarBase();
  olvidarVigencia();
  usuario = await prisma.usuario.create({ data: { usuario: "ana", pass: "hash" } });
});

afterEach(() => limpiarBase());

const sesion = (extra = {}) => ({ sub: String(usuario.id), usuario: "ana", ...extra });

describe("usuarioVigente", () => {
  it("un usuario que existe tiene sesion vigente", async () => {
    expect(await usuarioVigente(sesion())).toBe(true);
  });

  it("un usuario eliminado deja de ser vigente cuando vence el cache", async () => {
    const t0 = 1_000_000;
    expect(await usuarioVigente(sesion(), t0)).toBe(true);

    await prisma.usuario.delete({ where: { id: usuario.id } });

    // Dentro del TTL se usa lo ultimo que se supo; pasado el TTL se vuelve a mirar.
    expect(await usuarioVigente(sesion(), t0 + VIGENCIA_TTL_MS - 1)).toBe(true);
    expect(await usuarioVigente(sesion(), t0 + VIGENCIA_TTL_MS + 1)).toBe(false);
  });

  it("un usuario eliminado antes de la primera consulta no es vigente", async () => {
    await prisma.usuario.delete({ where: { id: usuario.id } });
    expect(await usuarioVigente(sesion())).toBe(false);
  });

  it("un usuario renombrado tiene que volver a entrar", async () => {
    await prisma.usuario.update({ where: { id: usuario.id }, data: { usuario: "ana2" } });
    expect(await usuarioVigente(sesion())).toBe(false);
  });

  it.each([undefined, null, {}, { sub: "abc", usuario: "ana" }, { sub: "0", usuario: "ana" }])(
    "una sesion sin un id valido no es vigente (%j)",
    async (s) => {
      expect(await usuarioVigente(s)).toBe(false);
    }
  );
});
