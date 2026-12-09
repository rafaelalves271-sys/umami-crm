"use client";

import { useRef, useState, useTransition } from "react";
import { createClient } from "@/lib/supabase/client";

type Resultado = { erro?: string; ok?: string } | undefined;

/**
 * Envia o arquivo direto do navegador para o Storage do Supabase (sem passar pela Vercel,
 * que limita o tamanho das requisições) e depois avisa o servidor com `aoEnviar(caminho)`.
 */
export function EnviarArquivo({
  bucket,
  pasta,
  aceitar,
  rotulo,
  aoEnviar,
  limiteMb = 200,
}: {
  bucket: "artes" | "relatorios";
  pasta: string;
  aceitar: string;
  rotulo: string;
  aoEnviar: (caminho: string) => Promise<Resultado>;
  limiteMb?: number;
}) {
  const ref = useRef<HTMLInputElement>(null);
  const [estado, setEstado] = useState<Resultado>();
  const [enviando, setEnviando] = useState(false);
  const [, iniciar] = useTransition();

  async function enviar(arquivo: File) {
    setEstado(undefined);
    if (arquivo.size > limiteMb * 1024 * 1024) {
      setEstado({ erro: `Arquivo maior que ${limiteMb} MB. Para vídeos longos, use um link do Drive na legenda.` });
      return;
    }
    setEnviando(true);
    const limpo = arquivo.name.normalize("NFD").replace(/[^\w.-]+/g, "-").toLowerCase();
    const caminho = `${pasta}/${Date.now()}-${limpo}`;
    const { error } = await createClient().storage.from(bucket).upload(caminho, arquivo, { upsert: false, contentType: arquivo.type });
    if (error) {
      setEnviando(false);
      setEstado({ erro: "Falha no envio do arquivo. Tente de novo." });
      return;
    }
    iniciar(async () => {
      const r = await aoEnviar(caminho);
      setEstado(r);
      setEnviando(false);
      if (ref.current) ref.current.value = "";
    });
  }

  return (
    <div className="space-y-2">
      <label className={`btn-primario cursor-pointer ${enviando ? "pointer-events-none opacity-50" : ""}`}>
        {enviando ? "Enviando…" : rotulo}
        <input
          ref={ref}
          type="file"
          accept={aceitar}
          className="sr-only"
          disabled={enviando}
          onChange={(e) => {
            const f = e.target.files?.[0];
            if (f) enviar(f);
          }}
        />
      </label>
      {estado?.erro && <p className="text-sm text-vermelho">{estado.erro}</p>}
      {estado?.ok && <p className="text-sm text-verde">{estado.ok}</p>}
    </div>
  );
}
