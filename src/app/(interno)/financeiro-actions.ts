"use server";

import { revalidatePath } from "next/cache";
import { exigirAdmin } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { FORMAS_PAGAMENTO, deslocarMes, lerEscopo, limitesMes, type EscopoFinanceiro } from "@/lib/rotulos";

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
// O RLS já garante que despesas pessoais só aparecem para o próprio dono,
// então filtrar por escopo basta para separar as duas áreas.
/** Campos que definem a área: empresa (sem dono) ou pessoal (dono = administrador logado). */
const area = (escopo: EscopoFinanceiro, usuarioId: string) =>
  escopo === "pessoal" ? { escopo, dono_id: usuarioId } : { escopo, dono_id: null };

const dataValida = (v: string | null) => (v && /^\d{4}-\d{2}-\d{2}$/.test(v) ? v : null);

// ------------------------------------------------------------ Gastos
export async function salvarGasto(_: Estado, f: FormData): Promise<Estado> {
  const usuario = await exigirAdmin();
  const descricao = txt(f, "descricao");
  if (!descricao) return { erro: "Informe a descrição do gasto." };
  const valor = num(txt(f, "valor"));
  if (valor == null || valor < 0) return { erro: "Informe um valor válido (por exemplo 150,00)." };
  const data = dataValida(txt(f, "data"));
  if (!data) return { erro: "Informe a data do gasto." };
  const forma = txt(f, "forma_pagamento");

  const dados = {
    descricao,
    valor,
    data,
    categoria_id: txt(f, "categoria_id"),
    forma_pagamento: forma && forma in FORMAS_PAGAMENTO ? forma : null,
    fixo: f.get("fixo") === "on",
    pago: f.get("pago") === "on",
    observacoes: txt(f, "observacoes"),
  };
  const supabase = await createClient();
  const id = txt(f, "id");
  const { error } = id
    ? await supabase.from("gastos").update(dados).eq("id", id)
    : await supabase.from("gastos").insert({ ...dados, ...area(lerEscopo(f.get("escopo")), usuario.id) });
  if (error) return { erro: "Não foi possível salvar o gasto." };
  revalidatePath("/financeiro");
  return { ok: "Gasto salvo." };
}

export async function excluirGasto(id: string) {
  await exigirAdmin();
  const supabase = await createClient();
  await supabase.from("gastos").delete().eq("id", id);
  revalidatePath("/financeiro");
}

export async function marcarPago(id: string, pago: boolean) {
  await exigirAdmin();
  const supabase = await createClient();
  await supabase.from("gastos").update({ pago }).eq("id", id);
  revalidatePath("/financeiro");
}

/** Traz para o mês os gastos marcados como fixos no mês anterior (como "a pagar"). */
export async function copiarFixos(mes: string, escopo: EscopoFinanceiro): Promise<{ erro?: string; ok?: string }> {
  const usuario = await exigirAdmin();
  const dono = area(lerEscopo(escopo), usuario.id);
  if (!/^\d{4}-\d{2}$/.test(mes)) return { erro: "Mês inválido." };
  const anterior = deslocarMes(mes, -1);
  const lim = limitesMes(mes);
  const limAnt = limitesMes(anterior);
  const supabase = await createClient();
  const [{ data: fixos }, { data: atuais }] = await Promise.all([
    supabase.from("gastos").select("descricao, categoria_id, valor, forma_pagamento, data, observacoes").eq("escopo", dono.escopo).eq("fixo", true).gte("data", limAnt.inicio).lte("data", limAnt.fim),
    supabase.from("gastos").select("descricao, categoria_id").eq("escopo", dono.escopo).gte("data", lim.inicio).lte("data", lim.fim),
  ]);
  const jaTem = new Set((atuais ?? []).map((g) => `${g.descricao}|${g.categoria_id}`));
  const ultimoDia = Number(lim.fim.slice(8));
  const novos = (fixos ?? [])
    .filter((g) => !jaTem.has(`${g.descricao}|${g.categoria_id}`))
    .map((g) => ({
      ...g,
      ...dono,
      data: `${mes}-${String(Math.min(Number(String(g.data).slice(8)), ultimoDia)).padStart(2, "0")}`,
      fixo: true,
      pago: false,
    }));
  if (novos.length === 0) return { ok: "Nenhum gasto fixo novo para trazer do mês anterior." };
  const { error } = await supabase.from("gastos").insert(novos);
  if (error) return { erro: "Não foi possível copiar os gastos fixos." };
  revalidatePath("/financeiro");
  return { ok: `${novos.length} gasto(s) fixo(s) copiado(s).` };
}

// ------------------------------------------------------------ Categorias
export async function salvarCategoria(_: Estado, f: FormData): Promise<Estado> {
  const usuario = await exigirAdmin();
  const nome = txt(f, "nome");
  if (!nome) return { erro: "Informe o nome da categoria." };
  const dados = { nome, ordem: Number(txt(f, "ordem") ?? 0) || 0, ativo: f.get("ativo") === "on" };
  const supabase = await createClient();
  const id = txt(f, "id");
  const { error } = id
    ? await supabase.from("categorias_gasto").update(dados).eq("id", id)
    : await supabase.from("categorias_gasto").insert({ ...dados, ...area(lerEscopo(f.get("escopo")), usuario.id) });
  if (error) return { erro: error.code === "23505" ? "Já existe uma categoria com esse nome." : "Não foi possível salvar a categoria." };
  revalidatePath("/financeiro");
  return { ok: "Categoria salva." };
}
