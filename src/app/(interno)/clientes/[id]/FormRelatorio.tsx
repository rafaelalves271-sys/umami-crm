"use client";

import { useState } from "react";
import { EnviarArquivo } from "@/components/EnviarArquivo";
import { registrarRelatorio } from "../../conteudo-actions";

export function FormRelatorio({ clienteId, mesPadrao }: { clienteId: string; mesPadrao: string }) {
  const [mes, setMes] = useState(mesPadrao);
  const [resumo, setResumo] = useState("");
  return (
    <div className="space-y-3">
      <div>
        <label className="rotulo" htmlFor="mes">Mês</label>
        <input className="campo" id="mes" type="month" value={mes} onChange={(e) => setMes(e.target.value)} />
      </div>
      <div>
        <label className="rotulo" htmlFor="resumo">Resumo para o cliente</label>
        <textarea className="campo min-h-24" id="resumo" value={resumo} onChange={(e) => setResumo(e.target.value)} placeholder="Destaques do mês em 2 ou 3 frases" />
      </div>
      <EnviarArquivo
        bucket="relatorios"
        pasta={`${clienteId}/${mes}`}
        aceitar="application/pdf"
        rotulo="Enviar PDF e publicar"
        aoEnviar={async (caminho) => {
          const r = await registrarRelatorio(clienteId, mes, caminho, resumo);
          if (r?.ok) setResumo("");
          return r;
        }}
      />
      <p className="text-xs text-cinza">Ao publicar, o cliente recebe um e-mail automático (contatos e logins) com o link do relatório. Se já existir relatório neste mês, ele é substituído.</p>
    </div>
  );
}
