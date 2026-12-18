import { describe, expect, it } from "vitest";
import { destinoSeguro } from "@/lib/auth/destino";

describe("destinoSeguro (a donde volver tras el login)", () => {
  it("acepta rutas internas del dashboard", () => {
    expect(destinoSeguro("/dashboard")).toBe("/dashboard");
    expect(destinoSeguro("/dashboard/equipo")).toBe("/dashboard/equipo");
    expect(destinoSeguro("/dashboard/equipo/3?editar=1")).toBe("/dashboard/equipo/3?editar=1");
  });

  it.each([
    ["una URL absoluta", "https://sitio-ajeno.com/dashboard"],
    ["una URL sin protocolo", "//sitio-ajeno.com"],
    ["barras invertidas", "/\\sitio-ajeno.com"],
    ["barras invertidas tras dashboard", "/dashboard\\..\\sitio-ajeno.com"],
    ["un esquema javascript", "javascript:alert(1)"],
    ["un prefijo parecido", "/dashboardx"],
    ["una ruta fuera del dashboard", "/api/usuario"],
    ["una URL dentro de la query", "/dashboard?next=http://sitio-ajeno.com"],
    ["saltos de linea", "/dashboard\nLocation: https://sitio-ajeno.com"],
    ["vacio", ""],
    ["null", null],
    ["un numero", 5],
  ])("rechaza %s y vuelve al dashboard", (_nombre, valor) => {
    expect(destinoSeguro(valor)).toBe("/dashboard");
  });

  it("permite elegir otro destino por defecto", () => {
    expect(destinoSeguro("//x", "/dashboard/equipo")).toBe("/dashboard/equipo");
  });
});
