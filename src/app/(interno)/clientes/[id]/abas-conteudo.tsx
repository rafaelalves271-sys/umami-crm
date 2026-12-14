import { urlDoSistema } from "@/lib/email";
import { linkExpirado } from "@/lib/privacidade";
import { createClient } from "@/lib/supabase/server";
import { formatarTamanho, linksAssinados } from "@/lib/arquivos";
import { FORMATOS, STATUS_SOLICITACAO, deslocarMes, formatarData, hojeIsoData, limitesMes, nomeMes } from "@/lib/rotulos";
import type { Entrega, Post, Relatorio, Solicitacao } from "@/lib/tipos";
import { CalendarioMes, datasDoMes } from "@/components/CalendarioMes";
import { Dialogo } from "@/components/Dialogo";
import { Campo, FormAcao, Selecao } from "@/components/FormAcao";
import { criarEntrega, criarPost, criarSolicitacaoInterna } from "../../conteudo-actions";
import { BotoesEntrega, EnviarParaEntrega, RemoverArquivo } from "./AcoesEntrega";
import { FormRelatorio } from "./FormRelatorio";
import { AcoesSolicitacao } from "./AcoesSolicitacao";
import { BotoesRelatorio } from "./BotoesRelatorio";
import { LISTA_BRIEFINGS, type Briefing } from "@/lib/briefings";
import { RespostasBriefing } from "@/components/Briefing";

