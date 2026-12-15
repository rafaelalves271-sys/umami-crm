"use client";

import Link from "next/link";
import Script from "next/script";
import { usePathname } from "next/navigation";
import { useEffect, useState, useSyncExternalStore } from "react";

/**
 * Aviso de cookies com bloqueio prévio (LGPD): Google Analytics e Meta Pixel só carregam
 * DEPOIS que o visitante aceita. Sem aceite, nenhum script de rastreamento é baixado.
 *
 * Liga sozinho quando houver NEXT_PUBLIC_GA_ID e/ou NEXT_PUBLIC_META_PIXEL_ID na Vercel.
 * Sem essas variáveis o site só usa cookies essenciais e o aviso não aparece.
 * Só atua nas páginas públicas de marketing (PAGINAS_PUBLICAS); o CRM e a área do cliente nunca carregam rastreamento.
 */

const GA_ID = process.env.NEXT_PUBLIC_GA_ID ?? "";
const PIXEL_ID = process.env.NEXT_PUBLIC_META_PIXEL_ID ?? "";
const TEM_RASTREAMENTO = !!(GA_ID || PIXEL_ID);

const COOKIE = "umami_cookies";
const VERSAO = "1";
const EVENTO_ABRIR = "umami:preferencias-cookies";
const EVENTO_MUDOU = "umami:cookies-mudou";

/** Páginas onde o rastreamento pode rodar (com aceite). Adicione aqui as páginas públicas novas, como a vitrine de cursos. */
const PAGINAS_PUBLICAS = ["/briefing", "/privacidade", "/cursos"];

type Escolha = { estatistica: boolean; marketing: boolean };

function lerEscolha(): Escolha | null {
  const bruto = document.cookie.split("; ").find((c) => c.startsWith(`${COOKIE}=`))?.slice(COOKIE.length + 1);
  if (!bruto) return null;
  const v = new URLSearchParams(decodeURIComponent(bruto));
  if (v.get("v") !== VERSAO) return null;
  return { estatistica: v.get("e") === "1", marketing: v.get("m") === "1" };
}

function gravarEscolha(e: Escolha) {
  const anterior = lerEscolha();
  const valor = encodeURIComponent(`v=${VERSAO}&e=${e.estatistica ? 1 : 0}&m=${e.marketing ? 1 : 0}&d=${new Date().toISOString().slice(0, 10)}`);
  // 6 meses; depois perguntamos de novo
  document.cookie = `${COOKIE}=${valor}; Max-Age=${60 * 60 * 24 * 180}; Path=/; SameSite=Lax${location.protocol === "https:" ? "; Secure" : ""}`;
  // Revogação: apaga os cookies de terceiros e recarrega para descarregar os scripts
  const revogou = (anterior?.estatistica && !e.estatistica) || (anterior?.marketing && !e.marketing);
  if (revogou) {
    for (const nome of document.cookie.split("; ").map((c) => c.split("=")[0])) {
      if (/^(_ga|_gid|_gat|_fbp|_fbc)/.test(nome)) {
        const dominio = location.hostname.split(".").slice(-2).join(".");
        document.cookie = `${nome}=; Max-Age=0; Path=/`;
        document.cookie = `${nome}=; Max-Age=0; Path=/; Domain=.${dominio}`;
      }
    }
    location.reload();
    return;
  }
  window.dispatchEvent(new Event(EVENTO_MUDOU));
}

const assinar = (cb: () => void) => {
  window.addEventListener(EVENTO_MUDOU, cb);
  return () => window.removeEventListener(EVENTO_MUDOU, cb);
};
const fotografia = () => document.cookie.split("; ").find((c) => c.startsWith(`${COOKIE}=`)) ?? "";

