"use client";

import { useState, useTransition } from "react";
import { EnviarArquivo } from "@/components/EnviarArquivo";
import { LinkPublico } from "@/components/LinkPublico";
import { avisarEntrega, excluirArquivoEntrega, excluirEntrega, registrarArquivoEntrega, renovarLinkPublico } from "../../conteudo-actions";

export function EnviarParaEntrega({ entregaId, clienteId }: { entregaId: string; clienteId: string }) {
  return (
    <EnviarArquivo
      bucket="entregas"
      pasta={`${clienteId}/${entregaId}`}
      aceitar="image/*,video/*,application/pdf,application/zip"
      rotulo="+ Enviar arquivos pelo CRM (opcional)"
      multiplo
      aoEnviar={(caminho, info) => registrarArquivoEntrega(entregaId, caminho, info)}
    />
  );
}

export function BotoesEntrega({ entregaId, titulo, linkPublico, validoAte, expirado }: { entregaId: string; titulo: string; linkPublico: string; validoAte: string | null; expirado: boolean }) {
  const [pendente, iniciar] = useTransition();
  const [msg, setMsg] = useState<string | null>(null);
  return (
    <div className="flex flex-wrap items-center gap-3 text-sm">
      <button type="button" className="btn-secundario py-1" disabled={pendente} onClick={() => iniciar(async () => {
        const r = await avisarEntrega(entregaId);
        setMsg(r.erro ?? r.ok ?? null);
      })}>Avisar cliente por e-mail</button>
      <LinkPublico link={linkPublico} rotulo="Copiar link das fotos" validoAte={validoAte} expirado={expirado} renovar={() => renovarLinkPublico("entregas", entregaId)} />
      <button type="button" className="text-cinza underline hover:text-vermelho" disabled={pendente} onClick={() => {
        if (window.confirm(`Excluir a entrega "${titulo}" e todos os arquivos dela?`)) iniciar(() => excluirEntrega(entregaId));
      }}>Excluir entrega</button>
      {msg && <span className="text-cinza">{msg}</span>}
    </div>
  );
}

export function RemoverArquivo({ id, nome }: { id: string; nome: string }) {
  const [pendente, iniciar] = useTransition();
  return (
    <button type="button" disabled={pendente} className="text-xs text-cinza underline hover:text-vermelho" onClick={() => {
      if (window.confirm(`Remover ${nome}?`)) iniciar(() => excluirArquivoEntrega(id));
    }}>remover</button>
  );
}
