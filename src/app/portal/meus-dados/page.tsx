import type { Metadata } from "next";
import Link from "next/link";
import { exigirCliente } from "@/lib/portal";
import { createClient } from "@/lib/supabase/server";
import { CONTROLADOR } from "@/lib/privacidade";
import { FormAcao } from "@/components/FormAcao";
import { pedirPrivacidade } from "../actions";

export const metadata: Metadata = { title: "Meus dados" };

/** Direitos do titular na área do cliente: ver, baixar e pedir correção ou exclusão dos dados. */
export default async function MeusDados() {
  const usuario = await exigirCliente();
  const supabase = await createClient();
  const { data: cliente } = await supabase.from("clientes").select("nome, cidade, instagram, ifood, site").eq("id", usuario.cliente_id).maybeSingle();

  return (
    <div className="grid gap-6 md:grid-cols-[1fr_340px]">
      <section className="space-y-4">
        <h1 className="text-2xl font-extrabold">Meus dados e privacidade</h1>
        <div className="cartao space-y-1 p-4 text-sm">
          <h2 className="mb-1 font-extrabold">Seu login</h2>
          <p>Nome: {usuario.nome || "—"}</p>
          <p>E-mail: {usuario.email}</p>
        </div>
        {cliente && (
          <div className="cartao space-y-1 p-4 text-sm">
            <h2 className="mb-1 font-extrabold">Restaurante</h2>
            <p>Nome: {cliente.nome as string}</p>
            {cliente.cidade && <p>Cidade: {cliente.cidade as string}</p>}
            {cliente.instagram && <p>Instagram: {cliente.instagram as string}</p>}
            {cliente.ifood && <p>iFood: {cliente.ifood as string}</p>}
            {cliente.site && <p>Site: {cliente.site as string}</p>}
          </div>
        )}
        <div className="cartao space-y-2 p-4 text-sm">
          <h2 className="font-extrabold">Baixar tudo</h2>
          <p className="text-cinza">Um arquivo com todos os dados que a Umami guarda sobre o seu restaurante e o seu login: contatos, contrato, pagamentos, briefings, pedidos, posts, entregas e relatórios.</p>
          <a className="btn-secundario inline-block" href="/portal/meus-dados/exportar">Baixar meus dados (JSON)</a>
        </div>
        <p className="text-sm text-cinza">
          Veja como usamos os seus dados na <Link className="font-bold text-vermelho underline" href="/privacidade">Política de Privacidade</Link>.
          Você também pode escrever para {CONTROLADOR.emailPrivacidade}.
        </p>
      </section>
      <aside className="cartao h-fit p-4">
        <h2 className="mb-2 font-extrabold">Fazer um pedido</h2>
        <FormAcao acao={pedirPrivacidade} botao="Enviar pedido">
          <div>
            <label className="rotulo" htmlFor="tipo">O que você quer?</label>
            <select id="tipo" name="tipo" className="campo" required defaultValue="">
              <option value="" disabled>Escolha</option>
              <option value="correcao">Corrigir dados</option>
              <option value="exclusao">Excluir meus dados</option>
              <option value="informacao">Saber como meus dados são usados ou compartilhados</option>
              <option value="revogacao">Revogar consentimento</option>
              <option value="outro">Outro</option>
            </select>
          </div>
          <div>
            <label className="rotulo" htmlFor="detalhe">Detalhes</label>
            <textarea id="detalhe" name="detalhe" className="campo" rows={4} maxLength={2000} placeholder="Ex.: o WhatsApp certo do gerente é (71) 9…" />
          </div>
        </FormAcao>
      </aside>
    </div>
  );
}
