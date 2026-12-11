"use client";

import { useEffect, useRef, useState } from "react";
import type { Contrato, TipoContrato } from "@/lib/tipos";

/** Campos do formulário de contrato: muda os rótulos conforme o tipo (Mensal ou Avulso). */
export function CamposContrato({ atual }: { atual?: Contrato }) {
  const padrao: TipoContrato = atual?.tipo ?? "mensal";
  const [tipo, setTipo] = useState<TipoContrato>(padrao);
  const ref = useRef<HTMLDivElement>(null);

  // Quando o formulário é limpo depois de salvar, volta o tipo para o padrão.
  useEffect(() => {
    const form = ref.current?.closest("form");
    if (!form) return;
    const voltar = () => setTipo(padrao);
    form.addEventListener("reset", voltar);
    return () => form.removeEventListener("reset", voltar);
  }, [padrao]);

  const avulso = tipo === "avulso";
  return (
    <div ref={ref} className="space-y-3">
      <div>
        <span className="rotulo">Tipo de contrato</span>
        <div className="grid grid-cols-2 gap-2">
          {(["mensal", "avulso"] as const).map((t) => (
            <label
              key={t}
              className={`flex cursor-pointer items-center justify-center gap-2 rounded-xl border px-3 py-2 text-sm font-bold ${tipo === t ? "border-vermelho bg-marfim" : "border-linha text-cinza"}`}
            >
              <input type="radio" name="tipo" value={t} checked={tipo === t} onChange={() => setTipo(t)} className="sr-only" />
              {t === "mensal" ? "Mensal" : "Avulso"}
            </label>
          ))}
        </div>
      </div>
      <div>
        <label className="rotulo" htmlFor="pacote">{avulso ? "Trabalho" : "Pacote"}</label>
        <input
          className="campo"
          id="pacote"
          name="pacote"
          required
          defaultValue={atual?.pacote}
          placeholder={avulso ? "Sessão de fotos do cardápio" : "Social media + 1 vídeo/mês"}
        />
      </div>
      <div>
        <label className="rotulo" htmlFor="valor_mensal">{avulso ? "Valor do trabalho (R$)" : "Valor mensal (R$)"}</label>
        <input
          className="campo"
          id="valor_mensal"
          name="valor_mensal"
          required
          defaultValue={atual ? String(atual.valor_mensal).replace(".", ",") : undefined}
        />
      </div>
      {avulso ? (
        <div>
          <label className="rotulo" htmlFor="inicio">Data do trabalho (vencimento da cobrança)</label>
          <input className="campo" id="inicio" name="inicio" type="date" defaultValue={atual?.inicio} />
        </div>
      ) : (
        <>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="rotulo" htmlFor="inicio">Início</label>
              <input className="campo" id="inicio" name="inicio" type="date" defaultValue={atual?.inicio} />
            </div>
            <div>
              <label className="rotulo" htmlFor="renovacao">Renovação</label>
              <input className="campo" id="renovacao" name="renovacao" type="date" defaultValue={atual?.renovacao ?? undefined} />
            </div>
          </div>
          <div>
            <label className="rotulo" htmlFor="dia_vencimento">Dia do vencimento da mensalidade</label>
            <input className="campo" id="dia_vencimento" name="dia_vencimento" type="number" min={1} max={31} defaultValue={atual?.dia_vencimento ?? 10} />
          </div>
        </>
      )}
      {avulso && <p className="text-xs text-cinza">Avulso é cobrado uma vez só: ao salvar, a cobrança entra em Pagamentos na data do trabalho.</p>}
    </div>
  );
}
