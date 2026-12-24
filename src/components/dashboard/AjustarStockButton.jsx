"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { NumberStepper } from "@/components/ui/number-stepper";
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
export function AjustarStockDialog({ articuloId, descripcion, abierto, onAbiertoChange }) {
  const router = useRouter();
  const setAbierto = onAbiertoChange;
  const [guardando, setGuardando] = useState(false);
  const [tipo, setTipo] = useState("suma");
  const [cantidad, setCantidad] = useState("");
  const [motivo, setMotivo] = useState("");
  const [errores, setErrores] = useState({});
  const [error, setError] = useState(null);

  // Cada vez que se abre arranca limpio.
  useEffect(() => {
    if (!abierto) return;
    setTipo("suma");
    setCantidad("");
    setMotivo("");
    setErrores({});
    setError(null);
  }, [abierto]);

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
              <NumberStepper
                className="border-slate-800"
                min={1}
                id="ajuste-cantidad"
                value={cantidad}
                onValueChange={setCantidad}
              />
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

/** Boton "Ajustar stock" para la edicion del articulo. */
export default function AjustarStockButton({ articuloId, descripcion }) {
  const [abierto, setAbierto] = useState(false);
  return (
    <>
      <Button
        type="button"
        variant="outline"
        className="text-accent-foreground"
        onClick={() => setAbierto(true)}
      >
        Ajustar stock
      </Button>
      <AjustarStockDialog
        articuloId={articuloId}
        descripcion={descripcion}
        abierto={abierto}
        onAbiertoChange={setAbierto}
      />
    </>
  );
}
