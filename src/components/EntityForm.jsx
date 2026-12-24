"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";

import { getEntity } from "@/lib/entities";
import {
  SIN_VALOR,
  buildZodSchema,
  emptyValues,
  formFields,
  formValues,
  labelOf,
} from "@/lib/entities/helpers";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { NumberStepper } from "@/components/ui/number-stepper";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

/**
 * Formulario para cualquiera de las 9 entidades.
 *
 * Se arma recorriendo entity.fields en vez de repetir un bloque por campo, y
 * las opciones de las claves foraneas llegan ya resueltas desde el Server
 * Component: sin fetch en el cliente ni estado de carga.
 */
export default function EntityForm({
  entityName,
  initialData = null,
  options = {},
  mode = "create",
  // Campos que no se muestran ni se editan, pero viajan fijos en el submit
  // (ej. la "compra" al cargar una linea desde el detalle de esa compra).
  fixedValues = {},
  // Valores con los que arranca el formulario de un alta (editables, a
  // diferencia de fixedValues). Ver valoresDesdeQuery.
  initialValues = {},
  // Si se definen, reemplazan el destino por defecto tras un alta o una
  // edicion exitosa (`/dashboard/${entityName}`). Strings, no funciones:
  // EntityForm es Client Component y quien lo usa suele ser un Server
  // Component, que no puede pasarle funciones como prop. Admiten el
  // placeholder "{id}", que se reemplaza por el id de la fila.
  afterCreateRedirect,
  afterUpdateRedirect,
  submitLabel,
  cancelHref,
  // Elemento extra alineado a la derecha de la fila de botones (ej. "Ajustar stock").
  accionDerecha = null,
  accionesLectura = null,
  // { nombreDeCampo: nodo } - un boton a la derecha de la etiqueta de ese campo
  // (ej. "Nuevo" junto al articulo de una linea de compra). Tiene que ser
  // type="button" y abrir cualquier dialogo FUERA de este formulario.
  accionesCampo = {},
  // Los calculados se muestran por defecto (solo lectura) en modo edicion.
  // Se puede apagar cuando ya se muestran en otro lado del layout, como el
  // importe_total de compra junto a su tabla de lineas.
  showComputed = true,
  // Se llaman justo antes de navegar, en el submit exitoso y en el Cancelar
  // respectivamente. A diferencia de afterCreateRedirect/afterUpdateRedirect
  // son funciones de verdad: solo las pueden pasar otros Client Components
  // (ej. LineasCompra, que las usa para salir del modo "editando" y volver a
  // "agregar" — necesario porque cancelar o guardar puede navegar a la misma
  // URL en la que ya se esta, y ese estado no se resetea solo).
  onSuccess,
  onCancel,
}) {
  const entity = getEntity(entityName);
  const router = useRouter();
  const [errorGeneral, setErrorGeneral] = useState(null);
  // Al alta, si el codigo ingresado en un campo con lookupAutofill ya existe,
  // se autocompletan los campos indicados con los de ese registro (ej. la
  // descripcion de un articulo a partir de su codigo).
  const [lookupHint, setLookupHint] = useState(null);
  // Si el servidor avisa que el articulo quedo con poco stock (ver
  // alerta_stock en la respuesta de /api/entrega), se muestra un modal y la
  // navegacion espera a que se lo cierre.
  const [alertaStock, setAlertaStock] = useState(null);
  const [ignorandoAlerta, setIgnorandoAlerta] = useState(false);
  const [errorAlerta, setErrorAlerta] = useState(null);

  const esAlta = mode === "create";
  const soloLectura = mode === "view";
  const modoValidacion = esAlta ? "create" : "update";

  // Campo "firmado" (cantidad de un ajuste): se carga como Suma/Resta mas una
  // cantidad positiva, y recien al enviar se convierte a numero con signo.
  const campoFirmado = entity.fields.find((f) => f.firmado);
  const [operacion, setOperacion] = useState(
    Number(initialData?.[campoFirmado?.name]) < 0 ? "resta" : "suma"
  );

  const form = useForm({
    resolver: zodResolver(buildZodSchema(entity, modoValidacion)),
    // fixedValues tambien tiene que ir en el default de edicion: un campo
    // fijo (ej. "compra" al editar una linea) no se renderiza, asi que si su
    // valor no viene de aca queda con lo que puso formValues para un campo
    // ausente (el centinela de "sin asignar"), y si es requerido la
    // validacion falla en silencio, sin nada que la muestre.
    defaultValues: esAlta
      ? { ...emptyValues(entity), ...initialValues, ...fixedValues }
      : {
          ...formValues(entity, initialData, modoValidacion),
          // La cantidad firmada se edita en positivo (la operacion va aparte).
          ...(campoFirmado
            ? { [campoFirmado.name]: String(Math.abs(Number(initialData?.[campoFirmado.name] ?? 0))) }
            : {}),
          ...fixedValues,
        },
  });

  async function onSubmit(values) {
    setErrorGeneral(null);

    const url = esAlta ? `/api/${entityName}` : `/api/${entityName}/${initialData.id}`;
    const payload = { ...values, ...fixedValues };
    if (campoFirmado) {
      const n = Math.abs(Number(values[campoFirmado.name]));
      if (!(n > 0)) {
        form.setError(campoFirmado.name, { type: "validate", message: "Debe ser mayor a 0" });
        return;
      }
      payload[campoFirmado.name] = operacion === "resta" ? -n : n;
    }

    try {
      const res = await fetch(url, {
        method: esAlta ? "POST" : "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const body = await res.json().catch(() => null);

      if (!res.ok) {
        const error = body?.error;
        // Los errores por campo vuelven al campo que los origino.
        if (error?.fields) {
          for (const [campo, mensaje] of Object.entries(error.fields)) {
            form.setError(campo, { type: "server", message: mensaje });
          }
        }
        setErrorGeneral(error?.message ?? "No se pudo guardar el registro");
        return;
      }

      onSuccess?.(body?.data);
      const destino = esAlta ? afterCreateRedirect : afterUpdateRedirect;
      const siguiente = (destino ?? `/dashboard/${entityName}`).replace("{id}", body?.data?.id);

      if (body?.data?.alerta_stock) {
        setAlertaStock({ ...body.data.alerta_stock, url: siguiente });
        return;
      }
      router.push(siguiente);
      router.refresh();
    } catch (error) {
      // Se loguea: un error de codigo dentro del try se veia igual que un corte
      // de red y no dejaba ninguna pista.
      console.error("Error al guardar", error);
      setErrorGeneral("No se pudo contactar al servidor");
    }
  }

  /**
   * Busca si ya existe un registro con ese valor. Si existe, autocompleta los
   * campos indicados (y el servidor, al guardar, va a sumar en vez de crear).
   * Si no existe, lo marca como error en el propio campo: no se puede elegir
   * un codigo nuevo a mano, solo referenciar uno que ya este.
   */
  async function buscarYAutocompletar(f, valor) {
    setLookupHint(null);
    if (valor === "" || valor == null) {
      form.clearErrors(f.name);
      return;
    }
    try {
      const res = await fetch(`/api/${entityName}/${valor}`);

      if (res.status === 404) {
        form.setError(f.name, {
          type: "manual",
          message: `No existe ${entity.label.one.toLowerCase()} con ese código`,
        });
        return;
      }
      if (!res.ok) return;

      const body = await res.json().catch(() => null);
      const row = body?.data;
      if (!row) return;

      form.clearErrors(f.name);
      for (const destino of f.lookupAutofill) {
        form.setValue(destino, row[destino] != null ? String(row[destino]) : "", {
          shouldValidate: true,
        });
      }
      setLookupHint("Código existente: se completaron sus datos. Lo que cargues se va a sumar a su stock actual.");
    } catch {
      // La busqueda es solo una ayuda: si falla, el usuario sigue cargando a mano.
    }
  }

  /**
   * Para una referencia (select) que declara lookupByCode: ademas de elegirla
   * del desplegable, se puede escribir el codigo del registro referenciado y
   * que la seleccione sola.
   */
  async function buscarReferenciaPorCodigo(f, valor) {
    setLookupHint(null);
    if (valor === "" || valor == null) return;
    const refEntity = getEntity(f.ref.entity);
    try {
      const res = await fetch(`/api/${f.ref.entity}/${valor}`);

      if (res.status === 404) {
        form.setError(f.name, {
          type: "manual",
          message: `No existe ${refEntity.label.one.toLowerCase()} con ese código`,
        });
        return;
      }
      if (!res.ok) return;

      const body = await res.json().catch(() => null);
      const row = body?.data;
      if (!row) return;

      form.clearErrors(f.name);
      form.setValue(f.name, String(row.id), { shouldValidate: true });
      setLookupHint(`Código ${valor}: ${labelOf(refEntity, row)}`);
    } catch {
      // La busqueda es solo una ayuda: si falla, se sigue eligiendo del desplegable.
    }
  }

  function renderControl(f, field) {
    const disabled = soloLectura;
    const conAutocompletado = esAlta && f.lookupAutofill?.length > 0;

    switch (f.control) {
      case "textarea":
        return <Textarea {...field} disabled={disabled} rows={3} />;

      case "password":
        return (
          <Input
            {...field}
            type="password"
            autoComplete="new-password"
            disabled={disabled}
            placeholder={esAlta ? "" : "Dejar vacío para no cambiarla"}
          />
        );

      case "number":
        if (f.sinFlechas) {
          return (
            <Input
              {...field}
              type="number"
              step="1"
              disabled={disabled}
              className="[appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none"
            />
          );
        }
        return (
          <NumberStepper
            {...field}
            min={f.min}
            disabled={disabled}
            onValueChange={field.onChange}
            onBlur={(e) => {
              field.onBlur();
              if (conAutocompletado) buscarYAutocompletar(f, e.target.value);
            }}
          />
        );

      case "float":
        // Las flechas suman de a 1; el input sigue aceptando centavos.
        return (
          <NumberStepper
            {...field}
            min={f.min}
            step="0.01"
            disabled={disabled}
            onValueChange={field.onChange}
          />
        );

      case "date":
        return <Input {...field} type="date" disabled={disabled} />;

      case "enum":
        return (
          <Select onValueChange={field.onChange} value={field.value ?? ""} disabled={disabled}>
            <FormControl>
              <SelectTrigger>
                <SelectValue placeholder={`Seleccione ${f.label.toLowerCase()}`} />
              </SelectTrigger>
            </FormControl>
            <SelectContent>
              {f.options.map((opt) => (
                <SelectItem key={opt} value={opt}>
                  {opt}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        );

      case "boolean":
        // Radix Select maneja strings: se usa "true"/"false" y el zod del
        // descriptor los convierte a booleano.
        return (
          <Select onValueChange={field.onChange} value={field.value ?? ""} disabled={disabled}>
            <FormControl>
              <SelectTrigger>
                <SelectValue placeholder={`Seleccione ${f.label.toLowerCase()}`} />
              </SelectTrigger>
            </FormControl>
            <SelectContent>
              <SelectItem value="true">Sí</SelectItem>
              <SelectItem value="false">No</SelectItem>
            </SelectContent>
          </Select>
        );

      case "reference": {
        const items = options[f.name] ?? [];
        const select = (
          <Select onValueChange={field.onChange} value={field.value ?? ""} disabled={disabled}>
            <FormControl>
              <SelectTrigger>
                <SelectValue placeholder={`Seleccione ${f.label.toLowerCase()}`} />
              </SelectTrigger>
            </FormControl>
            <SelectContent>
              {/* Radix no admite value="", por eso el centinela. */}
              {!f.required && <SelectItem value={SIN_VALOR}>— sin asignar —</SelectItem>}
              {items.map((opt) => (
                <SelectItem key={opt.value} value={String(opt.value)}>
                  {opt.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        );

        if (f.lookupByCode && esAlta) {
          // Ademas del desplegable, un campo aparte para elegir escribiendo
          // el codigo del registro referenciado.
          return (
            <div className="space-y-2">
              <Input
                type="number"
                step="1"
                // Sin flechas: es un campo para tipear el codigo, no para sumar.
                className="[appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none"
                placeholder="Buscar por código"
                disabled={disabled}
                onBlur={(e) => buscarReferenciaPorCodigo(f, e.target.value)}
              />
              {select}
            </div>
          );
        }

        return select;
      }

      default:
        return <Input {...field} type="text" disabled={disabled} />;
    }
  }

  // "No avisar más" del modal: marca el articulo y sigue como si se hubiera
  // cerrado el aviso.
  async function ignorarAlertaStock() {
    setIgnorandoAlerta(true);
    setErrorAlerta(null);
    try {
      const res = await fetch(`/api/articulo/${alertaStock.id}/ignorar-alerta`, { method: "POST" });
      if (!res.ok) {
        const cuerpo = await res.json().catch(() => null);
        setErrorAlerta(cuerpo?.error?.message ?? "No se pudo ignorar la alerta");
        return;
      }
      cerrarAlertaStock();
    } catch (error) {
      console.error("Error al ignorar la alerta", error);
      setErrorAlerta("No se pudo contactar al servidor");
    } finally {
      setIgnorandoAlerta(false);
    }
  }

  function cerrarAlertaStock(irAlArticulo = false) {
    const { url, id } = alertaStock;
    setAlertaStock(null);
    setErrorAlerta(null);
    router.push(irAlArticulo ? `/dashboard/articulo/${id}` : url);
    router.refresh();
  }

  const campos = formFields(entity, modoValidacion).filter((f) => !(f.name in fixedValues));

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-5 max-w-2xl mx-auto p-6">
        {campos.map((f) => (
          <FormField
            key={f.name}
            control={form.control}
            name={f.name}
            render={({ field }) => (
              <FormItem>
                {f.firmado && (
                  <div className="space-y-2">
                    <FormLabel>Operación</FormLabel>
                    <Select value={operacion} onValueChange={setOperacion} disabled={soloLectura}>
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="suma">Suma</SelectItem>
                        <SelectItem value="resta">Resta</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                )}
                {accionesCampo[f.name] ? (
                  <div className="flex items-center justify-between gap-2">
                    <FormLabel>
                      {f.label}
                      {f.required && <span className="text-destructive"> *</span>}
                    </FormLabel>
                    {accionesCampo[f.name]}
                  </div>
                ) : (
                  <FormLabel>
                    {f.label}
                    {f.required && <span className="text-destructive"> *</span>}
                  </FormLabel>
                )}
                {f.control === "enum" || f.control === "reference" || f.control === "boolean" ? (
                  renderControl(f, field)
                ) : (
                  <FormControl>{renderControl(f, field)}</FormControl>
                )}
                {esAlta && (f.lookupAutofill?.length > 0 || f.lookupByCode) && lookupHint && (
                  <p className="text-sm text-muted-foreground">{lookupHint}</p>
                )}
                <FormMessage />
              </FormItem>
            )}
          />
        ))}

        {/* Los calculados se muestran pero no se editan: los mantiene el servidor. */}
        {!esAlta &&
          showComputed &&
          (entity.computed ?? []).map((c) => (
            <div key={c.name} className="space-y-2">
              <span className="text-sm font-medium">{c.label}</span>
              <Input value={initialData?.[c.name] ?? ""} readOnly disabled />
              {soloLectura && c.detailLink && initialData?.[c.detailLink.idKey] && (
                // Viaja con el origen para que el "Volver" de esa pantalla, en
                // vez de ir a su listado, vuelva aca.
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    const origen = encodeURIComponent(`/dashboard/${entityName}/${initialData.id}`);
                    router.push(
                      `/dashboard/${c.detailLink.entity}/${initialData[c.detailLink.idKey]}?origen=${origen}`
                    );
                  }}
                >
                  Ver detalle
                </Button>
              )}
            </div>
          ))}

        {errorGeneral && (
          <p className="text-sm font-medium text-destructive" role="alert">
            {errorGeneral}
          </p>
        )}

        <div className="flex items-center gap-3 pt-2">
          {!soloLectura && (
            <Button type="submit" disabled={form.formState.isSubmitting}>
              {form.formState.isSubmitting ? "Guardando…" : submitLabel ?? "Guardar"}
            </Button>
          )}
          <Button
            type="button"
            variant="outline"
            onClick={() => {
              onCancel?.();
              router.push(cancelHref ?? `/dashboard/${entityName}`);
            }}
          >
            {soloLectura ? "Volver" : "Cancelar"}
          </Button>
          {soloLectura && (
            <Button
              type="button"
              onClick={() => router.push(`/dashboard/${entityName}/${initialData.id}?editar=1`)}
            >
              Editar
            </Button>
          )}
          {soloLectura && accionesLectura}
          {accionDerecha && <div className="ml-auto">{accionDerecha}</div>}
        </div>
      </form>

      <Dialog
        open={alertaStock !== null}
        onOpenChange={(abierto) => !abierto && cerrarAlertaStock()}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {alertaStock?.stock === 0 ? "Artículo sin stock" : "Stock bajo"}
            </DialogTitle>
            <DialogDescription>
              {alertaStock?.stock === 0
                ? `Con esta entrega, "${alertaStock?.descripcion}" (#${alertaStock?.id}) se quedó sin unidades.`
                : `Con esta entrega, de "${alertaStock?.descripcion}" (#${alertaStock?.id}) ${
                    alertaStock?.stock === 1 ? "queda 1 unidad" : `quedan ${alertaStock?.stock} unidades`
                  }.`}
            </DialogDescription>
          </DialogHeader>
          {errorAlerta && (
            <p className="text-sm text-red-600" role="alert">
              {errorAlerta}
            </p>
          )}
          <DialogFooter className="gap-2">
            <Button
              type="button"
              variant="outline"
              className="border-red-300 text-red-700 hover:bg-red-50"
              onClick={ignorarAlertaStock}
              disabled={ignorandoAlerta}
            >
              {ignorandoAlerta ? "Guardando…" : "Ignorar este artículo"}
            </Button>
            <Button
              type="button"
              variant="outline"
              className="text-accent-foreground"
              onClick={() => cerrarAlertaStock(true)}
              disabled={ignorandoAlerta}
            >
              Ver artículo
            </Button>
            <Button type="button" onClick={() => cerrarAlertaStock()} disabled={ignorandoAlerta}>
              Entendido
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </Form>
  );
}
