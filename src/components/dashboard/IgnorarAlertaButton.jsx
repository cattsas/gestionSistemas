"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

/**
 * "Ignorar" de una fila del aviso de stock bajo. Pide confirmacion porque es
 * permanente: el articulo no vuelve a aparecer hasta que se lo reactive desde
 * su edicion.
 */
export default function IgnorarAlertaButton({ articuloId, descripcion }) {
  const router = useRouter();
  const [abierto, setAbierto] = useState(false);
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState(null);

  async function confirmar() {
    setGuardando(true);
    setError(null);
    try {
      const res = await fetch(`/api/articulo/${articuloId}/ignorar-alerta`, { method: "POST" });
      if (!res.ok) {
        const body = await res.json().catch(() => null);
        setError(body?.error?.message ?? "No se pudo ignorar la alerta");
        return;
      }
      setAbierto(false);
      router.refresh();
    } catch (e) {
      console.error("Error al ignorar la alerta", e);
      setError("No se pudo contactar al servidor");
    } finally {
      setGuardando(false);
    }
  }

  return (
    <>
      <button
        type="button"
        onClick={() => setAbierto(true)}
        className="rounded-md border border-red-300 bg-white px-2 py-0.5 text-xs font-semibold text-red-700 hover:bg-red-100"
      >
        Ignorar
      </button>

      <Dialog open={abierto} onOpenChange={(v) => !guardando && setAbierto(v)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Ignorar alerta de stock</DialogTitle>
            <DialogDescription>
              {`¿Dejar de avisar el stock bajo de "${descripcion}" (#${articuloId})? No se va a volver a mostrar. Para reactivarlo, editá el artículo y poné "Ignorar alerta de stock bajo" en No.`}
            </DialogDescription>
          </DialogHeader>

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
            <Button type="button" onClick={confirmar} disabled={guardando}>
              {guardando ? "Guardando…" : "Ignorar"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
