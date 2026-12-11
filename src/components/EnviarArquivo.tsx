"use client";

import { useRef, useState, useTransition } from "react";
import { createClient } from "@/lib/supabase/client";

type Resultado = { erro?: string; ok?: string } | undefined;
export type InfoArquivo = { nome: string; tamanho: number; tipo: string };

/** Limite por arquivo do plano do Supabase (Free: 50 MB; Pro: até 500 GB). */
const LIMITE_PADRAO_MB = Number(process.env.NEXT_PUBLIC_LIMITE_UPLOAD_MB ?? 50);

/**
 * Envia arquivos direto do navegador para o Storage do Supabase (sem passar pela Vercel,
 * que limita o tamanho das requisições) e depois avisa o servidor com `aoEnviar`.
 */
export function EnviarArquivo({
  bucket,
  pasta,
  aceitar,
  rotulo,
  aoEnviar,
  limiteMb = LIMITE_PADRAO_MB,
  multiplo = false,
}: {
  bucket: "artes" | "relatorios" | "entregas" | "cursos-capas" | "cursos-arquivos";
  pasta: string;
  aceitar: string;
  rotulo: string;
  aoEnviar: (caminho: string, info: InfoArquivo) => Promise<Resultado>;
  limiteMb?: number;
  multiplo?: boolean;
}) {
  const ref = useRef<HTMLInputElement>(null);
  const [mensagens, setMensagens] = useState<{ erro?: string; ok?: string }[]>([]);
  const [progresso, setProgresso] = useState<string | null>(null);
  const [, iniciar] = useTransition();

  async function enviar(arquivos: File[]) {
    const saida: { erro?: string; ok?: string }[] = [];
    const supabase = createClient();
    let enviados = 0;
    for (const [i, arquivo] of arquivos.entries()) {
      setProgresso(arquivos.length > 1 ? `Enviando ${i + 1} de ${arquivos.length}…` : "Enviando…");
      if (arquivo.size > limiteMb * 1024 * 1024) {
        saida.push({ erro: `${arquivo.name}: maior que ${limiteMb} MB. Use o campo de link (Drive ou WeTransfer) para arquivos grandes.` });
        continue;
      }
      const limpo = arquivo.name.normalize("NFD").replace(/[^\w.-]+/g, "-").toLowerCase();
      const caminho = `${pasta}/${Date.now()}-${limpo}`;
      const { error } = await supabase.storage.from(bucket).upload(caminho, arquivo, { upsert: false, contentType: arquivo.type });
      if (error) {
        saida.push({ erro: `${arquivo.name}: falha no envio (${error.message}).` });
        continue;
      }
      const r = await aoEnviar(caminho, { nome: arquivo.name, tamanho: arquivo.size, tipo: arquivo.type });
      if (r?.erro) saida.push({ erro: `${arquivo.name}: ${r.erro}` });
      else enviados++;
      if (!multiplo && r?.ok) saida.push({ ok: r.ok });
    }
    if (multiplo && enviados) saida.push({ ok: `${enviados} arquivo(s) enviado(s).` });
    iniciar(() => {
      setMensagens(saida);
      setProgresso(null);
    });
    if (ref.current) ref.current.value = "";
  }

  return (
    <div className="space-y-2">
      <label className={`btn-primario cursor-pointer ${progresso ? "pointer-events-none opacity-50" : ""}`}>
        {progresso ?? rotulo}
        <input
          ref={ref}
          type="file"
          accept={aceitar}
          multiple={multiplo}
          className="sr-only"
          disabled={!!progresso}
          onChange={(e) => {
            const lista = Array.from(e.target.files ?? []);
            if (lista.length) {
              setMensagens([]);
              enviar(lista);
            }
          }}
        />
      </label>
      <p className="text-xs text-cinza">Até {limiteMb} MB por arquivo.</p>
      {mensagens.map((m, i) => (
        <p key={i} className={`text-sm ${m.erro ? "text-vermelho" : "text-verde"}`}>{m.erro ?? m.ok}</p>
      ))}
    </div>
  );
}
