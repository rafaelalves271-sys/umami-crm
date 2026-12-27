import type { Metadata } from "next";
import Link from "next/link";
import { exigirEquipe } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { listarEquipe } from "@/lib/dados";
import { formatarData, hojeIsoData, hojePorExtenso, inicioDeHojeIso } from "@/lib/rotulos";
import type { Cliente, TarefaDia } from "@/lib/tipos";
import { Dialogo } from "@/components/Dialogo";
import { FormAcao } from "@/components/FormAcao";
import { salvarTarefaDia } from "../tarefas-actions";
import { CamposTarefa } from "./CamposTarefa";
import { ItemTarefa } from "./ItemTarefa";

export const metadata: Metadata = { title: "Tarefas" };

const COLUNAS = "id, descricao, data, responsavel_id, concluida_em, cliente:clientes!tarefas_dia_cliente_id_fkey(id, nome, avulso)";

export default async function Tarefas({ searchParams }: PageProps<"/tarefas">) {
  const usuario = await exigirEquipe();
  const [{ pessoa }, equipe, supabase] = await Promise.all([searchParams, listarEquipe(), createClient()]);
  const filtro = typeof pessoa === "string" && (pessoa === "todos" || equipe.some((e) => e.id === pessoa)) ? pessoa : usuario.id;

  let qAbertas = supabase.from("tarefas_dia").select(COLUNAS).is("concluida_em", null).order("data").order("created_at");
  let qFeitas = supabase.from("tarefas_dia").select(COLUNAS).gte("concluida_em", inicioDeHojeIso()).order("concluida_em", { ascending: false });
  if (filtro !== "todos") {
    qAbertas = qAbertas.eq("responsavel_id", filtro);
    qFeitas = qFeitas.eq("responsavel_id", filtro);
  }
  const [abertasR, feitasR, clientesR] = await Promise.all([
    qAbertas,
    qFeitas,
    supabase.from("clientes").select("*").order("nome"),
  ]);

  const erro = abertasR.error ?? feitasR.error;
  if (erro) {
    console.error("Erro ao ler as tarefas do dia:", erro.code, erro.message);
    const faltaSql = erro.code === "PGRST205" || erro.code === "42P01";
    return (
      <div className="mx-auto max-w-4xl">
        <h1 className="mb-4 text-2xl font-extrabold">Tarefas</h1>
        <p className="cartao text-sm">
          {faltaSql
            ? "Falta rodar o SQL “tarefas_dia.sql” no Supabase (SQL Editor) para ligar esta área."
            : "Não foi possível carregar as tarefas. Atualize a página em alguns instantes."}
        </p>
      </div>
    );
  }

  const hoje = hojeIsoData();
  const abertas = (abertasR.data ?? []) as unknown as TarefaDia[];
  const feitas = (feitasR.data ?? []) as unknown as TarefaDia[];
  // Avulsos entram mesmo inativos: ficam desativados entre um trabalho e outro. Mensais, só os não encerrados.
  const clientes = ((clientesR.data ?? []) as Cliente[])
    .filter((c) => !c.anonimizado_em && (c.avulso || c.status !== "encerrado"))
    .map((c) => ({ id: c.id, nome: c.status === "encerrado" ? `${c.nome} (inativo)` : c.nome, avulso: c.avulso }));
  const nomes = Object.fromEntries(equipe.map((e) => [e.id, e.nome]));
  const campos = { hoje, clientes, equipe, responsavelPadrao: filtro === "todos" ? usuario.id : filtro };

  const lista = (titulo: string, itens: TarefaDia[], vazio?: string, alerta = false) =>
    (itens.length > 0 || vazio) && (
      <section className="mb-6">
        <h2 className={`mb-2 text-sm font-extrabold tracking-wide uppercase ${alerta ? "text-vermelho" : "text-cinza"}`}>
          {titulo}{itens.length > 0 && ` (${itens.length})`}
        </h2>
        {itens.length === 0 ? (
          <p className="text-sm text-cinza">{vazio}</p>
        ) : (
          <ul className="divide-y divide-linha overflow-hidden rounded-2xl border border-linha bg-white">
            {itens.map((t) => (
              <ItemTarefa
                key={t.id}
                tarefa={t}
                detalhe={
                  <>
                    <span className={alerta ? "font-bold text-vermelho" : ""}>{t.data === hoje ? "Hoje" : formatarData(t.data)}</span>
                    {t.responsavel_id && nomes[t.responsavel_id] ? ` · ${nomes[t.responsavel_id]}` : ""}
                  </>
                }
                editar={
                  <Dialogo botao="Editar" titulo="Editar tarefa" classeBotao="text-sm text-cinza underline hover:text-preto">
                    <FormAcao acao={salvarTarefaDia} limparAoSalvar={false} fecharDialogo>
                      <CamposTarefa tarefa={t} {...campos} />
                    </FormAcao>
                  </Dialogo>
                }
              />
            ))}
          </ul>
        )}
      </section>
    );

  return (
    <div className="mx-auto max-w-4xl">
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold">Tarefas</h1>
          <p className="text-cinza">{hojePorExtenso()}</p>
        </div>
        <nav className="flex flex-wrap gap-2 text-sm">
          {[{ id: usuario.id, nome: "Minhas" }, ...equipe.filter((e) => e.id !== usuario.id), { id: "todos", nome: "Todas" }].map((p) => (
            <Link key={p.id} href={`/tarefas?pessoa=${p.id}`} className={`selo border ${filtro === p.id ? "border-preto bg-preto text-marfim" : "border-linha bg-white"}`}>
              {p.nome}
            </Link>
          ))}
        </nav>
      </div>

      <div className="cartao mb-6">
        <FormAcao key={filtro} acao={salvarTarefaDia} botao="Adicionar tarefa">
          <CamposTarefa {...campos} />
        </FormAcao>
      </div>

      {lista("Atrasadas", abertas.filter((t) => t.data < hoje), undefined, true)}
      {lista("Hoje", abertas.filter((t) => t.data === hoje), "Nenhuma tarefa aberta para hoje.")}
      {lista("Próximos dias", abertas.filter((t) => t.data > hoje))}
      {lista("Feitas hoje", feitas)}
    </div>
  );
}
