import type { Metadata } from "next";
import Link from "next/link";
import { exigirEquipe } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { listarEquipe } from "@/lib/dados";
import { STATUS_CLIENTE, TIPOS_RESTAURANTE } from "@/lib/rotulos";
import type { Cliente } from "@/lib/tipos";
import { Dialogo } from "@/components/Dialogo";
import { Campo, FormAcao, Selecao } from "@/components/FormAcao";
import { criarCliente } from "../actions";

export const metadata: Metadata = { title: "Clientes" };

export default async function Clientes({ searchParams }: PageProps<"/clientes">) {
  const usuario = await exigirEquipe();
  const sp = await searchParams;
  const busca = typeof sp.q === "string" ? sp.q.trim() : "";
  const status = typeof sp.status === "string" ? sp.status : "ativo";
  const responsavel = typeof sp.responsavel === "string" ? sp.responsavel : "";
  const plano = sp.plano === "mensal" || sp.plano === "avulso" ? sp.plano : "";

  const supabase = await createClient();
  let q = supabase.from("clientes").select("*").order("nome");
  if (busca) q = q.ilike("nome", `%${busca.replace(/[%_]/g, "")}%`);
  if (status !== "todos") q = q.eq("status", status);
  if (responsavel) q = q.eq("responsavel_id", responsavel);
  const [{ data }, equipe] = await Promise.all([q, listarEquipe()]);
  const planoDe = (c: Cliente) => (c.avulso ? "avulso" : "mensal");
  const clientes = ((data ?? []) as Cliente[]).filter((c) => !plano || planoDe(c) === plano);
  const nomes = Object.fromEntries(equipe.map((e) => [e.id, e.nome]));

  return (
    <div className="mx-auto max-w-5xl">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-2xl font-extrabold">Clientes</h1>
        <Dialogo botao="+ Novo cliente" titulo="Novo cliente">
          <FormAcao acao={criarCliente} botao="Criar cliente">
            <Campo nome="nome" rotulo="Restaurante" obrigatorio />
            <div className="grid grid-cols-2 gap-3">
              <Selecao nome="tipo" rotulo="Tipo" opcoes={TIPOS_RESTAURANTE} padrao="ambos" />
              <Campo nome="cidade" rotulo="Cidade" />
            </div>
            <Campo nome="instagram" rotulo="Instagram" placeholder="@restaurante" />
            <Selecao nome="plano" rotulo="Cliente" opcoes={{ mensal: "Mensal (contrato todo mês)", avulso: "Avulso (trabalho pontual)" }} padrao="mensal" />
            <Selecao nome="responsavel_id" rotulo="Responsável" opcoes={equipe} padrao={usuario.id} />
          </FormAcao>
        </Dialogo>
      </div>

      <form className="mb-4 flex flex-wrap gap-2">
        <input className="campo max-w-xs" name="q" defaultValue={busca} placeholder="Buscar restaurante" />
        <select className="campo w-auto" name="status" defaultValue={status}>
          {Object.entries(STATUS_CLIENTE).map(([id, nome]) => <option key={id} value={id}>{nome}</option>)}
          <option value="todos">Todos os status</option>
        </select>
        <select className="campo w-auto" name="responsavel" defaultValue={responsavel}>
          <option value="">Qualquer responsável</option>
          {equipe.map((e) => <option key={e.id} value={e.id}>{e.nome}</option>)}
        </select>
        <select className="campo w-auto" name="plano" defaultValue={plano}>
          <option value="">Mensais e avulsos</option>
          <option value="mensal">Só mensais</option>
          <option value="avulso">Só avulsos</option>
        </select>
        <button className="btn-secundario">Filtrar</button>
      </form>

      {clientes.length === 0 ? (
        <p className="cartao text-cinza">Nenhum cliente encontrado.</p>
      ) : (
        <div className="overflow-x-auto rounded-2xl border border-linha bg-white">
          <table className="w-full text-sm">
            <thead className="border-b border-linha text-left text-xs tracking-wide text-cinza uppercase">
              <tr>
                <th className="px-4 py-3">Restaurante</th>
                <th className="px-4 py-3">Cliente</th>
                <th className="px-4 py-3">Tipo</th>
                <th className="px-4 py-3">Cidade</th>
                <th className="px-4 py-3">Responsável</th>
                <th className="px-4 py-3">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-linha">
              {clientes.map((c) => (
                <tr key={c.id} className="hover:bg-marfim/60">
                  <td className="px-4 py-3 font-bold"><Link className="hover:underline" href={`/clientes/${c.id}`}>{c.nome}</Link></td>
                  <td className="px-4 py-3"><SeloPlano plano={planoDe(c)} /></td>
                  <td className="px-4 py-3">{TIPOS_RESTAURANTE[c.tipo]}</td>
                  <td className="px-4 py-3">{c.cidade ?? "—"}</td>
                  <td className="px-4 py-3">{c.responsavel_id ? nomes[c.responsavel_id] ?? "—" : "—"}</td>
                  <td className="px-4 py-3"><SeloStatus status={c.status} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

function SeloPlano({ plano }: { plano: "mensal" | "avulso" }) {
  return plano === "avulso" ? <span className="selo bg-marfim-escuro">Avulso</span> : <span className="selo bg-verde/20 text-preto">Mensal</span>;
}

function SeloStatus({ status }: { status: Cliente["status"] }) {
  const cor = status === "ativo" ? "bg-verde/20 text-preto" : status === "pausado" ? "bg-marfim-escuro" : "bg-preto/10 text-cinza";
  return <span className={`selo ${cor}`}>{STATUS_CLIENTE[status]}</span>;
}
