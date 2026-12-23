import { describe, it, expect } from "vitest";
import { z } from "zod";
import proveedor from "@/lib/entities/proveedor";

const schema = z.object(Object.fromEntries(proveedor.fields.map((f) => [f.name, f.zod])));
const base = { nombre: "ACME SRL", domicilio: "Av. Siempreviva 742", telefono: 1145000000 };

describe("proveedor: Cuenta_BIT y CBU opcionales", () => {
  it("se pueden omitir", () => {
    const r = schema.parse(base);
    expect(r.Cuenta_BIT ?? null).toBeNull();
    expect(r.CBU ?? null).toBeNull();
  });

  it("vacios y null llegan como null, no como 0", () => {
    const r = schema.parse({ ...base, Cuenta_BIT: "", CBU: "" });
    expect(r.Cuenta_BIT).toBeNull();
    expect(r.CBU).toBeNull();
    expect(schema.parse({ ...base, Cuenta_BIT: null, CBU: null }).Cuenta_BIT).toBeNull();
  });

  it("aceptan valores validos (CBU de 22 digitos como texto)", () => {
    const r = schema.parse({ ...base, Cuenta_BIT: "1234", CBU: "0170099220000067797370" });
    expect(r.Cuenta_BIT).toBe(1234);
    expect(r.CBU).toBe("0170099220000067797370");
  });

  it("rechazan negativos, decimales, desbordes y CBU de mas de 22 caracteres", () => {
    expect(schema.safeParse({ ...base, Cuenta_BIT: -1 }).success).toBe(false);
    expect(schema.safeParse({ ...base, Cuenta_BIT: 1.5 }).success).toBe(false);
    expect(schema.safeParse({ ...base, Cuenta_BIT: 3000000000 }).success).toBe(false);
    expect(schema.safeParse({ ...base, CBU: "1".repeat(23) }).success).toBe(false);
  });
});
