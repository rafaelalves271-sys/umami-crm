import type { Metadata } from "next";
import Link from "next/link";
import { exigirAdmin } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { deslocarMes, formatarData, formatarMoeda, hojeIsoData } from "@/lib/rotulos";
import { TIPOS_PRODUTO, mercadoPagoConfigurado, urlCapa, urlCursos, type PaginaCursos, type ProdutoCurso } from "@/lib/cursos";
import { BotaoCopiar } from "@/components/BotaoCopiar";
import { Dialogo } from "@/components/Dialogo";
import { FormAcao } from "@/components/FormAcao";
import { liberarCortesia, salvarPagina, salvarProduto } from "../escola-actions";
import { BotaoExcluirProduto, BotaoReembolso, BotaoReenviar, EnviarCapa, EnviarPdf } from "./AcoesEscola";

export const metadata: Metadata = { title: "Cursos" };

const ABAS = { catalogo: "Catálogo", vendas: "Vendas", alunos: "Alunos e leads", pagina: "Textos da página" } as const;
type Aba = keyof typeof ABAS;

const STATUS: Record<string, { nome: string; classe: string }> = {
  pago: { nome: "Pago", classe: "bg-verde/15 text-verde" },
  pendente: { nome: "Aguardando", classe: "bg-marfim-escuro text-preto" },
  recusado: { nome: "Recusado", classe: "bg-vermelho/10 text-vermelho" },
  reembolsado: { nome: "Reembolsado", classe: "bg-preto text-marfim" },
};
const METODO: Record<string, string> = { pix: "Pix", cartao: "Cartão", gratis: "Grátis", cortesia: "Cortesia", saldo_mp: "Saldo MP", boleto: "Boleto" };

type Pedido = { id: string; titulo: string; valor: number; status: string; metodo: string | null; pago_em: string | null; created_at: string; cursos_alunos: { nome: string; email: string } | null };
type Aluno = { id: string; nome: string; email: string; whatsapp: string | null; token: string; created_at: string };

function FormProduto({ p, ebooks }: { p?: ProdutoCurso; ebooks: ProdutoCurso[] }) {
  const k = p?.id ?? "novo";
  const opcoesPacote = ebooks.filter((e) => e.id !== p?.id);
  return (
    <FormAcao acao={salvarProduto} limparAoSalvar={!p} fecharDialogo={!!p}>
      {p && <input type="hidden" name="id" value={p.id} />}
      <div>
        <label className="rotulo" htmlFor={`tipo-${k}`}>Tipo</label>
        <select className="campo" id={`tipo-${k}`} name="tipo" defaultValue={p?.tipo ?? "pdf"}>
          {Object.entries(TIPOS_PRODUTO).map(([id, nome]) => <option key={id} value={id}>{nome}</option>)}
        </select>
      </div>
      <div className="grid grid-cols-[80px_1fr] gap-3">
        <div>
          <label className="rotulo" htmlFor={`numero-${k}`}>Nº</label>
          <input className="campo" id={`numero-${k}`} name="numero" defaultValue={p?.numero ?? ""} placeholder="01" />
        </div>
        <div>
          <label className="rotulo" htmlFor={`titulo-${k}`}>Título</label>
          <input className="campo" id={`titulo-${k}`} name="titulo" required defaultValue={p?.titulo} />
        </div>
      </div>
      <div>
        <label className="rotulo" htmlFor={`subtitulo-${k}`}>Frase curta (aparece no catálogo)</label>
        <input className="campo" id={`subtitulo-${k}`} name="subtitulo" defaultValue={p?.subtitulo ?? ""} />
      </div>
      <div>
        <label className="rotulo" htmlFor={`descricao-${k}`}>Descrição completa (página do produto)</label>
        <textarea className="campo min-h-32" id={`descricao-${k}`} name="descricao" defaultValue={p?.descricao ?? ""} placeholder="O que a pessoa vai aprender, para quem é, quantas páginas…" />
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="rotulo" htmlFor={`preco-${k}`}>Preço (R$, 0 = grátis)</label>
          <input className="campo" id={`preco-${k}`} name="preco" inputMode="decimal" defaultValue={p ? Number(p.preco).toFixed(2).replace(".", ",") : ""} placeholder="67,00" />
        </div>
        <div>
          <label className="rotulo" htmlFor={`preco-de-${k}`}>Preço riscado (opcional)</label>
          <input className="campo" id={`preco-de-${k}`} name="preco_de" inputMode="decimal" defaultValue={p?.preco_de != null ? Number(p.preco_de).toFixed(2).replace(".", ",") : ""} placeholder="97,00" />
        </div>
      </div>
      <div>
        <label className="rotulo" htmlFor={`hotmart-${k}`}>Link da Hotmart (só para curso na Hotmart)</label>
        <input className="campo" id={`hotmart-${k}`} name="link_hotmart" type="url" defaultValue={p?.link_hotmart ?? ""} placeholder="https://pay.hotmart.com/…" />
      </div>
      {opcoesPacote.length > 0 && (
        <fieldset>
          <legend className="rotulo">E-books do pacote (só para pacote)</legend>
          <div className="space-y-1 rounded-xl border border-linha bg-white p-3">
            {opcoesPacote.map((e) => (
              <label key={e.id} className="flex items-center gap-2 text-sm">
                <input type="checkbox" name="itens_pacote" value={e.id} defaultChecked={p?.itens_pacote.includes(e.id)} /> {e.titulo}
              </label>
            ))}
          </div>
        </fieldset>
      )}
      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="rotulo" htmlFor={`linha-${k}`}>Linha / grupo (opcional)</label>
          <input className="campo" id={`linha-${k}`} name="linha" defaultValue={p?.linha ?? ""} placeholder="Ex.: Para restaurantes" />
        </div>
        <div>
          <label className="rotulo" htmlFor={`ordem-${k}`}>Ordem no catálogo</label>
          <input className="campo" id={`ordem-${k}`} name="ordem" inputMode="numeric" defaultValue={p?.ordem ?? 0} />
        </div>
      </div>
      <div>
        <label className="rotulo" htmlFor={`slug-${k}`}>Endereço da página (opcional)</label>
        <input className="campo" id={`slug-${k}`} name="slug" defaultValue={p?.slug ?? ""} placeholder="gerado a partir do título" />
      </div>
      <div className="flex flex-wrap gap-x-5 gap-y-2 text-sm">
        <label className="flex items-center gap-2"><input type="checkbox" name="publicado" defaultChecked={p?.publicado ?? false} /> Publicado na vitrine</label>
        <label className="flex items-center gap-2"><input type="checkbox" name="marca_dagua" defaultChecked={p?.marca_dagua ?? true} /> PDF com nome e e-mail do comprador</label>
      </div>
    </FormAcao>
  );
}

