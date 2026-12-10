import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { exigirCliente } from "@/lib/portal";
import { createClient } from "@/lib/supabase/server";
import { briefingPorSlug, type Respostas } from "@/lib/briefings";
import { formatarData } from "@/lib/rotulos";
import { FormAcao } from "@/components/FormAcao";
import { CamposBriefing } from "@/components/Briefing";
import { enviarBriefing } from "../../actions";

export const metadata: Metadata = { title: "Briefing" };

export default async function BriefingPortal({ params }: PageProps<"/portal/briefings/[tipo]">) {
  await exigirCliente();
  const { tipo } = await params;
  const def = briefingPorSlug(tipo);
  if (!def) notFound();
  const supabase = await createClient();
  const { data: anterior } = await supabase
    .from("briefings")
    .select("respostas, created_at")
    .eq("tipo", def.tipo)
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  return (
    <div className="mx-auto max-w-2xl">
      <Link href="/portal/briefings" className="text-sm text-cinza underline">← Briefings</Link>
      <h1 className="mt-2 text-2xl font-extrabold">{def.nome}</h1>
      <p className="text-cinza">{def.resumo}</p>
      {anterior && (
        <p className="mt-3 rounded-xl bg-marfim-escuro px-3 py-2 text-sm">
          Você enviou este briefing em {formatarData(anterior.created_at as string, true)}. As respostas já estão aqui embaixo: ajuste o que mudou e envie de novo.
        </p>
      )}
      <p className="mt-3 text-xs text-cinza">Campos com <span className="text-vermelho">*</span> são obrigatórios. O resto é opcional, mas quanto mais detalhes, melhor.</p>
      <FormAcao acao={enviarBriefing} botao="Enviar briefing" limparAoSalvar={false} className="mt-6 space-y-4">
        <input type="hidden" name="tipo_briefing" value={def.tipo} />
        <CamposBriefing def={def} anteriores={(anterior?.respostas as Respostas | undefined) ?? undefined} />
      </FormAcao>
    </div>
  );
}
