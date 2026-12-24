import { Loader2 } from "lucide-react";

/**
 * Lo que se ve mientras el servidor arma la vista elegida en el navbar (lo
 * usan los loading.jsx). Sin esto la pantalla anterior quedaba quieta hasta
 * que llegaba la nueva y parecia que la app se habia colgado.
 */
export default function Cargando() {
  return (
    <div
      role="status"
      aria-live="polite"
      className="flex h-full w-full flex-col items-center justify-center gap-3 text-slate-800"
    >
      <Loader2 className="h-10 w-10 animate-spin" aria-hidden="true" />
      <p className="text-lg font-medium">Cargando…</p>
    </div>
  );
}
