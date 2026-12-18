"use client";

import * as React from "react";
import { ChevronDown, ChevronUp } from "lucide-react";

import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

/**
 * Campo numerico entero con flechas propias (verde de fondo, azul de la
 * fuente). Las flechas nativas del navegador no admiten colores, asi que se
 * ocultan y se dibujan estas. `onValueChange` recibe el valor como string,
 * igual que un <input>, para usarlo con react-hook-form o con useState.
 */
const NumberStepper = React.forwardRef(
  ({ value, onValueChange, min = 1, disabled, className, ...props }, ref) => {
    function cambiar(delta) {
      const actual = Number.parseInt(value, 10);
      const base = Number.isInteger(actual) ? actual : 0;
      onValueChange(String(Math.max(min, base + delta)));
    }

    const flecha =
      "flex flex-1 items-center justify-center hover:bg-green-700 disabled:pointer-events-none disabled:opacity-50";

    return (
      <div className="relative">
        <Input
          {...props}
          ref={ref}
          type="number"
          step="1"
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
