import { useEffect, useState } from "react";
import { useParams } from "react-router";
import { api } from "../api";
import { useAuth } from "../auth";
import { LoadingSpinner } from "../components/LoadingSpinner";

// Només el calendari, a pantalla completa i amb el fons clar: sense capçalera, menú ni res del lloc.
export function CalendarOnlyFrame() {
  return <iframe className="calendar-only" src="/apps/calendari/?tema=clar" title="Calendari de la mare" />;
}

// Enllaç personal del calendari (per als germans): entra sense clau ni codi i obre només el calendari.
// L'adreça no canvia, perquè la puguin desar com a marcador o afegir-la a la pantalla d'inici del mòbil.
export function CalendarLinkPage() {
  const { token = "" } = useParams();
  const { completeLogin } = useAuth();
  const [state, setState] = useState<"loading" | "ok" | string>("loading");

  useEffect(() => {
    document.title = "Calendari de la mare";
    document.documentElement.dataset.theme = "light";
    document.querySelector('meta[name="theme-color"]')?.setAttribute("content", "#f6f5f2");
    // «Afegir a la pantalla d'inici» ha d'obrir aquest enllaç, no la portada del lloc.
    document.querySelector('link[rel="manifest"]')?.setAttribute("href", `/api/v1/auth/calendar-link/${encodeURIComponent(token)}/manifest`);
  }, [token]);

  useEffect(() => {
    let alive = true;
    api
      .calendarLink(token)
      .then((u) => {
        if (!alive) return;
        completeLogin(u);
        setState("ok");
      })
      .catch((e) => alive && setState((e as Error).message));
    return () => {
      alive = false;
    };
  }, [token, completeLogin]);

  if (state === "loading") return <LoadingSpinner />;
  if (state !== "ok") return <p className="status calendar-only-error">{state}</p>;
  return <CalendarOnlyFrame />;
}
