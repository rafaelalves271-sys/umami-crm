import type { Metadata } from "next";
import { exigirCliente } from "@/lib/portal";
import { createClient } from "@/lib/supabase/server";
import { linksAssinados } from "@/lib/arquivos";
import { CartaoEntrega } from "@/components/CartaoEntrega";
import type { Entrega } from "@/lib/tipos";
import { ConvitePlanoMensal } from "@/components/ConvitePlanoMensal";
import { pedirPlanoMensal } from "../actions";

export const metadata: Metadata = { title: "Entregas" };

export default async function EntregasPortal() {
  const usuario = await exigirCliente();
  const supabase = await createClient();
  const [{ data }, { data: cliente }] = await Promise.all([
    supabase.from("entregas").select("*, arquivos:entrega_arquivos(*)").order("created_at", { ascending: false }),
    supabase.from("clientes").select("avulso").eq("id", usuario.cliente_id).maybeSingle(),
  ]);
  const entregas = (data ?? []) as Entrega[];
  const caminhos = entregas.flatMap((e) => e.arquivos.map((a) => a.arquivo_path));
  const [baixar, ver] = await Promise.all([linksAssinados("entregas", caminhos, true), linksAssinados("entregas", caminhos)]);

  return (
    <div>
      <h1 className="text-2xl font-extrabold">Fotos e vídeos</h1>
      <p className="mb-6 text-cinza">Material final produzido pela Umami. Abra a pasta no Google Drive para ver e baixar tudo.</p>
      {entregas.length === 0 ? (
        <p className="cartao text-cinza">Nenhuma entrega ainda.</p>
      ) : (
        <div className="space-y-6">
          {entregas.map((e) => (
            <CartaoEntrega key={e.id} entrega={e} ver={ver} baixar={baixar} />
          ))}
        </div>
      )}
      {cliente?.avulso && entregas.length > 0 && <div className="mt-8"><ConvitePlanoMensal acao={pedirPlanoMensal} /></div>}
    </div>
  );
}
