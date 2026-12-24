"use client";

import { useEffect, useState } from "react";

import { CATEGORIAS } from "@/lib/entities/articulo";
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
 * Alta rapida de un articulo desde la carga de una compra, para cuando todavia
 * no existe en la base. Pide lo justo (descripcion, categoria y proveedor) y
 * lo crea con stock inicial 0: el stock entra con la linea de la compra. Al
 * terminar avisa con onCreado({ value, label }) para que quede elegido.
 *
 * Tiene que renderizarse FUERA de cualquier <form>: el submit de un portal
 * burbujea por el arbol de React hasta el formulario que lo contenga.
 */
export default function NuevoArticuloDialog({
  abierto,
  onAbiertoChange,
  proveedorOptions = [],
  proveedorId,
  onCreado,
}) {
  const [guardando, setGuardando] = useState(false);
  const [descripcion, setDescripcion] = useState("");
  const [categoria, setCategoria] = useState("");
  const [proveedor, setProveedor] = useState("");
  const [errores, setErrores] = useState({});
  const [error, setError] = useState(null);

  // Cada vez que se abre arranca limpio, con el proveedor de la compra.
  useEffect(() => {
    if (!abierto) return;
    setDescripcion("");
    setCategoria("");
    setProveedor(proveedorId ? String(proveedorId) : "");
    setErrores({});
    setError(null);
  }, [abierto, proveedorId]);

  async function guardar(e) {
    e.preventDefault();
    e.stopPropagation();
    setError(null);

    const nuevos = {};
    const d = descripcion.trim();
    if (d.length < 3) nuevos.descripcion = "Mínimo 3 caracteres";
    else if (d.length > 50) nuevos.descripcion = "Máximo 50 caracteres";
    if (!categoria) nuevos.categoria = "Seleccione una categoría";
    if (!proveedor) nuevos.id_proveedor = "Seleccione un proveedor";
    setErrores(nuevos);
    if (Object.keys(nuevos).length > 0) return;

    setGuardando(true);
    try {
      const res = await fetch("/api/articulo", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          descripcion: d,
          categoria,
          id_proveedor: Number(proveedor),
          stock_inicial: 0,
        }),
      });
      const body = await res.json().catch(() => null);
      if (!res.ok) {
        if (body?.error?.fields) setErrores(body.error.fields);
        setError(body?.error?.message ?? "No se pudo crear el artículo");
        return;
      }
      const creado = body.data;
      onAbiertoChange(false);
      onCreado?.({ value: creado.id, label: creado.descripcion ?? d });
    } catch (err) {
      console.error("Error al crear el articulo", err);
      setError("No se pudo contactar al servidor");
    } finally {
      setGuardando(false);
    }
  }

  return (
    <Dialog open={abierto} onOpenChange={(v) => !guardando && onAbiertoChange(v)}>
      <DialogContent className="bg-green-800 text-slate-800">
        <form onSubmit={guardar} className="space-y-4">
          <DialogHeader>
            <DialogTitle>Nuevo artículo</DialogTitle>
            <DialogDescription className="text-slate-800">
              Se crea con stock 0; el stock entra con la línea de esta compra.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-1">
            <Label htmlFor="nuevo-art-descripcion">Descripción</Label>
            <Input
              id="nuevo-art-descripcion"
              className="border-slate-800"
              maxLength={50}
              value={descripcion}
              onChange={(e) => setDescripcion(e.target.value)}
              autoFocus
            />
            {errores.descripcion && <p className="text-sm text-red-600">{errores.descripcion}</p>}
          </div>

          <div className="space-y-1">
            <Label htmlFor="nuevo-art-categoria">Categoría</Label>
            <Select value={categoria} onValueChange={setCategoria}>
              <SelectTrigger id="nuevo-art-categoria" className="border-slate-800">
                <SelectValue placeholder="Seleccione categoría" />
              </SelectTrigger>
              <SelectContent>
                {CATEGORIAS.map((c) => (
                  <SelectItem key={c} value={c}>
                    {c}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {errores.categoria && <p className="text-sm text-red-600">{errores.categoria}</p>}
          </div>

          <div className="space-y-1">
            <Label htmlFor="nuevo-art-proveedor">Proveedor</Label>
            <Select value={proveedor} onValueChange={setProveedor}>
              <SelectTrigger id="nuevo-art-proveedor" className="border-slate-800">
                <SelectValue placeholder="Seleccione proveedor" />
              </SelectTrigger>
              <SelectContent>
                {proveedorOptions.map((o) => (
                  <SelectItem key={o.value} value={String(o.value)}>
                    {o.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {errores.id_proveedor && <p className="text-sm text-red-600">{errores.id_proveedor}</p>}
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
              onClick={() => onAbiertoChange(false)}
              disabled={guardando}
            >
              Cancelar
            </Button>
            <Button type="submit" disabled={guardando}>
              {guardando ? "Guardando…" : "Crear artículo"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
