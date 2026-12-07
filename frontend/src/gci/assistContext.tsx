import { createContext, useContext, useEffect } from "react";

/** El que l'opositor té obert ara mateix: l'assistent «?» hi centra les respostes. */
export interface AssistContext { service: string; concept: string; label: string }

export const AssistContextSetter = createContext<(context: AssistContext | null) => void>(() => undefined);

const MAX_CONCEPT = 7800;

export function useAssistContext(context: AssistContext | null) {
  const set = useContext(AssistContextSetter);
  const key = context ? `${context.service}\n${context.concept}` : "";
  useEffect(() => {
    set(context ? { ...context, concept: context.concept.slice(0, MAX_CONCEPT) } : null);
    return () => set(null);
  }, [key]); // eslint-disable-line react-hooks/exhaustive-deps
}
