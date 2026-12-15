import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { exigirEquipe } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { listarEquipe } from "@/lib/dados";
import { formatarData, formatarMoeda, lerMes, STATUS_CLIENTE, TIPOS_ATIVIDADE, TIPOS_RESTAURANTE } from "@/lib/rotulos";
import type { Atividade, Cliente, Contato, Contrato } from "@/lib/tipos";
import { Campo, FormAcao, Selecao } from "@/components/FormAcao";
import { atualizarCliente, editarContato, registrarAtividade, salvarContato, salvarContrato } from "../../actions";
import { Dialogo } from "@/components/Dialogo";
import { PRAZOS } from "@/lib/privacidade";
import { BotaoAnonimizarCliente } from "./BotaoAnonimizarCliente";
import { BotaoConcluir } from "../../hoje/BotaoConcluir";
import { BotaoExcluirContato } from "./BotaoExcluirContato";
import { BotaoAtivoCliente } from "./BotaoAtivoCliente";
import { BotaoExcluirCliente } from "./BotaoExcluirCliente";
import { BotaoExcluirContrato } from "./BotaoExcluirContrato";
import { CamposContrato } from "./CamposContrato";
import { AbaBriefings, AbaConteudo, AbaEntregas, AbaRelatorios, AbaSolicitacoes } from "./abas-conteudo";

export const metadata: Metadata = { title: "Ficha do cliente" };

const ABAS = [
  { id: "historico", nome: "Linha do tempo" },
  { id: "conteudo", nome: "Calendário" },
  { id: "entregas", nome: "Entregas" },
  { id: "relatorios", nome: "Relatórios" },
  { id: "solicitacoes", nome: "Solicitações" },
  { id: "briefings", nome: "Briefings" },
  { id: "dados", nome: "Dados" },
  { id: "contatos", nome: "Contatos" },
  { id: "contrato", nome: "Contrato", admin: true },
  { id: "privacidade", nome: "Privacidade", admin: true },
];

export default async function FichaCliente({ params, searchParams }: PageProps<"/clientes/[id]">) {
  const usuario = await exigirEquipe();
  const { id } = await params;
  const sp = await searchParams;
  const admin = usuario.perfil === "admin";
  const aba = typeof sp.aba === "string" && ABAS.some((a) => a.id === sp.aba && (!a.admin || admin)) ? sp.aba : "historico";

  const supabase = await createClient();
  const [{ data: cliente }, equipe] = await Promise.all([
    supabase.from("clientes").select("*").eq("id", id).maybeSingle(),
    listarEquipe(),
  ]);
  if (!cliente) notFound();
  const c = cliente as Cliente;
  const nomes = Object.fromEntries(equipe.map((e) => [e.id, e.nome]));

  return (
    <div className="mx-auto max-w-4xl">
      <Link href="/clientes" className="text-sm text-cinza underline">← Clientes</Link>
      <div className="mt-2 mb-4 flex flex-wrap items-baseline gap-3">
        <h1 className="text-2xl font-extrabold">{c.nome}</h1>
        <span className="text-cinza">{TIPOS_RESTAURANTE[c.tipo]}{c.cidade ? ` · ${c.cidade}` : ""}</span>
        <BotaoAtivoCliente id={c.id} nome={c.nome} status={c.status} />
        {c.avulso ? <span className="selo bg-marfim-escuro">Cliente avulso</span> : <span className="selo bg-verde/20">Cliente mensal</span>}
        {c.instagram && (
          <a className="text-sm font-bold text-vermelho underline" target="_blank" rel="noreferrer" href={`https://instagram.com/${c.instagram.replace(/^@/, "")}`}>
            {c.instagram.startsWith("@") ? c.instagram : `@${c.instagram}`}
          </a>
        )}
        {admin && (
          <span className="ml-auto">
            <BotaoExcluirCliente id={c.id} nome={c.nome} />
          </span>
        )}
      </div>

      <nav className="mb-6 flex gap-1 overflow-x-auto border-b border-linha">
        {ABAS.filter((a) => !a.admin || admin).map((a) => (
          <Link
            key={a.id}
            href={`/clientes/${c.id}?aba=${a.id}`}
            className={`-mb-px border-b-2 px-3 py-2 text-sm font-bold whitespace-nowrap ${aba === a.id ? "border-vermelho text-preto" : "border-transparent text-cinza"}`}
          >
            {a.nome}
          </Link>
        ))}
      </nav>

      {aba === "historico" && <AbaHistorico cliente={c} equipe={equipe} nomes={nomes} usuarioId={usuario.id} />}
      {aba === "dados" && (
        <div className="cartao">
          <FormAcao acao={atualizarCliente} limparAoSalvar={false}>
            <input type="hidden" name="id" value={c.id} />
            <div className="grid gap-3 md:grid-cols-2">
              <Campo nome="nome" rotulo="Restaurante" padrao={c.nome} obrigatorio />
              <Selecao nome="tipo" rotulo="Tipo" opcoes={TIPOS_RESTAURANTE} padrao={c.tipo} />
              <Campo nome="cidade" rotulo="Cidade" padrao={c.cidade} />
              <Selecao nome="status" rotulo="Status" opcoes={STATUS_CLIENTE} padrao={c.status} />
              <Campo nome="instagram" rotulo="Instagram" padrao={c.instagram} />
              <Campo nome="ifood" rotulo="Link do iFood" padrao={c.ifood} />
              <Campo nome="site" rotulo="Site" padrao={c.site} />
              <Selecao nome="responsavel_id" rotulo="Responsável na agência" opcoes={equipe} padrao={c.responsavel_id} vazio="Ninguém" />
            </div>
            <div>
              <label className="rotulo" htmlFor="observacoes">Observações</label>
              <textarea className="campo min-h-24" id="observacoes" name="observacoes" defaultValue={c.observacoes ?? ""} />
            </div>
            <label className="flex items-center gap-2 text-sm">
              <input type="checkbox" name="avulso" defaultChecked={c.avulso} /> Cliente avulso (trabalho pontual, sem plano mensal; vê o convite para o plano mensal na área do cliente)
            </label>
          </FormAcao>
        </div>
      )}
      {aba === "contatos" && <AbaContatos clienteId={c.id} />}
      {aba === "contrato" && admin && <AbaContrato clienteId={c.id} />}
      {aba === "privacidade" && admin && <AbaPrivacidade cliente={c} />}
      {aba === "conteudo" && <AbaConteudo clienteId={c.id} mes={lerMes(sp.mes)} />}
      {aba === "entregas" && <AbaEntregas clienteId={c.id} />}
      {aba === "relatorios" && <AbaRelatorios clienteId={c.id} />}
      {aba === "solicitacoes" && <AbaSolicitacoes clienteId={c.id} />}
      {aba === "briefings" && <AbaBriefings clienteId={c.id} nomes={nomes} />}
    </div>
  );
}