export function ConsentimentoCookies() {
  const caminho = usePathname();
  const publica = PAGINAS_PUBLICAS.some((p) => caminho === p || caminho.startsWith(`${p}/`));
  const bruto = useSyncExternalStore(assinar, fotografia, () => "servidor");
  const [personalizar, setPersonalizar] = useState(false);
  const [forcarAberto, setForcarAberto] = useState(false);

  useEffect(() => {
    const abrir = () => {
      setForcarAberto(true);
      setPersonalizar(true);
    };
    window.addEventListener(EVENTO_ABRIR, abrir);
    return () => window.removeEventListener(EVENTO_ABRIR, abrir);
  }, []);

  if (!TEM_RASTREAMENTO || !publica || bruto === "servidor") return null;
  const escolha = bruto ? lerEscolha() : null;
  const mostrar = forcarAberto || !escolha;

  const salvar = (e: Escolha) => {
    gravarEscolha(e);
    setForcarAberto(false);
    setPersonalizar(false);
  };

  return (
    <>
      {escolha?.estatistica && GA_ID && (
        <>
          <Script src={`https://www.googletagmanager.com/gtag/js?id=${GA_ID}`} strategy="afterInteractive" />
          <Script id="ga-config" strategy="afterInteractive">
            {`window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}gtag('js',new Date());gtag('config',${JSON.stringify(GA_ID)});`}
          </Script>
        </>
      )}
      {escolha?.marketing && PIXEL_ID && (
        <Script id="meta-pixel" strategy="afterInteractive">
          {`!function(f,b,e,v,n,t,s){if(f.fbq)return;n=f.fbq=function(){n.callMethod?n.callMethod.apply(n,arguments):n.queue.push(arguments)};if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';n.queue=[];t=b.createElement(e);t.async=!0;t.src=v;s=b.getElementsByTagName(e)[0];s.parentNode.insertBefore(t,s)}(window,document,'script','https://connect.facebook.net/en_US/fbevents.js');fbq('init',${JSON.stringify(PIXEL_ID)});fbq('track','PageView');`}
        </Script>
      )}

      {mostrar && (
        <div role="dialog" aria-live="polite" aria-label="Aviso de cookies" className="fixed inset-x-3 bottom-3 z-50 mx-auto max-w-2xl rounded-2xl border border-linha bg-white p-4 text-sm text-preto shadow-xl">
          <p>
            Usamos cookies essenciais para o site funcionar e, se você permitir, cookies de estatística e de marketing para entender as visitas e
            mostrar anúncios mais relevantes. Saiba mais na <Link className="font-bold text-vermelho underline" href="/privacidade">Política de Privacidade</Link>.
          </p>
          {personalizar && (
            <Preferencias inicial={escolha ?? { estatistica: false, marketing: false }} salvar={salvar} />
          )}
          {!personalizar && (
            <div className="mt-3 flex flex-wrap gap-2">
              <button type="button" className="btn-primario" onClick={() => salvar({ estatistica: true, marketing: true })}>Aceitar todos</button>
              <button type="button" className="btn-secundario" onClick={() => salvar({ estatistica: false, marketing: false })}>Recusar</button>
              <button type="button" className="px-2 text-sm underline" onClick={() => setPersonalizar(true)}>Personalizar</button>
            </div>
          )}
        </div>
      )}
    </>
  );
}

function Preferencias({ inicial, salvar }: { inicial: Escolha; salvar: (e: Escolha) => void }) {
  const [e, setE] = useState(inicial);
  return (
    <div className="mt-3 space-y-2">
      <label className="flex items-start gap-2 text-cinza">
        <input type="checkbox" checked disabled className="mt-1" /> <span><b className="text-preto">Essenciais</b> · login e esta escolha. Sempre ligados.</span>
      </label>
      {GA_ID && (
        <label className="flex items-start gap-2">
          <input type="checkbox" className="mt-1" checked={e.estatistica} onChange={(x) => setE({ ...e, estatistica: x.target.checked })} />
          <span><b>Estatística</b> · Google Analytics, para contar visitas e ver quais páginas funcionam.</span>
        </label>
      )}
      {PIXEL_ID && (
        <label className="flex items-start gap-2">
          <input type="checkbox" className="mt-1" checked={e.marketing} onChange={(x) => setE({ ...e, marketing: x.target.checked })} />
          <span><b>Marketing</b> · Meta Pixel, para medir e direcionar anúncios no Instagram e Facebook.</span>
        </label>
      )}
      <div className="flex flex-wrap gap-2 pt-1">
        <button type="button" className="btn-primario" onClick={() => salvar(e)}>Salvar escolha</button>
        <button type="button" className="btn-secundario" onClick={() => salvar({ estatistica: false, marketing: false })}>Recusar todos</button>
      </div>
    </div>
  );
}

/** Botão para reabrir o aviso e mudar a escolha (fica na Política de Privacidade). */
export function BotaoPreferenciasCookies() {
  if (!TEM_RASTREAMENTO) {
    return <p className="text-sm text-cinza">No momento este site não usa cookies de estatística nem de marketing.</p>;
  }
  return (
    <button type="button" className="btn-secundario" onClick={() => window.dispatchEvent(new Event(EVENTO_ABRIR))}>
      Preferências de cookies
    </button>
  );
}
