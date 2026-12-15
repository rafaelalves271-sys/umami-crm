# Plano de resposta a incidentes de segurança

Vale para vazamento, acesso indevido, perda ou alteração de dados pessoais (ex.: senha de administrador vazada, link público repassado para quem não devia, chave do Supabase exposta, notebook perdido com dados).

## Na hora (primeiras horas)

1. **Conter:** trocar senhas; se a chave de serviço vazou, gerar uma nova em *Supabase > Project Settings > API* e atualizar na Vercel; remover logins suspeitos em Configurações; gerar novo link para entregas ou relatórios expostos ("Gerar novo link" na ficha).
2. **Registrar:** anotar data, hora, o que aconteceu, quem percebeu e o que foi feito. Guardar prints.
3. **Investigar:** em Configurações > Privacidade, filtrar o log de auditoria por e-mail ou tabela; ver também os logs do Supabase (*Logs > Auth* e *API*) e da Vercel.

## Avaliar o risco

Pergunte: que dados foram afetados, de quantas pessoas, e se isso pode causar dano relevante (golpe, fraude, constrangimento, prejuízo financeiro). Dados de login, financeiros e imagens tendem a ser de risco relevante.

## Comunicar (se houver risco ou dano relevante)

- **ANPD:** em até **3 dias úteis** depois de saber do incidente (Resolução CD/ANPD nº 15/2024), pelo formulário de comunicação de incidente em gov.br/anpd. Agentes de pequeno porte têm prazo em dobro.
- **Titulares afetados:** no mesmo prazo, por e-mail ou WhatsApp, em linguagem simples: o que aconteceu, que dados, que riscos, o que a Umami fez e o que a pessoa pode fazer (ex.: trocar a senha).
- **Clientes (restaurantes):** se os dados forem deles ou dos clientes deles, avisar também.

Modelo de mensagem ao titular:

> Olá, [nome]. Em [data] identificamos [o que aconteceu] envolvendo [quais dados] seus guardados pela Umami Estúdio Criativo. Já [medidas tomadas]. Recomendamos que você [o que fazer]. Para dúvidas, fale com [e-mail de privacidade]. Pedimos desculpas pelo transtorno.

## Depois

- Guardar o registro do incidente por pelo menos 5 anos, mesmo que não tenha sido comunicado.
- Ver o que falhou e corrigir (treinamento, senha, configuração).
