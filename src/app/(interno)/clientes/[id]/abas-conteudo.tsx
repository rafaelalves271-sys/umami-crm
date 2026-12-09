import { createClient } from "@/lib/supabase/server";
import { linksAssinados } from "@/lib/arquivos";
import { FORMATOS, STATUS_SOLICITACAO, deslocarMes, formatarData, hojeIsoData, limitesMes, nomeMes } from "@/lib/rotulos";
import type { Post, Relatorio, Solicitacao } from "@/lib/tipos";
import { CalendarioMes, datasDoMes } from "@/components/CalendarioMes";
import { Dialogo } from "@/components/Dialogo";
import { Campo, FormAcao, Selecao } from "@/components/FormAcao";
import { criarPost, criarSolicitacaoInterna } from "../../conteudo-actions";
import { FormRelatorio } from "./FormRelatorio";
import { AcoesSolicitacao } from "./AcoesSolicitacao";

export function FormNovoPost({ clienteId, data }: { clienteId: string; data?: string }) {
  return (
    <FormAcao acao={criarPost} botao="Criar post" fecharDialogo>
      <input type="hidden" name="cliente_id" value={clienteId} />
      <input type="hidden" name="abrir" value="1" />
      <Campo nome="titulo" rotulo="Título" obrigatorio placeholder="Reels do prato novo" />
      <div className="grid grid-cols-2 gap-3">
        <Campo nome="data_publicacao" rotulo="Data de publicação" tipo="date" padrao={data} obrigatorio />
        <Selecao nome="formato" rotulo="Formato" opcoes={FORMATOS} padrao="feed" />
      </div>
      <div>
        <label className="rotulo" htmlFor="legenda">Legenda</label>
        <textarea className="campo min-h-24" id="legenda" name="legenda" />
      </div>
      <Campo nome="prazo_aprovacao" rotulo="Prazo para o cliente aprovar" tipo="date" />
    </FormAcao>
  );
}

export async function AbaConteudo({ clienteId, mes }: { clienteId: string; mes: string }) {
  const supabase = await createClient();
  const { inicio, fim } = limitesMes(mes);
  const { data } = await supabase
    .from("posts")
    .select("id, data_publicacao, formato, titulo, status")
    .eq("cliente_id", clienteId)
    .gte("data_publicacao", inicio)
    .lte("data_publicacao", fim)
    .order("data_publicacao");
  const posts = (data ?? []) as Pick<Post, "id" | "data_publicacao" | "formato" | "titulo" | "status">[];

  return (
    <div>
      <div className="mb-4 flex justify-end">
        <Dialogo botao="+ Novo post" titulo="Novo post">
          <FormNovoPost clienteId={clienteId} />
        </Dialogo>
      </div>
      <CalendarioMes
        mes={mes}
        posts={posts}
        base={`/clientes/${clienteId}?aba=conteudo`}
        linkPost={(p) => `/clientes/${clienteId}/posts/${p.id}`}
        hoje={hojeIsoData()}
        datas={datasDoMes(mes)}
      />
    </div>
  );
}

export async function AbaRelatorios({ clienteId }: { clienteId: string }) {
  const supabase = await createClient();
  const { data } = await supabase.from("relatorios").select("*").eq("cliente_id", clienteId).order("mes", { ascending: false });
  const relatorios = (data ?? []) as Relatorio[];
  const links = await linksAssinados("relatorios", relatorios.map((r) => r.arquivo_path));
  const mesAnterior = deslocarMes(hojeIsoData().slice(0, 7), -1);

  return (
    <div className="grid gap-6 md:grid-cols-[1fr_320px]">
      <ul className="space-y-3">
        {relatorios.length === 0 && <p className="text-sm text-cinza">Nenhum relatório publicado.</p>}
        {relatorios.map((r) => (
          <li key={r.id} className="cartao flex items-start justify-between gap-4 p-4">
            <div>
              <p className="font-bold capitalize">{nomeMes(r.mes.slice(0, 7))}</p>
              {r.resumo && <p className="mt-1 text-sm whitespace-pre-line">{r.resumo}</p>}
              <p className="mt-1 text-xs text-cinza">Publicado em {formatarData(r.created_at)}</p>
            </div>
            {links[r.arquivo_path] && <a className="btn-secundario" href={links[r.arquivo_path]} target="_blank" rel="noreferrer">Abrir PDF</a>}
          </li>
        ))}
      </ul>
      <aside className="cartao h-fit p-4">
        <h2 className="mb-2 text-sm font-extrabold">Publicar relatório</h2>
        <FormRelatorio clienteId={clienteId} mesPadrao={mesAnterior} />
      </aside>
    </div>
  );
}

export async function AbaSolicitacoes({ clienteId }: { clienteId: string }) {
  const supabase = await createClient();
  const { data } = await supabase.from("solicitacoes").select("*").eq("cliente_id", clienteId).order("created_at", { ascending: false });
  const lista = (data ?? []) as Solicitacao[];
  return (
    <div className="grid gap-6 md:grid-cols-[1fr_320px]">
      <ul className="space-y-3">
        {lista.length === 0 && <p className="text-sm text-cinza">Nenhuma solicitação.</p>}
        {lista.map((s) => (
          <li key={s.id} className={`cartao flex items-start justify-between gap-4 p-4 ${s.status === "concluida" ? "opacity-60" : ""}`}>
            <div>
              <p className="font-bold">{s.titulo}</p>
              {s.descricao && <p className="mt-1 text-sm whitespace-pre-line">{s.descricao}</p>}
              <p className="mt-1 text-xs text-cinza">Aberta em {formatarData(s.created_at, true)} · {STATUS_SOLICITACAO[s.status]}</p>
            </div>
            <AcoesSolicitacao id={s.id} clienteId={clienteId} status={s.status} />
          </li>
        ))}
      </ul>
      <aside className="cartao h-fit p-4">
        <h2 className="mb-2 text-sm font-extrabold">Registrar pedido do cliente</h2>
        <FormAcao acao={criarSolicitacaoInterna} botao="Registrar">
          <input type="hidden" name="cliente_id" value={clienteId} />
          <Campo nome="titulo" rotulo="Pedido" obrigatorio />
          <div>
            <label className="rotulo" htmlFor="descricao-sol">Detalhes</label>
            <textarea className="campo min-h-20" id="descricao-sol" name="descricao" />
          </div>
        </FormAcao>
      </aside>
    </div>
  );
}
