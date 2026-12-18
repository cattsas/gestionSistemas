"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ChevronDown, ChevronUp } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

/**
 * "Ajustar stock" del articulo: abre un formulario con Suma/Resta, cantidad y
 * motivo, y crea un registro de la entidad `ajuste` (el stock se calcula, no es
 * una columna). La resta que dejaria el stock negativo la rechaza el servidor.
 */
export default function AjustarStockButton({ articuloId, descripcion }) {
  const router = useRouter();
  const [abierto, setAbierto] = useState(false);
  const [guardando, setGuardando] = useState(false);
  const [tipo, setTipo] = useState("suma");
  const [cantidad, setCantidad] = useState("");
  const [motivo, setMotivo] = useState("");
  const [errores, setErrores] = useState({});
  const [error, setError] = useState(null);

  function abrir() {
    setTipo("suma");
    setCantidad("");
    setMotivo("");
    setErrores({});
    setError(null);
    setAbierto(true);
  }

  function cambiarCantidad(delta) {
    const actual = Number.parseInt(cantidad, 10);
    const base = Number.isInteger(actual) ? actual : 0;
    setCantidad(String(Math.max(1, base + delta)));
  }

  async function guardar(e) {
    e.preventDefault();
    // El portal propaga el submit al <form> del articulo (React): no debe guardarlo.
    e.stopPropagation();
    setErrores({});
    setError(null);

    const n = Number(cantidad);
    if (!Number.isInteger(n) || n <= 0) {
      setErrores({ cantidad: "Ingrese un número entero mayor a 0" });
      return;
    }
    if (motivo.trim().length < 3) {
      setErrores({ motivo: "Mínimo 3 caracteres" });
      return;
    }

    setGuardando(true);
    try {
      const hoy = new Date().toLocaleDateString("en-CA"); // YYYY-MM-DD local
      const res = await fetch("/api/ajuste", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fecha: hoy,
          id_articulo: articuloId,
          cantidad: tipo === "resta" ? -n : n,
          motivo: motivo.trim(),
        }),
      });
      if (!res.ok) {
        const body = await res.json().catch(() => null);
        const campos = body?.error?.fields;
        if (campos && typeof campos === "object") {
          setErrores({
            cantidad: campos.cantidad,
            motivo: campos.motivo,
            ...(campos.id_articulo ? { general: campos.id_articulo } : {}),
          });
        }
        setError(body?.error?.message ?? "No se pudo registrar el ajuste");
        return;
      }
      setAbierto(false);
      router.refresh();
    } catch (err) {
      console.error("Error al ajustar el stock", err);
      setError("No se pudo contactar al servidor");
    } finally {
      setGuardando(false);
    }
  }

  return (
    <>
      <Button type="button" variant="outline" className="text-accent-foreground" onClick={abrir}>
        Ajustar stock
      </Button>

      <Dialog open={abierto} onOpenChange={(v) => !guardando && setAbierto(v)}>
        <DialogContent className="bg-green-800 text-slate-800">
          <form onSubmit={guardar} className="space-y-4">
            <DialogHeader>
              <DialogTitle>Ajustar stock</DialogTitle>
              <DialogDescription className="text-slate-800">{`${descripcion} (#${articuloId})`}</DialogDescription>
            </DialogHeader>

            <div className="space-y-1">
              <Label htmlFor="ajuste-tipo">Operación</Label>
              <Select value={tipo} onValueChange={setTipo}>
                <SelectTrigger id="ajuste-tipo" className="border-slate-800">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="suma">Suma</SelectItem>
                  <SelectItem value="resta">Resta</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1">
              <Label htmlFor="ajuste-cantidad">Cantidad</Label>
              {/* Flechas propias: las nativas del navegador no admiten colores. */}
              <div className="relative">
                <Input
                  className="border-slate-800 pr-8 [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none"
                  id="ajuste-cantidad"
                  type="number"
                  min="1"
                  step="1"
                  value={cantidad}
                  onChange={(e) => setCantidad(e.target.value)}
                />
                <div className="absolute inset-y-px right-px flex w-6 flex-col overflow-hidden rounded-r-md bg-green-800 text-slate-800">
                  <button
                    type="button"
                    tabIndex={-1}
                    aria-label="Aumentar cantidad"
                    onClick={() => cambiarCantidad(1)}
                    className="flex flex-1 items-center justify-center hover:bg-green-700"
                  >
                    <ChevronUp className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    tabIndex={-1}
                    aria-label="Disminuir cantidad"
                    onClick={() => cambiarCantidad(-1)}
                    className="flex flex-1 items-center justify-center hover:bg-green-700"
                  >
                    <ChevronDown className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
              {errores.cantidad && <p className="text-sm text-red-600">{errores.cantidad}</p>}
            </div>

            <div className="space-y-1">
              <Label htmlFor="ajuste-motivo">Motivo</Label>
              <Input
                className="border-slate-800"
                id="ajuste-motivo"
                type="text"
                maxLength={100}
                value={motivo}
                onChange={(e) => setMotivo(e.target.value)}
              />
              {errores.motivo && <p className="text-sm text-red-600">{errores.motivo}</p>}
            </div>

            {error && (
              <p className="text-sm text-red-600" role="alert">
                {error}
              </p>
            )}

            <DialogFooter className="gap-2">
              <Button
                type="button"
                variant="outline"
                className="text-accent-foreground"
                onClick={() => setAbierto(false)}
                disabled={guardando}
              >
                Cancelar
              </Button>
              <Button type="submit" disabled={guardando}>
                {guardando ? "Guardando…" : "Guardar ajuste"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </>
  );
}
