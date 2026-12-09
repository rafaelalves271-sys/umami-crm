"use client";

import { useState, useTransition } from "react";
import { duplicarProposta, excluirProposta, marcarEnviada } from "../../propostas-actions";

export function AcoesProposta({ id, link, zap }: { id: string; link: string; zap: string }) {
  const [copiado, setCopiado] = useState(false);
  const [pendente, iniciar] = useTransition();
  return (
    <div className="cartao space-y-2 p-4">
      <p className="rotulo">Enviar ao cliente</p>
      <a className="btn-secundario w-full" href={link} target="_blank" rel="noreferrer">Ver como o cliente vê</a>
      <button
        type="button"
        className="btn-secundario w-full"
        onClick={async () => {
          await navigator.clipboard.writeText(link);
          setCopiado(true);
          iniciar(() => marcarEnviada(id));
        }}
      >
        {copiado ? "Link copiado!" : "Copiar link"}
      </button>
      <a className="btn-primario w-full" href={zap} target="_blank" rel="noreferrer" onClick={() => iniciar(() => marcarEnviada(id))}>Enviar pelo WhatsApp</a>
      <p className="text-xs text-cinza">Salve antes de enviar. O cliente pode baixar em PDF pela própria página.</p>
      <div className="flex gap-3 border-t border-linha pt-2 text-sm">
        <button type="button" className="text-cinza underline" disabled={pendente} onClick={() => iniciar(() => duplicarProposta(id))}>Duplicar</button>
        <button type="button" className="text-cinza underline hover:text-vermelho" disabled={pendente} onClick={() => {
          if (window.confirm("Excluir esta proposta?")) iniciar(() => excluirProposta(id));
        }}>Excluir</button>
      </div>
    </div>
  );
}
