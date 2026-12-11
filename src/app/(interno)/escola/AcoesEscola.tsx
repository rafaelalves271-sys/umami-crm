"use client";

import { useState, useTransition } from "react";
import { EnviarArquivo } from "@/components/EnviarArquivo";
import { definirArquivo, definirCapa, excluirProduto, marcarReembolsado, reenviarAcessoAluno } from "../escola-actions";

type Aviso = { ok?: string; erro?: string } | undefined;

function Retorno({ aviso }: { aviso: Aviso }) {
  if (!aviso) return null;
  return <span className={`block max-w-64 text-xs ${aviso.erro ? "text-vermelho" : "text-verde"}`}>{aviso.erro ?? aviso.ok}</span>;
}

export function EnviarCapa({ produtoId }: { produtoId: string }) {
  return (
    <EnviarArquivo
      bucket="cursos-capas"
      pasta={produtoId}
      aceitar="image/jpeg,image/png,image/webp"
      rotulo="Enviar capa (imagem em pé, 3:4)"
      limiteMb={5}
      aoEnviar={(caminho) => definirCapa(produtoId, caminho)}
    />
  );
}

export function EnviarPdf({ produtoId }: { produtoId: string }) {
  return (
    <EnviarArquivo
      bucket="cursos-arquivos"
      pasta={`originais/${produtoId}`}
      aceitar="application/pdf"
      rotulo="Enviar PDF do e-book"
      aoEnviar={(caminho, info) => definirArquivo(produtoId, caminho, info)}
    />
  );
}

export function BotaoExcluirProduto({ id, titulo }: { id: string; titulo: string }) {
  const [pendente, iniciar] = useTransition();
  const [aviso, setAviso] = useState<Aviso>();
  return (
    <span>
      <button
        type="button"
        disabled={pendente}
        className="text-sm text-cinza underline hover:text-vermelho"
        onClick={() => {
          if (window.confirm(`Excluir "${titulo}"? Esta ação não pode ser desfeita.`)) iniciar(async () => setAviso(await excluirProduto(id)));
        }}
      >
        Excluir
      </button>
      <Retorno aviso={aviso} />
    </span>
  );
}

export function BotaoReembolso({ id }: { id: string }) {
  const [pendente, iniciar] = useTransition();
  const [aviso, setAviso] = useState<Aviso>();
  return (
    <span>
      <button
        type="button"
        disabled={pendente}
        className="text-sm text-cinza underline hover:text-vermelho"
        onClick={() => {
          if (window.confirm("Marcar como reembolsado? O aluno perde o acesso a este material. A devolução do dinheiro é feita no painel do Mercado Pago."))
            iniciar(async () => setAviso(await marcarReembolsado(id)));
        }}
      >
        Reembolsado
      </button>
      <Retorno aviso={aviso} />
    </span>
  );
}

export function BotaoReenviar({ email }: { email: string }) {
  const [pendente, iniciar] = useTransition();
  const [aviso, setAviso] = useState<Aviso>();
  return (
    <span>
      <button type="button" disabled={pendente} className="text-sm text-cinza underline hover:text-preto" onClick={() => iniciar(async () => setAviso(await reenviarAcessoAluno(email)))}>
        {pendente ? "Enviando…" : "Reenviar acesso"}
      </button>
      <Retorno aviso={aviso} />
    </span>
  );
}
