import type { Metadata } from "next";
import { exigirEquipe } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { listarEquipe } from "@/lib/dados";
import { diasAPartirDeAgoraIso, ORIGENS } from "@/lib/rotulos";
import type { Atividade, Lead } from "@/lib/tipos";
import { Dialogo } from "@/components/Dialogo";
import { Campo, FormAcao, Selecao } from "@/components/FormAcao";
import { criarLead } from "../actions";
import { Quadro } from "./Quadro";

export const metadata: Metadata = { title: "Funil" };

export default async function Funil({ searchParams }: PageProps<"/funil">) {
  const usuario = await exigirEquipe();
  const { lead } = await searchParams;
  const supabase = await createClient();

  // Fechados e perdidos aparecem por 30 dias; os abertos, sempre.
  const corte = diasAPartirDeAgoraIso(-30);
  const [{ data: leads }, { data: atividades }, equipe] = await Promise.all([
    supabase
      .from("leads")
      .select("*")
      .or(`etapa.not.in.(fechado,perdido),updated_at.gte.${corte}`)
      .order("posicao"),
    supabase
      .from("atividades")
      .select("*")
      .not("lead_id", "is", null)
      .order("created_at", { ascending: false })
      .limit(500),
    listarEquipe(),
  ]);

  return (
    <div>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold">Funil de vendas</h1>
          <p className="text-sm text-cinza">Arraste os cards entre as etapas. Ao soltar em Fechado, o restaurante vira cliente.</p>
        </div>
        <Dialogo botao="+ Novo lead" titulo="Novo lead">
          <FormAcao acao={criarLead} botao="Criar lead" fecharDialogo>
            <Campo nome="restaurante" rotulo="Restaurante" obrigatorio />
            <div className="grid grid-cols-2 gap-3">
              <Campo nome="contato_nome" rotulo="Contato" />
              <Campo nome="whatsapp" rotulo="WhatsApp" tipo="tel" />
              <Campo nome="email" rotulo="E-mail" tipo="email" />
              <Campo nome="cidade" rotulo="Cidade" />
              <Campo nome="valor_estimado" rotulo="Valor mensal estimado (R$)" placeholder="2.500" />
              <Selecao nome="origem" rotulo="Origem" opcoes={ORIGENS} padrao="instagram" />
            </div>
            <Selecao nome="responsavel_id" rotulo="Responsável" opcoes={equipe} padrao={usuario.id} />
            <Campo nome="proximo_passo" rotulo="Próximo passo" placeholder="Ligar para apresentar a Umami" />
            <Campo nome="data_followup" rotulo="Data do próximo contato" tipo="datetime-local" />
          </FormAcao>
        </Dialogo>
      </div>
      <Quadro
        leads={(leads ?? []) as Lead[]}
        atividades={(atividades ?? []) as Atividade[]}
        equipe={equipe}
        abrirLead={typeof lead === "string" ? lead : null}
      />
    </div>
  );
}
