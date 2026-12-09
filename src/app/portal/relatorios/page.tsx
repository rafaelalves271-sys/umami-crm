import type { Metadata } from "next";
import { exigirCliente } from "@/lib/portal";
import { createClient } from "@/lib/supabase/server";
import { linksAssinados } from "@/lib/arquivos";
import { nomeMes } from "@/lib/rotulos";
import type { Relatorio } from "@/lib/tipos";

export const metadata: Metadata = { title: "Relatórios" };

export default async function RelatoriosPortal() {
  await exigirCliente();
  const supabase = await createClient();
  const { data } = await supabase.from("relatorios").select("*").order("mes", { ascending: false });
  const relatorios = (data ?? []) as Relatorio[];
  const links = await linksAssinados("relatorios", relatorios.map((r) => r.arquivo_path));
  return (
    <div>
      <h1 className="mb-4 text-2xl font-extrabold">Relatórios mensais</h1>
      {relatorios.length === 0 ? (
        <p className="cartao text-cinza">O primeiro relatório aparece aqui no início do próximo mês.</p>
      ) : (
        <ul className="space-y-3">
          {relatorios.map((r) => (
            <li key={r.id} className="cartao flex flex-wrap items-start justify-between gap-4 p-4">
              <div className="min-w-0 flex-1">
                <p className="text-lg font-extrabold capitalize">{nomeMes(r.mes.slice(0, 7))}</p>
                {r.resumo && <p className="mt-1 text-sm whitespace-pre-line">{r.resumo}</p>}
              </div>
              {links[r.arquivo_path] && <a className="btn-primario" href={links[r.arquivo_path]} target="_blank" rel="noreferrer">Baixar PDF</a>}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