export default async function Escola({ searchParams }: PageProps<"/escola">) {
  await exigirAdmin();
  const sp = await searchParams;
  const aba: Aba = typeof sp.aba === "string" && sp.aba in ABAS ? (sp.aba as Aba) : "catalogo";
  const supabase = await createClient();
  const vitrine = urlCursos();

  const { data: produtosData, error } = await supabase.from("cursos_produtos").select("*").order("ordem").order("created_at");
  if (error?.code === "42P01" || error?.code === "PGRST205") {
    return (
      <div className="cartao max-w-xl">
        <h1 className="text-xl font-extrabold">Falta preparar o banco</h1>
        <p className="mt-2 text-cinza">Rode o arquivo <strong>cursos.sql</strong> no SQL Editor do Supabase e atualize esta página.</p>
      </div>
    );
  }
  const produtos = (produtosData ?? []) as ProdutoCurso[];
  const ebooks = produtos.filter((p) => p.tipo === "pdf");

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold">Cursos e e-books</h1>
          <p className="text-sm text-cinza">
            Vitrine pública: <a href={vitrine} target="_blank" className="font-bold text-vermelho underline">{vitrine.replace(/^https:\/\//, "")}</a>
          </p>
        </div>
        <BotaoCopiar texto={vitrine} rotulo="Copiar link da vitrine" secundario />
      </div>

      {!mercadoPagoConfigurado() && (
        <p className="rounded-xl bg-vermelho/10 px-4 py-3 text-sm text-vermelho">
          O Mercado Pago ainda não está conectado: a vitrine mostra os produtos pagos, mas o botão de compra avisa que as vendas abrem em breve. E-books grátis já funcionam.
        </p>
      )}

      <nav className="flex gap-1 overflow-x-auto border-b border-linha">
        {Object.entries(ABAS).map(([id, nome]) => (
          <Link
            key={id}
            href={`/escola?aba=${id}`}
            className={`-mb-px border-b-2 px-3 py-2 text-sm font-bold whitespace-nowrap ${aba === id ? "border-vermelho text-preto" : "border-transparent text-cinza hover:text-preto"}`}
          >
            {nome}
          </Link>
        ))}
      </nav>

      {aba === "catalogo" && <Catalogo produtos={produtos} ebooks={ebooks} vitrine={vitrine} />}
      {aba === "vendas" && <Vendas produtos={produtos} />}
      {aba === "alunos" && <Alunos />}
      {aba === "pagina" && <Pagina />}
    </div>
  );
}

async function Catalogo({ produtos, ebooks, vitrine }: { produtos: ProdutoCurso[]; ebooks: ProdutoCurso[]; vitrine: string }) {
  const supabase = await createClient();
  const { data: vendas } = await supabase.from("cursos_pedidos").select("produto_id").eq("status", "pago");
  const contagem = new Map<string, number>();
  for (const v of vendas ?? []) if (v.produto_id) contagem.set(v.produto_id as string, (contagem.get(v.produto_id as string) ?? 0) + 1);

  return (
    <div className="space-y-4">
      <Dialogo botao="+ Novo produto" titulo="Novo produto">
        <FormProduto ebooks={ebooks} />
      </Dialogo>
      {produtos.length === 0 && (
        <p className="cartao text-cinza">Nenhum produto ainda. Crie o primeiro e-book (dica: um e-book grátis atrai contatos para a sua lista).</p>
      )}
      <div className="grid gap-3">
        {produtos.map((p) => {
          const capa = urlCapa(p.capa_path);
          const pendencias = [
            p.tipo === "pdf" && !p.arquivo_path ? "sem PDF" : null,
            p.tipo === "hotmart" && !p.link_hotmart ? "sem link da Hotmart" : null,
          ].filter(Boolean);
          return (
            <div key={p.id} className="cartao flex flex-wrap items-center gap-4 p-4">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              {capa ? <img src={capa} alt="" className="h-20 w-15 rounded-lg object-cover" /> : <div className="flex h-20 w-15 items-center justify-center rounded-lg bg-preto text-lg font-extrabold text-vermelho">{p.numero ?? "•"}</div>}
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="font-extrabold">{p.titulo}</h2>
                  <span className={`selo ${p.publicado ? "bg-verde/15 text-verde" : "bg-marfim-escuro text-cinza"}`}>{p.publicado ? "Publicado" : "Rascunho"}</span>
                  {pendencias.map((x) => <span key={x} className="selo bg-vermelho/10 text-vermelho">{x}</span>)}
                </div>
                <p className="text-sm text-cinza">
                  {TIPOS_PRODUTO[p.tipo]} · {Number(p.preco) === 0 && p.tipo !== "hotmart" ? "Grátis" : formatarMoeda(Number(p.preco))} · {contagem.get(p.id) ?? 0} {p.tipo === "hotmart" ? "" : "pedido(s) pago(s)"}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-3">
                <a href={`${vitrine}/${p.slug}`} target="_blank" className="text-sm text-cinza underline hover:text-preto">Ver página</a>
                <Dialogo botao="Editar" titulo={p.titulo} classeBotao="btn-secundario">
                  <div className="mb-6 space-y-4 border-b border-linha pb-6">
                    <EnviarCapa produtoId={p.id} />
                    {p.tipo === "pdf" && (
                      <div>
                        {p.arquivo_nome && <p className="mb-2 text-sm text-cinza">PDF atual: <strong>{p.arquivo_nome}</strong></p>}
                        <EnviarPdf produtoId={p.id} />
                      </div>
                    )}
                  </div>
                  <FormProduto p={p} ebooks={ebooks} />
                </Dialogo>
                <BotaoExcluirProduto id={p.id} titulo={p.titulo} />
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

async function Vendas({ produtos }: { produtos: ProdutoCurso[] }) {
  const supabase = await createClient();
  const mes = hojeIsoData().slice(0, 7);
  const inicio = `${mes}-01T00:00:00-03:00`;
  const fim = `${deslocarMes(mes, 1)}-01T00:00:00-03:00`;
  const [{ data: doMes }, { data: lista }] = await Promise.all([
    supabase.from("cursos_pedidos").select("valor, metodo").eq("status", "pago").gte("pago_em", inicio).lt("pago_em", fim),
    supabase.from("cursos_pedidos").select("id, titulo, valor, status, metodo, pago_em, created_at, cursos_alunos(nome, email)").order("created_at", { ascending: false }).limit(200),
  ]);
  const pagos = (doMes ?? []).filter((p) => Number(p.valor) > 0);
  const faturamento = pagos.reduce((s, p) => s + Number(p.valor), 0);
  const leads = (doMes ?? []).filter((p) => p.metodo === "gratis").length;
  const pedidos = (lista ?? []) as unknown as Pedido[];
  const vendaveis = produtos.filter((p) => p.tipo !== "hotmart");

  return (
    <div className="space-y-6">
      <div className="grid gap-3 sm:grid-cols-3">
        <div className="cartao"><p className="rotulo">Vendido no mês</p><p className="text-2xl font-extrabold">{formatarMoeda(faturamento)}</p></div>
        <div className="cartao"><p className="rotulo">Vendas no mês</p><p className="text-2xl font-extrabold">{pagos.length}</p></div>
        <div className="cartao"><p className="rotulo">E-books grátis baixados no mês</p><p className="text-2xl font-extrabold">{leads}</p></div>
      </div>
      <p className="text-xs text-cinza">Valores brutos, antes da taxa do Mercado Pago. Vendas da Hotmart aparecem no painel da Hotmart.</p>

      {vendaveis.length > 0 && (
        <Dialogo botao="Liberar material de cortesia" titulo="Liberar de cortesia" classeBotao="btn-secundario">
          <FormAcao acao={liberarCortesia} botao="Liberar e enviar por e-mail">
            <div>
              <label className="rotulo" htmlFor="cortesia-produto">Material</label>
              <select className="campo" id="cortesia-produto" name="produto_id" required defaultValue="">
                <option value="" disabled>Escolha</option>
                {vendaveis.map((p) => <option key={p.id} value={p.id}>{p.titulo}</option>)}
              </select>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div><label className="rotulo" htmlFor="cortesia-nome">Nome</label><input className="campo" id="cortesia-nome" name="nome" required /></div>
              <div><label className="rotulo" htmlFor="cortesia-email">E-mail</label><input className="campo" id="cortesia-email" name="email" type="email" required /></div>
            </div>
          </FormAcao>
        </Dialogo>
      )}

      <div className="cartao overflow-x-auto p-0">
        <table className="w-full text-sm">
          <thead className="border-b border-linha text-left text-xs text-cinza uppercase">
            <tr><th className="p-3">Data</th><th className="p-3">Aluno</th><th className="p-3">Produto</th><th className="p-3">Valor</th><th className="p-3">Situação</th><th className="p-3"></th></tr>
          </thead>
          <tbody>
            {pedidos.length === 0 && <tr><td colSpan={6} className="p-6 text-center text-cinza">Nenhum pedido ainda.</td></tr>}
            {pedidos.map((p) => (
              <tr key={p.id} className="border-b border-linha last:border-0">
                <td className="p-3 whitespace-nowrap">{formatarData(p.pago_em ?? p.created_at, true)}</td>
                <td className="p-3"><p className="font-bold">{p.cursos_alunos?.nome}</p><p className="text-xs text-cinza">{p.cursos_alunos?.email}</p></td>
                <td className="p-3">{p.titulo}</td>
                <td className="p-3 whitespace-nowrap">{formatarMoeda(Number(p.valor))}{p.metodo && <span className="block text-xs text-cinza">{METODO[p.metodo] ?? p.metodo}</span>}</td>
                <td className="p-3"><span className={`selo ${STATUS[p.status]?.classe}`}>{STATUS[p.status]?.nome ?? p.status}</span></td>
                <td className="p-3">{p.status === "pago" && Number(p.valor) > 0 && <BotaoReembolso id={p.id} />}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

async function Alunos() {
  const supabase = await createClient();
  const [{ data: alunosData }, { data: pedidos }] = await Promise.all([
    supabase.from("cursos_alunos").select("id, nome, email, whatsapp, token, created_at").order("created_at", { ascending: false }).limit(500),
    supabase.from("cursos_pedidos").select("aluno_id, valor, metodo").eq("status", "pago"),
  ]);
  const alunos = (alunosData ?? []) as Aluno[];
  const resumo = new Map<string, { total: number; compras: number; gratis: number }>();
  for (const p of pedidos ?? []) {
    const r = resumo.get(p.aluno_id as string) ?? { total: 0, compras: 0, gratis: 0 };
    if (Number(p.valor) > 0) { r.total += Number(p.valor); r.compras++; } else r.gratis++;
    resumo.set(p.aluno_id as string, r);
  }
  const csv = "data:text/csv;charset=utf-8," + encodeURIComponent(
    "nome;email;whatsapp;compras;total;cadastro\n" +
      alunos.map((a) => { const r = resumo.get(a.id); return [a.nome, a.email, a.whatsapp ?? "", r?.compras ?? 0, (r?.total ?? 0).toFixed(2).replace(".", ","), a.created_at.slice(0, 10)].join(";"); }).join("\n"),
  );

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-cinza">{alunos.length} pessoa(s). Quem só baixou o e-book grátis aparece como lead.</p>
        {alunos.length > 0 && <a href={csv} download="alunos-umami.csv" className="btn-secundario">Baixar planilha</a>}
      </div>
      <div className="cartao overflow-x-auto p-0">
        <table className="w-full text-sm">
          <thead className="border-b border-linha text-left text-xs text-cinza uppercase">
            <tr><th className="p-3">Nome</th><th className="p-3">Contato</th><th className="p-3">Situação</th><th className="p-3">Total</th><th className="p-3"></th></tr>
          </thead>
          <tbody>
            {alunos.length === 0 && <tr><td colSpan={5} className="p-6 text-center text-cinza">Ninguém ainda.</td></tr>}
            {alunos.map((a) => {
              const r = resumo.get(a.id);
              const whats = a.whatsapp?.replace(/\D/g, "");
              return (
                <tr key={a.id} className="border-b border-linha last:border-0">
                  <td className="p-3"><p className="font-bold">{a.nome}</p><p className="text-xs text-cinza">desde {formatarData(a.created_at)}</p></td>
                  <td className="p-3">
                    <p>{a.email}</p>
                    {whats && <a className="text-xs text-vermelho underline" href={`https://wa.me/${whats.length <= 11 ? `55${whats}` : whats}`} target="_blank">WhatsApp {a.whatsapp}</a>}
                  </td>
                  <td className="p-3">
                    {r?.compras ? <span className="selo bg-verde/15 text-verde">Aluno · {r.compras} compra(s)</span> : <span className="selo bg-marfim-escuro text-preto">Lead</span>}
                  </td>
                  <td className="p-3 whitespace-nowrap">{formatarMoeda(r?.total ?? 0)}</td>
                  <td className="space-y-1 p-3">
                    <BotaoReenviar email={a.email} />
                    <BotaoCopiar texto={urlCursos(`acesso/${a.token}`)} rotulo="Copiar link da área" />
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}

async function Pagina() {
  const supabase = await createClient();
  const { data } = await supabase.from("cursos_pagina").select("*").eq("id", 1).maybeSingle();
  const p = (data ?? {}) as Partial<PaginaCursos>;
  return (
    <div className="cartao max-w-3xl">
      <FormAcao acao={salvarPagina} limparAoSalvar={false} botao="Salvar textos">
        <div><label className="rotulo" htmlFor="pg-titulo">Título principal</label><input className="campo" id="pg-titulo" name="titulo" defaultValue={p.titulo} /></div>
        <div><label className="rotulo" htmlFor="pg-subtitulo">Frase de apoio</label><textarea className="campo min-h-16" id="pg-subtitulo" name="subtitulo" defaultValue={p.subtitulo} /></div>
        <div>
          <label className="rotulo" htmlFor="pg-numeros">Números (um por linha; a primeira palavra fica em destaque)</label>
          <textarea className="campo min-h-24" id="pg-numeros" name="numeros" defaultValue={p.numeros} placeholder={"9 anos de mercado\n150+ empresas atendidas"} />
        </div>
        <div><label className="rotulo" htmlFor="pg-para-quem">Para quem é (um por linha)</label><textarea className="campo min-h-24" id="pg-para-quem" name="para_quem" defaultValue={p.para_quem} /></div>
        <div><label className="rotulo" htmlFor="pg-sobre">Quem ensina</label><textarea className="campo min-h-28" id="pg-sobre" name="sobre" defaultValue={p.sobre} /></div>
        <div>
          <label className="rotulo" htmlFor="pg-faq">Perguntas frequentes (pergunta na 1ª linha, resposta embaixo; deixe uma linha em branco entre elas)</label>
          <textarea className="campo min-h-48" id="pg-faq" name="faq" defaultValue={p.faq} />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div><label className="rotulo" htmlFor="pg-whatsapp">WhatsApp (55 + DDD + número)</label><input className="campo" id="pg-whatsapp" name="whatsapp" defaultValue={p.whatsapp ?? ""} placeholder="5571999999999" /></div>
          <div><label className="rotulo" htmlFor="pg-instagram">Instagram</label><input className="campo" id="pg-instagram" name="instagram" defaultValue={p.instagram ?? ""} placeholder="@umamiestudio" /></div>
        </div>
      </FormAcao>
    </div>
  );
}
