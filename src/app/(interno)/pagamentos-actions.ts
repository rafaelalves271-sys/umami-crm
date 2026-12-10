"use server";

import { revalidatePath } from "next/cache";
import { exigirAdmin } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { enviarLembretePagamento, gerarMensalidades } from "@/lib/pagamentos";
import { FORMAS_PAGAMENTO, hojeIsoData } from "@/lib/rotulos";

type Estado = { erro?: string; ok?: string } | undefined;

const txt = (f: FormData, k: string) => {
  const v = String(f.get(k) ?? "").trim();
  return v === "" ? null : v;
};
const num = (v: string | null) => {
  if (v == null) return null;
  const limpo = v.replace(/[R$\s]/g, "");
  const n = Number(limpo.includes(",") ? limpo.replace(/\./g, "").replace(",", ".") : limpo);
  return Number.isFinite(n) ? n : null;
};
const dataValida = (v: string | null) => (v && /^\d{4}-\d{2}-\d{2}$/.test(v) ? v : null);

export async function salvarPagamento(_: Estado, f: FormData): Promise<Estado> {
  await exigirAdmin();
  const cliente_id = txt(f, "cliente_id");
  if (!cliente_id) return { erro: "Escolha o cliente." };
  const descricao = txt(f, "descricao");
  if (!descricao) return { erro: "Informe a descrição (ex.: Mensalidade dezembro, Sessão de fotos)." };
  const valor = num(txt(f, "valor"));
  if (valor == null || valor < 0) return { erro: "Informe um valor válido (por exemplo 1.500,00)." };
  const vencimento = dataValida(txt(f, "vencimento"));
  if (!vencimento) return { erro: "Informe a data de vencimento." };
  const forma = txt(f, "forma_pagamento");
  const pago = f.get("pago") === "on";

  const dados = {
    cliente_id,
    descricao,
    valor,
    vencimento,
    tipo: f.get("tipo") === "mensalidade" ? "mensalidade" : "avulso",
    pago_em: pago ? dataValida(txt(f, "pago_em")) ?? hojeIsoData() : null,
    forma_pagamento: forma && forma in FORMAS_PAGAMENTO ? forma : null,
    enviar_lembrete: f.get("enviar_lembrete") === "on",
    observacoes: txt(f, "observacoes"),
  };
  const supabase = await createClient();
  const id = txt(f, "id");
  if (id) {
    // Se mudou o vencimento, o lembrete volta a valer para a nova data
    const { data: antes } = await supabase.from("pagamentos_clientes").select("vencimento").eq("id", id).single();
    const extra = antes && antes.vencimento !== vencimento ? { lembrete_enviado_em: null } : {};
    const { error } = await supabase.from("pagamentos_clientes").update({ ...dados, ...extra }).eq("id", id);
    if (error) return { erro: "Não foi possível salvar o pagamento." };
  } else {
    const { error } = await supabase.from("pagamentos_clientes").insert(dados);
    if (error) return { erro: "Não foi possível salvar o pagamento." };
  }
  revalidatePath("/pagamentos");
  return { ok: "Pagamento salvo." };
}

export async function marcarRecebido(id: string, recebido: boolean) {
  await exigirAdmin();
  const supabase = await createClient();
  await supabase.from("pagamentos_clientes").update({ pago_em: recebido ? hojeIsoData() : null }).eq("id", id);
  revalidatePath("/pagamentos");
}

export async function excluirPagamento(id: string) {
  await exigirAdmin();
  const supabase = await createClient();
  await supabase.from("pagamentos_clientes").delete().eq("id", id);
  revalidatePath("/pagamentos");
}

export async function enviarLembreteAgora(id: string): Promise<{ ok?: string; erro?: string }> {
  await exigirAdmin();
  const r = await enviarLembretePagamento(id);
  revalidatePath("/pagamentos");
  return r;
}

export async function gerarMensalidadesDoMes(mes: string): Promise<{ ok?: string; erro?: string }> {
  await exigirAdmin();
  if (!/^\d{4}-\d{2}$/.test(mes)) return { erro: "Mês inválido." };
  const criadas = await gerarMensalidades(mes);
  revalidatePath("/pagamentos");
  return { ok: criadas ? `${criadas} mensalidade(s) criada(s) a partir dos contratos ativos.` : "Todas as mensalidades deste mês já estavam lançadas." };
}
