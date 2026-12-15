import type { Metadata } from "next";
import Image from "next/image";
import { BRIEFINGS } from "@/lib/briefings";
import { CamposBriefing } from "@/components/Briefing";
import { FormPublico } from "./FormPublico";
import { carimboInicio } from "./protecao";
import Link from "next/link";

export const metadata: Metadata = { title: "Briefing de foto e vídeo · Umami", robots: { index: false, follow: false } };

export default async function BriefingPublico({ searchParams }: PageProps<"/briefing">) {
  const { lead } = await searchParams;
  const def = BRIEFINGS.foto_video;
  return (
    <main className="min-h-dvh bg-marfim text-preto">
      <section className="bg-preto px-6 py-10 text-marfim">
        <div className="mx-auto max-w-2xl">
          <Image src="/marca/monograma-marfim.png" alt="Umami Estúdio Criativo" width={56} height={72} className="mb-6 h-14 w-auto select-none" priority />
          <h1 className="text-3xl leading-tight font-extrabold">Briefing da sua sessão de fotos e vídeos</h1>
          <p className="mt-3 text-marfim/80">
            Conte pra gente o que você quer mostrar. Leva uns 5 minutos e deixa a sessão muito mais certeira. É assim que trabalhamos com todos os nossos clientes.
          </p>
        </div>
      </section>
      <div className="mx-auto max-w-2xl px-4 py-8">
        <FormPublico>
          <input type="hidden" name="inicio" value={carimboInicio()} />
          <input type="hidden" name="lead" value={typeof lead === "string" ? lead : ""} />
          <div aria-hidden="true" className="absolute -left-[9999px] h-0 overflow-hidden">
            <label htmlFor="empresa_site">Não preencha este campo</label>
            <input id="empresa_site" name="empresa_site" tabIndex={-1} autoComplete="off" />
          </div>
          <fieldset className="cartao space-y-4 p-4">
            <legend className="sr-only">Seus dados</legend>
            <h2 className="font-extrabold">Seus dados</h2>
            <div className="grid gap-4 sm:grid-cols-2">
              <Linha id="restaurante" rotulo="Nome do restaurante" obrigatorio />
              <Linha id="contato_nome" rotulo="Seu nome" obrigatorio />
              <Linha id="whatsapp" rotulo="WhatsApp com DDD" tipo="tel" obrigatorio placeholder="(71) 99999-9999" />
              <Linha id="email" rotulo="E-mail" tipo="email" />
              <Linha id="instagram" rotulo="Instagram do restaurante" placeholder="@restaurante" />
              <Linha id="cidade" rotulo="Cidade" />
            </div>
          </fieldset>
          <CamposBriefing def={def} />
          <fieldset className="cartao space-y-3 p-4 text-sm">
            <legend className="sr-only">Privacidade</legend>
            <p>
              Usamos os seus dados para preparar e combinar a sessão de fotos e vídeos e falar com você sobre ela pelo WhatsApp ou e-mail.
              Eles ficam guardados no nosso CRM e não são vendidos nem repassados para outras empresas fazerem propaganda.
              Saiba mais e veja seus direitos na nossa{" "}
              <Link className="font-bold text-vermelho underline" href="/privacidade" target="_blank">Política de Privacidade</Link>.
            </p>
            <label className="flex items-start gap-2">
              <input type="checkbox" name="consentimento_marketing" value="sim" className="mt-1" />
              <span>Quero receber novidades, dicas e ofertas da Umami por WhatsApp e e-mail (opcional; dá para cancelar quando quiser).</span>
            </label>
          </fieldset>
        </FormPublico>
        <p className="mt-6 text-center text-xs text-cinza">Umami Estúdio Criativo · Fotografia, vídeo e marketing para restaurantes · <Link className="underline" href="/privacidade">Privacidade</Link></p>
      </div>
    </main>
  );
}

function Linha({ id, rotulo, tipo = "text", obrigatorio, placeholder }: { id: string; rotulo: string; tipo?: string; obrigatorio?: boolean; placeholder?: string }) {
  return (
    <div>
      <label className="rotulo" htmlFor={id}>
        {rotulo}
        {obrigatorio && <span className="text-vermelho"> *</span>}
      </label>
      <input className="campo" id={id} name={id} type={tipo} required={obrigatorio} placeholder={placeholder} maxLength={200} />
    </div>
  );
}
