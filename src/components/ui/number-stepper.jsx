"use client";

import * as React from "react";
import { ChevronDown, ChevronUp } from "lucide-react";

import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

/**
 * Campo numerico con flechas propias (verde de fondo, azul de la
 * fuente). Las flechas nativas del navegador no admiten colores, asi que se
 * ocultan y se dibujan estas. `min` es opcional (sin minimo, se puede bajar de 0); `paso` es lo que suman
 * las flechas y `step` lo que acepta el input. `onValueChange` recibe el valor como string,
 * igual que un <input>, para usarlo con react-hook-form o con useState.
 */
const NumberStepper = React.forwardRef(
  ({ value, onValueChange, min, step = "1", paso = 1, disabled, className, ...props }, ref) => {
    function cambiar(delta) {
      const actual = Number.parseFloat(value);
      const base = Number.isFinite(actual) ? actual : 0;
      // Redondeo a 2 decimales: 0.1 + 0.2 no debe dejar 0.30000000000000004.
      let nuevo = Math.round((base + delta * paso) * 100) / 100;
      if (min !== undefined) nuevo = Math.max(min, nuevo);
      onValueChange(String(nuevo));
    }

    const flecha =
      "flex flex-1 items-center justify-center hover:bg-green-700 disabled:pointer-events-none disabled:opacity-50";

    return (
      <div className="relative">
        <Input
          {...props}
          ref={ref}
          type="number"
          step={step}
          min={min}
          disabled={disabled}
          value={value ?? ""}
          onChange={(e) => onValueChange(e.target.value)}
          className={cn(
            "pr-8 [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none",
            className
          )}
        />
        <div className="absolute inset-y-px right-px flex w-6 flex-col overflow-hidden rounded-r-md bg-green-800 text-slate-800">
          <button
            type="button"
            tabIndex={-1}
            disabled={disabled}
            aria-label="Aumentar"
            onClick={() => cambiar(1)}
            className={flecha}
          >
            <ChevronUp className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            tabIndex={-1}
            disabled={disabled}
            aria-label="Disminuir"
            onClick={() => cambiar(-1)}
            className={flecha}
          >
            <ChevronDown className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>
    );
  }
);
NumberStepper.displayName = "NumberStepper";

export { NumberStepper };
