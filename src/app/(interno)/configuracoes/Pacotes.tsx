import { createClient } from "@/lib/supabase/server";
import { formatarMoeda } from "@/lib/rotulos";
import type { Pacote } from "@/lib/tipos";
import { Dialogo } from "@/components/Dialogo";
import { Campo, FormAcao, Selecao } from "@/components/FormAcao";
import { salvarPacote } from "../propostas-actions";

function FormPacote({ p }: { p?: Pacote }) {
  return (
    <FormAcao acao={salvarPacote} limparAoSalvar={!p} fecharDialogo>
      {p && <input type="hidden" name="id" value={p.id} />}
      <Campo nome="nome" rotulo="Nome do pacote" padrao={p?.nome} obrigatorio />
      <div>
        <label className="rotulo" htmlFor={`descricao-${p?.id ?? "novo"}`}>Descrição</label>
        <textarea className="campo min-h-16" id={`descricao-${p?.id ?? "novo"}`} name="descricao" defaultValue={p?.descricao ?? ""} />
      </div>
      <div>
        <label className="rotulo" htmlFor={`itens-${p?.id ?? "novo"}`}>O que inclui (um item por linha)</label>
        <textarea className="campo min-h-28" id={`itens-${p?.id ?? "novo"}`} name="itens" defaultValue={(p?.itens ?? []).join("\n")} />
      </div>
      <div className="grid grid-cols-3 gap-3">
        <Campo nome="valor" rotulo="Valor (R$)" padrao={p ? String(p.valor).replace(".", ",") : undefined} />
        <Selecao nome="recorrencia" rotulo="Cobrança" opcoes={{ mensal: "Mensal", avulso: "Avulsa" }} padrao={p?.recorrencia ?? "mensal"} />
        <Campo nome="ordem" rotulo="Ordem" tipo="number" padrao={p?.ordem ?? 0} />
      </div>
      <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="ativo" defaultChecked={p ? p.ativo : true} /> Disponível nas propostas</label>
    </FormAcao>
  );
}

export async function Pacotes() {
  const supabase = await createClient();
  const { data } = await supabase.from("pacotes").select("*").order("ordem").order("nome");
  const pacotes = (data ?? []) as Pacote[];
  return (
    <section className="mt-10">
      <div className="mb-2 flex items-center justify-between">
        <h2 className="text-sm font-extrabold tracking-wide text-cinza uppercase">Pacotes das propostas</h2>
        <Dialogo botao="+ Novo pacote" titulo="Novo pacote" classeBotao="btn-secundario">
          <FormPacote />
        </Dialogo>
      </div>
      <ul className="grid gap-3 md:grid-cols-2">
        {pacotes.map((p) => (
          <li key={p.id} className={`cartao p-4 ${p.ativo ? "" : "opacity-60"}`}>
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="font-extrabold">{p.nome}</p>
                <p className="text-sm">
                  {Number(p.valor) > 0 ? formatarMoeda(Number(p.valor)) : <span className="font-bold text-vermelho">Sem valor</span>}
                  <span className="text-cinza">{p.recorrencia === "mensal" ? " por mês" : " (avulso)"}</span>
                  {!p.ativo && <span className="text-cinza"> · desativado</span>}
                </p>
              </div>
              <Dialogo botao="Editar" titulo={`Editar ${p.nome}`} classeBotao="text-sm text-cinza underline">
                <FormPacote p={p} />
              </Dialogo>
            </div>
            {p.itens.length > 0 && (
              <ul className="mt-2 list-disc pl-5 text-sm text-cinza">
                {p.itens.map((i) => <li key={i}>{i}</li>)}
              </ul>
            )}
          </li>
        ))}
      </ul>
    </section>
  );
}
