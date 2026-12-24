import { describe, it, expect } from "vitest";
import { ipv4ConPuerto } from "@/lib/entities/zodUtils";

const schema = ipv4ConPuerto(20);
const ok = (v) => schema.safeParse(v).success;

describe("ipv4ConPuerto (IP de los DVR)", () => {
  it("acepta una IP sola", () => {
    expect(ok("192.168.1.10")).toBe(true);
    expect(ok("192.168.100.100")).toBe(true);
  });

  it("acepta IP:puerto, incluso la mas larga que entra en 20 caracteres", () => {
    expect(ok("192.168.1.10:8080")).toBe(true);
    expect(ok("192.168.100.100:8080")).toBe(true); // 20 caracteres
    expect(ok("10.0.0.1:65535")).toBe(true);
  });

  it("rechaza lo que no entra en 20 caracteres", () => {
    expect(ok("192.168.100.100:65535")).toBe(false); // 21
  });

  it("rechaza IP invalida, puerto invalido y formatos raros", () => {
    expect(ok("999.1.1.1")).toBe(false);
    expect(ok("192.168.1.10:")).toBe(false);
    expect(ok("192.168.1.10:0")).toBe(false);
    expect(ok("192.168.1.10:70000")).toBe(false);
    expect(ok("192.168.1.10:80a")).toBe(false);
    expect(ok("192.168.1.10:80:90")).toBe(false);
    expect(ok("")).toBe(false);
    expect(ok("router.local:80")).toBe(false);
  });
});
