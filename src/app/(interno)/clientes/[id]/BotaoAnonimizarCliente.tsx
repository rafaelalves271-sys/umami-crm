"use client";

import { useState, useTransition } from "react";
import { Dialogo } from "@/components/Dialogo";
import { anonimizarCliente } from "../../actions";

export function BotaoAnonimizarCliente({ id, nome }: { id: string; nome: string }) {
  const [digitado, setDigitado] = useState("");
  const [msg, setMsg] = useState<{ erro?: string; ok?: string } | null>(null);
  const [pendente, iniciar] = useTransition();
  const confere = digitado.trim().toLowerCase() === nome.trim().toLowerCase();

  return (
    <Dialogo botao="Anonimizar agora" titulo={`Anonimizar ${nome}?`} classeBotao="btn-secundario">
      <div className="space-y-4 text-sm">
        <div>
          <p className="font-bold">Vai ser apagado para sempre:</p>
          <ul className="mt-1 list-disc space-y-0.5 pl-5">
            <li>Nome, cidade, redes sociais e observações (o nome vira “Cliente anonimizado”)</li>
            <li>Contatos, linha do tempo, briefings e pedidos</li>
            <li>Posts, artes, entregas e relatórios, com os arquivos</li>
            <li>Os logins deste cliente na área do cliente</li>
            <li>O lead de origem e os nomes nas propostas</li>
          </ul>
        </div>
        <p><span className="font-bold">Continua guardado:</span> contratos e pagamentos (valores e datas, sem o nome), que a lei fiscal manda guardar.</p>
        <div>
          <label className="rotulo" htmlFor="confirmar-anonimizacao">Para confirmar, digite o nome do cliente: <b>{nome}</b></label>
          <input id="confirmar-anonimizacao" className="campo" autoComplete="off" value={digitado} onChange={(e) => setDigitado(e.target.value)} placeholder={nome} />
        </div>
        {msg?.erro && <p className="text-vermelho">{msg.erro}</p>}
        {msg?.ok && <p>{msg.ok}</p>}
        <button
          type="button"
          className="btn-primario w-full disabled:opacity-40"
          disabled={!confere || pendente}
          onClick={() => iniciar(async () => setMsg((await anonimizarCliente(id, digitado)) ?? null))}
        >
          {pendente ? "Anonimizando…" : "Anonimizar para sempre"}
        </button>
      </div>
    </Dialogo>
  );
}