export function FormNovoPost({ clienteId, data, clientes }: { clienteId?: string; data?: string; clientes?: { id: string; nome: string }[] }) {
  return (
    <FormAcao acao={criarPost} botao="Criar post" fecharDialogo>
      {clientes ? (
        <Selecao nome="cliente_id" rotulo="Restaurante" opcoes={clientes} padrao={clienteId} vazio="Escolha o restaurante" />
      ) : (
        <input type="hidden" name="cliente_id" value={clienteId} />
      )}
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
              <p className="mt-1 text-xs text-cinza">
                Publicado em {formatarData(r.created_at)} · {r.avisado_em ? `cliente avisado em ${formatarData(r.avisado_em, true)}` : "cliente ainda não avisado"}
              </p>
              <BotoesRelatorio relatorioId={r.id} linkPublico={`${urlDoSistema()}/r/${r.token}`} validoAte={r.link_expira_em ? formatarData(r.link_expira_em) : null} expirado={linkExpirado(r.link_expira_em)} />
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

export async function AbaEntregas({ clienteId }: { clienteId: string }) {
  const supabase = await createClient();
  const { data } = await supabase
    .from("entregas")
    .select("*, arquivos:entrega_arquivos(*)")
    .eq("cliente_id", clienteId)
    .order("created_at", { ascending: false });
  const entregas = (data ?? []) as Entrega[];
  const links = await linksAssinados("entregas", entregas.flatMap((e) => e.arquivos.map((a) => a.arquivo_path)), true);

  return (
    <div className="grid gap-6 md:grid-cols-[1fr_320px]">
      <div className="space-y-4">
        {entregas.length === 0 && <p className="text-sm text-cinza">Nenhuma entrega ainda. Crie uma ao lado e envie as fotos e vídeos finais.</p>}
        {entregas.map((e) => (
          <section key={e.id} className="cartao space-y-3 p-4">
            <div>
              <p className="font-extrabold">{e.titulo}</p>
              <p className="text-xs text-cinza">{formatarData(e.created_at, true)} · {e.arquivos.length} arquivo(s)</p>
              {e.descricao && <p className="mt-1 text-sm whitespace-pre-line">{e.descricao}</p>}
              {e.link_externo && <a className="mt-1 inline-block text-sm font-bold text-vermelho underline" href={e.link_externo} target="_blank" rel="noreferrer">Abrir no Google Drive</a>}
            </div>
            {e.arquivos.length > 0 && (
              <ul className="divide-y divide-linha rounded-xl border border-linha text-sm">
                {[...e.arquivos].sort((a, b) => a.nome.localeCompare(b.nome)).map((a) => (
                  <li key={a.id} className="flex items-center justify-between gap-2 px-3 py-2">
                    <a className="truncate hover:underline" href={links[a.arquivo_path]}>{a.nome}</a>
                    <span className="flex shrink-0 items-center gap-3 text-xs text-cinza">{formatarTamanho(a.tamanho)}<RemoverArquivo id={a.id} nome={a.nome} /></span>
                  </li>
                ))}
              </ul>
            )}
            <EnviarParaEntrega entregaId={e.id} clienteId={clienteId} />
            <BotoesEntrega entregaId={e.id} titulo={e.titulo} linkPublico={`${urlDoSistema()}/e/${e.token}`} validoAte={e.link_expira_em ? formatarData(e.link_expira_em) : null} expirado={linkExpirado(e.link_expira_em)} />
          </section>
        ))}
      </div>
      <aside className="cartao h-fit p-4">
        <h2 className="mb-2 text-sm font-extrabold">Nova entrega</h2>
        <FormAcao acao={criarEntrega} botao="Criar entrega">
          <input type="hidden" name="cliente_id" value={clienteId} />
          <Campo nome="titulo" rotulo="Título" obrigatorio placeholder="Fotos do cardápio de verão" />
          <div>
            <label className="rotulo" htmlFor="descricao-ent">Descrição</label>
            <textarea className="campo min-h-20" id="descricao-ent" name="descricao" />
          </div>
          <Campo nome="link_externo" rotulo="Link da pasta no Google Drive" tipo="url" placeholder="https://drive.google.com/..." />
        </FormAcao>
        <p className="mt-3 text-xs text-cinza">No Drive, deixe a pasta em “Qualquer pessoa com o link pode ver” para o cliente abrir sem pedir acesso. Arquivos pequenos também podem ser enviados direto no CRM, dentro da entrega.</p>
      </aside>
    </div>
  );
}

export async function AbaBriefings({ clienteId, nomes }: { clienteId: string; nomes: Record<string, string> }) {
  const supabase = await createClient();
  const [{ data }, { data: logins }] = await Promise.all([
    supabase.from("briefings").select("*").eq("cliente_id", clienteId).order("created_at", { ascending: false }),
    supabase.from("profiles").select("id, nome, email").eq("cliente_id", clienteId),
  ]);
  const briefings = (data ?? []) as Briefing[];
  const autores: Record<string, string> = { ...nomes, ...Object.fromEntries((logins ?? []).map((l) => [l.id as string, (l.nome as string) || (l.email as string)])) };

  return (
    <div className="space-y-8">
      {LISTA_BRIEFINGS.map((def) => {
        const doTipo = briefings.filter((b) => b.tipo === def.tipo);
        const [atual, ...antigos] = doTipo;
        return (
          <section key={def.tipo}>
            <h2 className="mb-2 text-lg font-extrabold">{def.nome}</h2>
            {!atual ? (
              <p className="cartao text-sm text-cinza">O cliente ainda não preencheu. Ele encontra o formulário em Briefings, na área do cliente.</p>
            ) : (
              <div className="space-y-3">
                <div className="cartao p-4">
                  <p className="mb-4 text-xs text-cinza">
                    Enviado em {formatarData(atual.created_at, true)}{atual.enviado_por && autores[atual.enviado_por] ? ` por ${autores[atual.enviado_por]}` : ""}
                  </p>
                  <RespostasBriefing def={def} respostas={atual.respostas} />
                </div>
                {antigos.map((b) => (
                  <details key={b.id} className="cartao p-4">
                    <summary className="cursor-pointer text-sm font-bold">Versão anterior · {formatarData(b.created_at, true)}</summary>
                    <div className="mt-4"><RespostasBriefing def={def} respostas={b.respostas} /></div>
                  </details>
                ))}
              </div>
            )}
          </section>
        );
      })}
    </div>
  );
}
