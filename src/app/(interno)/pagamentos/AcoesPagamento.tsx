"use client";

import { useState, useTransition } from "react";
import { enviarLembreteAgora, excluirPagamento, gerarMensalidadesDoMes, marcarRecebido } from "../pagamentos-actions";

export function BotaoRecebido({ id, pago }: { id: string; pago: boolean }) {
  const [pendente, iniciar] = useTransition();
  return (
    <button
      type="button"
      disabled={pendente}
      className="text-sm text-cinza underline hover:text-preto disabled:opacity-50"
      onClick={() => iniciar(() => marcarRecebido(id, !pago))}
    >
      {pago ? "Desfazer recebimento" : "Marcar como pago"}
    </button>
  );
}

export function BotaoLembrete({ id, enviado }: { id: string; enviado: boolean }) {
  const [pendente, iniciar] = useTransition();
  const [aviso, setAviso] = useState<{ ok?: string; erro?: string }>();
  return (
    <span className="inline-flex flex-col">
      <button
        type="button"
        disabled={pendente}
        className="text-left text-sm text-cinza underline hover:text-preto disabled:opacity-50"
        onClick={() => {
          if (enviado && !window.confirm("O lembrete já foi enviado. Enviar de novo?")) return;
          iniciar(async () => setAviso(await enviarLembreteAgora(id)));
        }}
      >
        {pendente ? "Enviando…" : enviado ? "Reenviar lembrete" : "Enviar lembrete agora"}
      </button>
      {aviso && <span className={`max-w-56 text-xs ${aviso.erro ? "text-vermelho" : "text-verde"}`}>{aviso.erro ?? aviso.ok}</span>}
    </span>
  );
}

export function BotaoExcluirPagamento({ id, descricao }: { id: string; descricao: string }) {
  const [pendente, iniciar] = useTransition();
  return (
    <button
      type="button"
      disabled={pendente}
      className="text-sm text-cinza underline hover:text-vermelho"
      onClick={() => {
        if (window.confirm(`Excluir o pagamento "${descricao}"?`)) iniciar(() => excluirPagamento(id));
      }}
    >
      Excluir
    </button>
  );
}

export function BotaoGerarMensalidades({ mes }: { mes: string }) {
  const [pendente, iniciar] = useTransition();
  const [aviso, setAviso] = useState<string>();
  return (
    <span className="inline-flex items-center gap-2">
      <button
        type="button"
        disabled={pendente}
        className="btn-secundario"
        title="Cria as mensalidades deste mês a partir dos contratos ativos (sem duplicar)"
        onClick={() => iniciar(async () => {
          const r = await gerarMensalidadesDoMes(mes);
          setAviso(r.erro ?? r.ok);
        })}
      >
        {pendente ? "Gerando…" : "Gerar mensalidades dos contratos"}
      </button>
      {aviso && <span className="text-sm text-cinza">{aviso}</span>}
    </span>
  );
}
