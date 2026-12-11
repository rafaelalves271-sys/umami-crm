"use client";

import { useEffect, useState } from "react";

type EventoInstalar = Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: string }> };

const CHAVE = "umami-instalar-dispensado";

// Registra o service worker e mostra um aviso discreto para instalar o app:
// no Android, um botão "Instalar"; no iPhone, o passo a passo do Safari.
export function AppInstalavel() {
  const [evento, setEvento] = useState<EventoInstalar | null>(null);
  const [iphone, setIphone] = useState(false);
  const [visivel, setVisivel] = useState(false);

  useEffect(() => {
    if ("serviceWorker" in navigator) {
      navigator.serviceWorker.register("/sw.js", { scope: "/", updateViaCache: "none" }).catch(() => {});
    }

    // A vitrine de cursos é um site público: não oferece instalar o app do CRM
    if (document.querySelector("[data-vitrine-cursos]")) return;

    const instalado =
      window.matchMedia("(display-mode: standalone)").matches ||
      (navigator as Navigator & { standalone?: boolean }).standalone === true;
    if (instalado || localStorage.getItem(CHAVE)) return;

    const ua = navigator.userAgent;
    const ehIos = /iPhone|iPad|iPod/.test(ua) || (ua.includes("Macintosh") && navigator.maxTouchPoints > 1);
    let timer: number | undefined;
    if (ehIos) {
      timer = window.setTimeout(() => {
        setIphone(true);
        setVisivel(true);
      }, 0);
    }

    const aoPoderInstalar = (e: Event) => {
      e.preventDefault();
      setEvento(e as EventoInstalar);
      setVisivel(true);
    };
    const aoInstalar = () => setVisivel(false);
    window.addEventListener("beforeinstallprompt", aoPoderInstalar);
    window.addEventListener("appinstalled", aoInstalar);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener("beforeinstallprompt", aoPoderInstalar);
      window.removeEventListener("appinstalled", aoInstalar);
    };
  }, []);

  function dispensar() {
    localStorage.setItem(CHAVE, "1");
    setVisivel(false);
  }

  async function instalar() {
    if (!evento) return;
    await evento.prompt();
    await evento.userChoice;
    setEvento(null);
    setVisivel(false);
  }

  if (!visivel) return null;

  return (
    <div
      role="dialog"
      aria-label="Instalar o app"
      className="fixed inset-x-3 z-50 mx-auto flex max-w-md items-start gap-3 rounded-2xl bg-preto p-4 text-sm text-marfim shadow-xl"
      style={{ bottom: "calc(env(safe-area-inset-bottom) + 12px)" }}
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/icone-192.png" alt="" width={40} height={40} className="shrink-0 rounded-xl" />
      <div className="min-w-0 flex-1">
        <p className="font-bold">Instale o app da Umami</p>
        {iphone ? (
          <p className="mt-1 text-marfim/80">
            No Safari, toque em <strong>Compartilhar</strong> (o quadrado com a seta) e depois em{" "}
            <strong>Adicionar à Tela de Início</strong>.
          </p>
        ) : (
          <p className="mt-1 text-marfim/80">Abra direto da tela inicial, em tela cheia, como um aplicativo.</p>
        )}
        <div className="mt-3 flex gap-2">
          {evento && (
            <button onClick={instalar} className="rounded-full bg-vermelho px-4 py-1.5 font-bold text-white">
              Instalar
            </button>
          )}
          <button onClick={dispensar} className="rounded-full px-3 py-1.5 text-marfim/70 underline">
            Agora não
          </button>
        </div>
      </div>
    </div>
  );
}
