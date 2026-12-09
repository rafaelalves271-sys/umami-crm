"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { exigirAdmin, exigirEquipe } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { CONDICOES_PADRAO } from "@/lib/rotulos";

type Estado = { erro?: string; ok?: string } | undefined;

const txt = (f: FormData, k: string) => {
  const v = String(f.get(k) ?? "").trim();
  return v === "" ? null : v;
};
const num = (v: string | null) => {
  if (v == null) return null;
  const n = Number(v.replace(/\./g, "").replace(",", "."));
  return Number.isFinite(n) ? n : null;
};


// ------------------------------------------------------------ Pacotes (admin)
export async function salvarPacote(_: Estado, f: FormData): Promise<Estado> {
  await exigirAdmin();
  const nome = txt(f, "nome");
  if (!nome) return { erro: "Informe o nome do pacote." };
  const dados = {
    nome,
    descricao: txt(f, "descricao"),
    itens: String(f.get("itens") ?? "").split("\n").map((l) => l.trim()).filter(Boolean),
    valor: num(txt(f, "valor")) ?? 0,
    recorrencia: txt(f, "recorrencia") === "avulso" ? "avulso" : "mensal",
    ativo: f.get("ativo") === "on",
    ordem: Number(txt(f, "ordem") ?? 0) || 0,
  };
  const supabase = await createClient();
  const id = txt(f, "id");
  const { error } = id ? await supabase.from("pacotes").update(dados).eq("id", id) : await supabase.from("pacotes").insert(dados);
  if (error) return { erro: "Não foi possível salvar o pacote." };
  revalidatePath("/configuracoes");
  return { ok: "Pacote salvo." };
}

// ------------------------------------------------------------ Propostas
export async function criarProposta(leadId: string) {
  await exigirEquipe();
  const supabase = await createClient();
  const { data: lead } = await supabase.from("leads").select("restaurante, contato_nome, cliente_id").eq("id", leadId).single();
  if (!lead) return { erro: "Lead não encontrado." };
  const { data, error } = await supabase
    .from("propostas")
    .insert({ lead_id: leadId, cliente_id: lead.cliente_id, restaurante: lead.restaurante, contato_nome: lead.contato_nome, condicoes: CONDICOES_PADRAO })
    .select("id")
    .single();
  if (error) return { erro: "Não foi possível criar a proposta." };
  redirect(`/propostas/${data.id}`);
}

export async function salvarProposta(_: Estado, f: FormData): Promise<Estado> {
  await exigirEquipe();
  const id = txt(f, "id");
  if (!id) return { erro: "Proposta inválida." };
  const supabase = await createClient();

  // Pacotes marcados: copia nome, itens e valor (o valor pode ser ajustado por proposta)
  const escolhidos = f.getAll("pacote").map(String);
  const { data: pacotes } = escolhidos.length
    ? await supabase.from("pacotes").select("*").in("id", escolhidos)
    : { data: [] as { id: string }[] };
  const itens = (pacotes ?? []).map((p, i) => {
    const pac = p as unknown as { id: string; nome: string; descricao: string | null; itens: string[]; valor: number; recorrencia: string; ordem: number };
    return {
      proposta_id: id,
      pacote_id: pac.id,
      nome: pac.nome,
      descricao: pac.descricao,
      itens: pac.itens,
      valor: num(txt(f, `valor_${pac.id}`)) ?? pac.valor,
      recorrencia: pac.recorrencia,
      quantidade: Math.max(1, Number(txt(f, `qtd_${pac.id}`) ?? 1) || 1),
      ordem: pac.ordem ?? i,
    };
  });

  const desconto = Math.min(100, Math.max(0, num(txt(f, "desconto_percentual")) ?? 0));
  const { error } = await supabase
    .from("propostas")
    .update({
      restaurante: txt(f, "restaurante") ?? undefined,
      contato_nome: txt(f, "contato_nome"),
      validade: txt(f, "validade") ?? undefined,
      desconto_percentual: desconto,
      observacoes: txt(f, "observacoes"),
      condicoes: txt(f, "condicoes"),
    })
    .eq("id", id);
  if (error) return { erro: "Não foi possível salvar." };

  await supabase.from("proposta_itens").delete().eq("proposta_id", id);
  if (itens.length) {
    const { error: e2 } = await supabase.from("proposta_itens").insert(itens);
    if (e2) return { erro: "Não foi possível salvar os pacotes." };
  }
  revalidatePath(`/propostas/${id}`);
  revalidatePath("/propostas");
  return { ok: "Proposta salva." };
}

/** Marca como enviada e move o lead para "Proposta enviada". */
export async function marcarEnviada(id: string) {
  await exigirEquipe();
  const supabase = await createClient();
  const { data: p } = await supabase.from("propostas").select("lead_id, status, restaurante").eq("id", id).single();
  if (!p) return;
  if (p.status === "rascunho") await supabase.from("propostas").update({ status: "enviada" }).eq("id", id);
  if (p.lead_id) {
    const { data: lead } = await supabase.from("leads").select("etapa").eq("id", p.lead_id).single();
    if (lead && ["lead_novo", "primeiro_contato", "reuniao_marcada"].includes(lead.etapa as string)) {
      await supabase.from("leads").update({ etapa: "proposta_enviada" }).eq("id", p.lead_id);
    }
    await supabase.from("atividades").insert({ lead_id: p.lead_id, tipo: "email", descricao: "Proposta enviada", concluida_em: new Date().toISOString() });
  }
  revalidatePath(`/propostas/${id}`);
  revalidatePath("/propostas");
  revalidatePath("/funil");
}

export async function duplicarProposta(id: string) {
  await exigirEquipe();
  const supabase = await createClient();
  const [{ data: p }, { data: itens }] = await Promise.all([
    supabase.from("propostas").select("*").eq("id", id).single(),
    supabase.from("proposta_itens").select("*").eq("proposta_id", id),
  ]);
  if (!p) return;
  const { data: nova } = await supabase
    .from("propostas")
    .insert({
      lead_id: p.lead_id,
      cliente_id: p.cliente_id,
      restaurante: p.restaurante,
      contato_nome: p.contato_nome,
      desconto_percentual: p.desconto_percentual,
      observacoes: p.observacoes,
      condicoes: p.condicoes,
    })
    .select("id")
    .single();
  if (!nova) return;
  if (itens?.length) {
    await supabase.from("proposta_itens").insert(
      itens.map((i) => ({ ...i, id: undefined, proposta_id: nova.id })),
    );
  }
  redirect(`/propostas/${nova.id}`);
}

export async function excluirProposta(id: string) {
  await exigirEquipe();
  const supabase = await createClient();
  await supabase.from("propostas").delete().eq("id", id);
  revalidatePath("/propostas");
  redirect("/propostas");
}
