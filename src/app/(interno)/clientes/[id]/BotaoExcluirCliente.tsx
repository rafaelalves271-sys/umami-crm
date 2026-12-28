"use client";

import { useState, useTransition } from "react";
import { Dialogo } from "@/components/Dialogo";
import { excluirCliente } from "../../actions";

export function BotaoExcluirCliente({ id, nome }: { id: string; nome: string }) {
  const [digitado, setDigitado] = useState("");
  const [erro, setErro] = useState<string | null>(null);
  const [pendente, iniciar] = useTransition();
  const confere = digitado.trim().toLowerCase() === nome.trim().toLowerCase();

  return (
    <Dialogo botao="Excluir cliente" titulo={`Excluir ${nome}?`} classeBotao="text-sm text-cinza underline hover:text-vermelho">
      <div className="space-y-4 text-sm">
        <div>
          <p className="font-bold">Vai ser apagado para sempre:</p>
          <ul className="mt-1 list-disc space-y-0.5 pl-5">
            <li>Dados, contatos e linha do tempo</li>
            <li>Contratos</li>
            <li>Calendário de posts, artes, tarefas e sessões da agenda</li>
            <li>Entregas, relatórios, briefings e solicitações (com os arquivos enviados)</li>
            <li>Os logins deste cliente na área do cliente</li>
            <li>Pagamentos ainda não recebidos (inclusive os atrasados)</li>
          </ul>
        </div>
        <p>
          <span className="font-bold">Continua guardado:</span> os pagamentos já recebidos ficam em Pagamentos com o nome do cliente,
          para a receita dos meses passados não mudar. Propostas e leads também ficam.
        </p>
        <p className="rounded-xl bg-vermelho/10 p-3 text-vermelho">
          Isso não pode ser desfeito. Se o cliente só parou de trabalhar com vocês, prefira desativar o cliente no botão “Ativo” ao lado do nome.
        </p>
        <div>
          <label className="rotulo" htmlFor="confirmar-exclusao">Para confirmar, digite o nome do cliente: <b>{nome}</b></label>
          <input
            id="confirmar-exclusao"
            className="campo"
            autoComplete="off"
            value={digitado}
            onChange={(e) => setDigitado(e.target.value)}
            placeholder={nome}
          />
        </div>
        {erro && <p className="text-vermelho">{erro}</p>}
        <button
          type="button"
          className="btn-primario w-full disabled:opacity-40"
          disabled={!confere || pendente}
          onClick={() => {
            setErro(null);
            iniciar(async () => {
              const r = await excluirCliente(id, digitado);
              if (r?.erro) setErro(r.erro);
            });
          }}
        >
          {pendente ? "Excluindo…" : "Excluir cliente para sempre"}
        </button>
      </div>
    </Dialogo>
  );
}
