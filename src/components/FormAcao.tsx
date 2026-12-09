"use client";

import { useActionState, useEffect, useRef } from "react";
import { Mensagem } from "./Marca";

type Estado = { erro?: string; ok?: string } | undefined;

/** Formulário ligado a uma Server Action: mostra erro/sucesso e limpa os campos ao salvar. */
export function FormAcao({
  acao,
  children,
  botao = "Salvar",
  limparAoSalvar = true,
  className = "space-y-3",
  fecharDialogo = false,
}: {
  acao: (estado: Estado, form: FormData) => Promise<Estado>;
  children: React.ReactNode;
  botao?: string;
  limparAoSalvar?: boolean;
  className?: string;
  /** Fecha o <dialog> em volta do formulário depois de salvar. */
  fecharDialogo?: boolean;
}) {
  const [estado, despachar, pendente] = useActionState(acao, undefined);
  const ref = useRef<HTMLFormElement>(null);
  useEffect(() => {
    if (estado?.ok) {
      if (limparAoSalvar) ref.current?.reset();
      if (fecharDialogo) ref.current?.closest("dialog")?.close();
    }
  }, [estado, limparAoSalvar, fecharDialogo]);

  return (
    <form ref={ref} action={despachar} className={className}>
      {children}
      <Mensagem estado={estado} />
      <button className="btn-primario" disabled={pendente}>{pendente ? "Salvando…" : botao}</button>
    </form>
  );
}

export function Campo({
  nome,
  rotulo,
  tipo = "text",
  padrao,
  obrigatorio,
  placeholder,
}: {
  nome: string;
  rotulo: string;
  tipo?: string;
  padrao?: string | number | null;
  obrigatorio?: boolean;
  placeholder?: string;
}) {
  return (
    <div>
      <label className="rotulo" htmlFor={nome}>{rotulo}</label>
      <input
        className="campo"
        id={nome}
        name={nome}
        type={tipo}
        defaultValue={padrao ?? undefined}
        required={obrigatorio}
        placeholder={placeholder}
      />
    </div>
  );
}

export function Selecao({
  nome,
  rotulo,
  opcoes,
  padrao,
  vazio,
}: {
  nome: string;
  rotulo: string;
  opcoes: Record<string, string> | { id: string; nome: string }[];
  padrao?: string | null;
  vazio?: string;
}) {
  const lista = Array.isArray(opcoes) ? opcoes : Object.entries(opcoes).map(([id, nome]) => ({ id, nome }));
  return (
    <div>
      <label className="rotulo" htmlFor={nome}>{rotulo}</label>
      <select className="campo" id={nome} name={nome} defaultValue={padrao ?? ""}>
        {vazio !== undefined && <option value="">{vazio}</option>}
        {lista.map((o) => (
          <option key={o.id} value={o.id}>{o.nome}</option>
        ))}
      </select>
    </div>
  );
}
