"use client";

import * as React from "react";

export interface ControlledStableTextareaProps
  extends Omit<
    React.TextareaHTMLAttributes<HTMLTextAreaElement>,
    "value" | "defaultValue" | "onChange"
  > {
  /** Identificador estable de la entidad dueña del campo (ej. obligation.id o evidence.id). */
  entityKey: string;
  /** Valor persistido externamente (ej. desde Dexie useLiveQuery). */
  value: string;
  /** Callback de persistencia (se invoca con debounce al escribir y de inmediato en onBlur/desmontaje). */
  onCommit: (nextValue: string) => void | Promise<void>;
  /** Callback opcional inmediato en cada pulsación (útil para indicadores de borrador o botones de IA). */
  onDraftChange?: (draftValue: string) => void;
  /** Contador que fuerza sincronización desde `value` (ej. tras respuesta de IA o "Traer del mes anterior"). */
  syncNonce?: number;
  /** Tiempo de debounce en milisegundos (por defecto 300 ms). */
  debounceMs?: number;
}

/**
 * Textarea controlado inmune a saltos de cursor cuando está conectado a
 * consultas reactivas (Dexie `useLiveQuery`) o actualizaciones asíncronas de IA.
 *
 * - Mantiene estado local inmediato (`draft`) para preservar `selectionStart`/`selectionEnd`.
 * - Nunca sobrescribe el borrador desde `value` mientras el campo tiene foco.
 * - Persiste con debounce (~300 ms) y fuerza guardado inmediato en `onBlur` o al cambiar de entidad.
 */
export function ControlledStableTextarea({
  entityKey,
  value,
  onCommit,
  onDraftChange,
  syncNonce = 0,
  debounceMs = 300,
  onFocus,
  onBlur,
  ...rest
}: ControlledStableTextareaProps) {
  const syncKey = `${entityKey}::${syncNonce}`;

  const [draft, setDraft] = React.useState<string>(value);
  const [isFocused, setIsFocused] = React.useState(false);
  const [prevSyncKey, setPrevSyncKey] = React.useState(syncKey);
  const [prevExternalValue, setPrevExternalValue] = React.useState(value);
  const [hasPendingWrite, setHasPendingWrite] = React.useState(false);

  const timerRef = React.useRef<ReturnType<typeof setTimeout> | null>(null);
  const pendingRef = React.useRef<{
    text: string;
    commit: (nextValue: string) => void | Promise<void>;
  } | null>(null);
  const onCommitRef = React.useRef(onCommit);

  React.useEffect(() => {
    onCommitRef.current = onCommit;
  }, [onCommit]);

  // Sincronización segura durante render (sin setState en useEffect, compatible con React 19 Compiler):
  // 1) Si cambió la entidad o se forzó sincronización (IA / revertir / traer mes anterior): adoptar `value`.
  if (prevSyncKey !== syncKey) {
    setPrevSyncKey(syncKey);
    setPrevExternalValue(value);
    setDraft(value);
    setHasPendingWrite(false);
  } else if (prevExternalValue !== value) {
    // 2) Si llegó un cambio externo de Dexie, solo sincronizar cuando el campo NO tiene foco ni escritura pendiente.
    setPrevExternalValue(value);
    if (!isFocused && !hasPendingWrite) {
      setDraft(value);
    }
  }

  const flushPending = React.useCallback(() => {
    if (timerRef.current) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    const pending = pendingRef.current;
    if (pending) {
      pendingRef.current = null;
      setHasPendingWrite(false);
      void pending.commit(pending.text);
    }
  }, []);

  // Si cambia `entityKey` o se desmonta el componente, asegurar que cualquier cambio pendiente se guarde.
  React.useEffect(() => {
    return () => {
      if (timerRef.current) {
        clearTimeout(timerRef.current);
        timerRef.current = null;
      }
      const pending = pendingRef.current;
      if (pending) {
        pendingRef.current = null;
        void pending.commit(pending.text);
      }
    };
  }, [entityKey]);

  // Si `syncNonce` se incrementa (acción de IA o revertir), descartar cualquier timer antiguo del borrador previo.
  React.useEffect(() => {
    if (syncNonce === 0) return;
    if (timerRef.current) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    pendingRef.current = null;
  }, [syncNonce]);

  const handleChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    const nextText = e.target.value;
    setDraft(nextText);
    setHasPendingWrite(true);
    onDraftChange?.(nextText);

    pendingRef.current = {
      text: nextText,
      commit: onCommitRef.current,
    };

    if (timerRef.current) {
      clearTimeout(timerRef.current);
    }
    timerRef.current = setTimeout(() => {
      timerRef.current = null;
      const pending = pendingRef.current;
      if (pending) {
        pendingRef.current = null;
        setHasPendingWrite(false);
        void pending.commit(pending.text);
      }
    }, debounceMs);
  };

  const handleFocus = (e: React.FocusEvent<HTMLTextAreaElement>) => {
    setIsFocused(true);
    onFocus?.(e);
  };

  const handleBlur = (e: React.FocusEvent<HTMLTextAreaElement>) => {
    setIsFocused(false);
    flushPending();
    onBlur?.(e);
  };

  return (
    <textarea
      {...rest}
      value={draft}
      onChange={handleChange}
      onFocus={handleFocus}
      onBlur={handleBlur}
    />
  );
}