async function AbaHistorico({ cliente, equipe, nomes, usuarioId }: { cliente: Cliente; equipe: { id: string; nome: string }[]; nomes: Record<string, string>; usuarioId: string }) {
  const supabase = await createClient();
  const { data } = await supabase
    .from("atividades")
    .select("*")
    .eq("cliente_id", cliente.id)
    .order("created_at", { ascending: false })
    .limit(100);
  const atividades = (data ?? []) as Atividade[];
  const pendentes = atividades
    .filter((a) => a.data_prevista && !a.concluida_em)
    .sort((a, b) => (a.data_prevista! < b.data_prevista! ? -1 : 1));
  const feitas = atividades.filter((a) => !pendentes.includes(a));

  return (
    <div className="grid gap-6 md:grid-cols-[1fr_320px]">
      <div className="space-y-6">
        {pendentes.length > 0 && (
          <section>
            <h2 className="mb-2 text-sm font-extrabold tracking-wide text-cinza uppercase">Próximos follow-ups</h2>
            <ul className="divide-y divide-linha rounded-2xl border border-linha bg-white">
              {pendentes.map((a) => (
                <li key={a.id} className="flex items-center gap-3 px-4 py-3">
                  <BotaoConcluir id={a.id} />
                  <div>
                    <p className="font-bold">{a.descricao}</p>
                    <p className="text-sm text-cinza">{formatarData(a.data_prevista, true)}{a.responsavel_id && nomes[a.responsavel_id] ? ` · ${nomes[a.responsavel_id]}` : ""}</p>
                  </div>
                </li>
              ))}
            </ul>
          </section>
        )}
        <section>
          <h2 className="mb-2 text-sm font-extrabold tracking-wide text-cinza uppercase">Linha do tempo</h2>
          {feitas.length === 0 ? (
            <p className="text-sm text-cinza">Nada registrado ainda.</p>
          ) : (
            <ul className="space-y-3">
              {feitas.map((a) => (
                <li key={a.id} className="border-l-2 border-vermelho/40 pl-4">
                  <p className="text-xs font-bold tracking-wide text-cinza uppercase">{TIPOS_ATIVIDADE[a.tipo]} · {formatarData(a.concluida_em ?? a.created_at, true)}</p>
                  <p>{a.descricao}</p>
                  {a.autor_id && nomes[a.autor_id] && <p className="text-xs text-cinza">{nomes[a.autor_id]}</p>}
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
      <aside className="cartao h-fit p-4">
        <h2 className="mb-2 text-sm font-extrabold">Registrar ou agendar</h2>
        <FormAcao acao={registrarAtividade} botao="Registrar">
          <input type="hidden" name="cliente_id" value={cliente.id} />
          <Selecao nome="tipo" rotulo="Tipo" opcoes={TIPOS_ATIVIDADE} padrao="nota" />
          <div>
            <label className="rotulo" htmlFor="descricao">Descrição</label>
            <textarea className="campo min-h-20" id="descricao" name="descricao" required />
          </div>
          <Campo nome="data_prevista" rotulo="Agendar para (opcional)" tipo="datetime-local" />
          <Selecao nome="responsavel_id" rotulo="Responsável" opcoes={equipe} padrao={cliente.responsavel_id ?? usuarioId} />
        </FormAcao>
      </aside>
    </div>
  );
}

async function AbaContatos({ clienteId }: { clienteId: string }) {
  const supabase = await createClient();
  const [{ data }, { data: logins }] = await Promise.all([
    supabase.from("contatos").select("*").eq("cliente_id", clienteId).order("nome"),
    supabase.from("profiles").select("email").eq("cliente_id", clienteId),
  ]);
  const contatos = (data ?? []) as Contato[];
  const comLogin = new Set((logins ?? []).map((l) => (l.email as string).toLowerCase()));

  return (
    <div className="grid gap-6 md:grid-cols-[1fr_320px]">
      <ul className="space-y-3">
        {contatos.length === 0 && <p className="text-sm text-cinza">Nenhum contato cadastrado.</p>}
        {contatos.map((ct) => (
          <li key={ct.id} className="cartao flex items-start justify-between gap-4 p-4">
            <div>
              <p className="font-bold">{ct.nome}{ct.cargo ? <span className="font-normal text-cinza"> · {ct.cargo}</span> : null}</p>
              <p className="text-sm">
                {ct.whatsapp && <a className="underline" href={`https://wa.me/55${ct.whatsapp.replace(/\D/g, "").replace(/^55/, "")}`} target="_blank" rel="noreferrer">{ct.whatsapp}</a>}
                {ct.whatsapp && ct.email && " · "}
                {ct.email && <a className="underline" href={`mailto:${ct.email}`}>{ct.email}</a>}
              </p>
              {ct.email && comLogin.has(ct.email.toLowerCase()) && <span className="selo mt-2 bg-verde/20">Tem login na área do cliente</span>}
            </div>
            <span className="flex shrink-0 items-center gap-3">
              <Dialogo botao="Editar" titulo={`Editar ${ct.nome}`} classeBotao="text-sm text-cinza underline hover:text-preto">
                <FormAcao acao={editarContato} limparAoSalvar={false} fecharDialogo>
                  <input type="hidden" name="id" value={ct.id} />
                  <input type="hidden" name="cliente_id" value={clienteId} />
                  <Campo nome="nome" rotulo="Nome" padrao={ct.nome} obrigatorio />
                  <Campo nome="cargo" rotulo="Cargo" padrao={ct.cargo} />
                  <Campo nome="whatsapp" rotulo="WhatsApp" tipo="tel" padrao={ct.whatsapp} />
                  <Campo nome="email" rotulo="E-mail" tipo="email" padrao={ct.email} />
                </FormAcao>
              </Dialogo>
              <BotaoExcluirContato id={ct.id} clienteId={clienteId} nome={ct.nome} />
            </span>
          </li>
        ))}
      </ul>
      <aside className="cartao h-fit p-4">
        <h2 className="mb-2 text-sm font-extrabold">Novo contato</h2>
        <FormAcao acao={salvarContato} botao="Adicionar">
          <input type="hidden" name="cliente_id" value={clienteId} />
          <Campo nome="nome" rotulo="Nome" obrigatorio />
          <Campo nome="cargo" rotulo="Cargo" placeholder="Dono, gerente…" />
          <Campo nome="whatsapp" rotulo="WhatsApp" tipo="tel" />
          <Campo nome="email" rotulo="E-mail" tipo="email" />
        </FormAcao>
      </aside>
    </div>
  );
}

async function AbaContrato({ clienteId }: { clienteId: string }) {
  const supabase = await createClient();
  const { data } = await supabase.from("contratos").select("*").eq("cliente_id", clienteId).order("inicio", { ascending: false });
  const contratos = (data ?? []) as Contrato[];
  const atual = contratos.find((ct) => ct.ativo);

  return (
    <div className="grid gap-6 md:grid-cols-[1fr_320px]">
      <div className="space-y-3">
        {contratos.length === 0 && <p className="text-sm text-cinza">Nenhum contrato cadastrado.</p>}
        {contratos.map((ct) => (
          <div key={ct.id} className={`cartao p-4 ${ct.ativo ? "border-verde" : "opacity-70"}`}>
            <p className="font-bold">
              {ct.pacote}{" "}
              <span className="selo ml-1 bg-marfim-escuro">{ct.tipo === "avulso" ? "Avulso" : "Mensal"}</span>
              {ct.ativo ? <span className="selo ml-1 bg-verde/20">Ativo</span> : <span className="selo ml-1 bg-preto/10">Encerrado</span>}
            </p>
            {ct.tipo === "avulso" ? (
              <>
                <p className="text-2xl font-extrabold">{formatarMoeda(Number(ct.valor_mensal))}<span className="text-sm font-normal text-cinza"> valor único</span></p>
                <p className="text-sm text-cinza">Trabalho em {formatarData(ct.inicio)}</p>
              </>
            ) : (
              <>
                <p className="text-2xl font-extrabold">{formatarMoeda(Number(ct.valor_mensal))}<span className="text-sm font-normal text-cinza">/mês</span></p>
                <p className="text-sm text-cinza">Início {formatarData(ct.inicio)}{ct.renovacao ? ` · Renovação ${formatarData(ct.renovacao)}` : ""}{ct.ativo ? ` · Vence todo dia ${ct.dia_vencimento ?? 10}` : ""}</p>
              </>
            )}
            <div className="mt-2 text-right">
              <BotaoExcluirContrato id={ct.id} clienteId={clienteId} pacote={ct.pacote} />
            </div>
          </div>
        ))}
      </div>
      <aside className="cartao h-fit p-4">
        <h2 className="mb-2 text-sm font-extrabold">{atual ? "Editar contrato ativo" : "Novo contrato"}</h2>
        <FormAcao acao={salvarContrato} limparAoSalvar={!atual}>
          <input type="hidden" name="cliente_id" value={clienteId} />
          {atual && <input type="hidden" name="id" value={atual.id} />}
          <CamposContrato key={atual?.id ?? "novo"} atual={atual} />
          <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="ativo" defaultChecked={atual ? atual.ativo : true} /> Contrato ativo</label>
        </FormAcao>
      </aside>
    </div>
  );
}

/** LGPD: exportar os dados do cliente, ver prazos de guarda e anonimizar. Só administrador. */
function AbaPrivacidade({ cliente }: { cliente: Cliente }) {
  const inativo = cliente.status === "encerrado";
  const limite = cliente.encerrado_em
    ? new Date(new Date(cliente.encerrado_em).getTime() + PRAZOS.clienteInativoAnos * 365.25 * 86400000).toISOString()
    : null;
  return (
    <div className="space-y-4">
      <section className="cartao space-y-2 p-4">
        <h2 className="font-extrabold">Exportar dados (pedido do titular)</h2>
        <p className="text-sm text-cinza">
          Baixa um arquivo com tudo o que o CRM guarda sobre este cliente: dados, contatos, logins, contratos, pagamentos, propostas,
          briefings, pedidos, posts, entregas e relatórios. Use para responder a um pedido de acesso ou de portabilidade.
          A exportação fica registrada no log de auditoria.
        </p>
        <a className="btn-secundario inline-block" href={`/clientes/${cliente.id}/exportar`}>Baixar dados (JSON)</a>
      </section>
      <section className="cartao space-y-2 p-4">
        <h2 className="font-extrabold">Correção</h2>
        <p className="text-sm text-cinza">
          Para corrigir dados, edite nas abas Dados e Contatos. Logins da área do cliente são corrigidos em Configurações.
          Toda alteração fica registrada no log de auditoria.
        </p>
      </section>
      <section className="cartao space-y-2 p-4">
        <h2 className="font-extrabold">Prazo de guarda e anonimização</h2>
        {cliente.anonimizado_em ? (
          <p className="text-sm">Este cliente foi anonimizado em {formatarData(cliente.anonimizado_em)}.</p>
        ) : (
          <>
            <p className="text-sm text-cinza">
              Clientes inativos há mais de {PRAZOS.clienteInativoAnos} anos são anonimizados automaticamente: contatos, logins, linha do tempo,
              conteúdo e arquivos são apagados; contrato e pagamentos ficam, sem o nome, para fins fiscais.
            </p>
            {inativo && limite && <p className="text-sm">Inativo desde {formatarData(cliente.encerrado_em)}. Anonimização automática a partir de {formatarData(limite)}.</p>}
            {inativo ? (
              <BotaoAnonimizarCliente id={cliente.id} nome={cliente.nome} />
            ) : (
              <p className="text-sm">Para anonimizar agora (por exemplo, a pedido do titular), primeiro desative o cliente no botão ao lado do nome.</p>
            )}
          </>
        )}
      </section>
    </div>
  );
}
