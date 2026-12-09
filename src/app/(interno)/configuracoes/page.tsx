import type { Metadata } from "next";
import { exigirAdmin } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { Campo, FormAcao, Selecao } from "@/components/FormAcao";
import { criarUsuario } from "../actions";
import { BotaoRemoverUsuario } from "./BotaoRemoverUsuario";

export const metadata: Metadata = { title: "Configurações" };

const PERFIS = { equipe: "Equipe", admin: "Administrador", cliente: "Cliente (área do cliente)" };

export default async function Configuracoes() {
  const usuario = await exigirAdmin();
  const supabase = await createClient();
  const [{ data: perfis }, { data: clientes }] = await Promise.all([
    supabase.from("profiles").select("id, nome, email, perfil, cliente:clientes(nome)").order("perfil").order("nome"),
    supabase.from("clientes").select("id, nome").eq("status", "ativo").order("nome"),
  ]);

  type Linha = { id: string; nome: string; email: string; perfil: keyof typeof PERFIS; cliente: { nome: string } | null };
  const lista = (perfis ?? []) as unknown as Linha[];

  return (
    <div className="mx-auto max-w-4xl">
      <h1 className="mb-6 text-2xl font-extrabold">Configurações</h1>
      <div className="grid gap-6 md:grid-cols-[1fr_320px]">
        <section>
          <h2 className="mb-2 text-sm font-extrabold tracking-wide text-cinza uppercase">Usuários</h2>
          <ul className="divide-y divide-linha rounded-2xl border border-linha bg-white">
            {lista.map((p) => (
              <li key={p.id} className="flex items-center justify-between gap-3 px-4 py-3">
                <div>
                  <p className="font-bold">{p.nome || p.email}</p>
                  <p className="text-sm text-cinza">{p.email} · {PERFIS[p.perfil]}{p.cliente ? ` · ${p.cliente.nome}` : ""}</p>
                </div>
                {p.id !== usuario.id && <BotaoRemoverUsuario id={p.id} nome={p.nome || p.email} />}
              </li>
            ))}
          </ul>
        </section>
        <aside className="cartao h-fit p-4">
          <h2 className="mb-2 text-sm font-extrabold">Novo usuário</h2>
          <FormAcao acao={criarUsuario} botao="Criar usuário">
            <Campo nome="nome" rotulo="Nome" obrigatorio />
            <Campo nome="email" rotulo="E-mail" tipo="email" obrigatorio />
            <Selecao nome="perfil" rotulo="Perfil" opcoes={PERFIS} padrao="equipe" />
            <Selecao nome="cliente_id" rotulo="Restaurante (só para perfil cliente)" opcoes={(clientes ?? []) as { id: string; nome: string }[]} vazio="—" />
            <Campo nome="senha" rotulo="Senha provisória" tipo="text" obrigatorio placeholder="mínimo 8 caracteres" />
          </FormAcao>
        </aside>
      </div>
    </div>
  );
}
