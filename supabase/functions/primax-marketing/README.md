# Marketing da Primax

Use os segredos da Edge Function no projeto **Primax Facilities**.

| Configuração | Valor |
| --- | --- |
| `PRIMAX_META_INSTAGRAM_ID` | ID numérico do Instagram profissional da Primax. |
| `PRIMAX_META_INSTAGRAM_TOKEN` | Token autorizado para Instagram API com Facebook Login/Unified Login e Insights. |
| `PRIMAX_META_AD_ACCOUNT_ID` | ID da conta de anúncios, com ou sem prefixo `act_`. |
| `PRIMAX_META_ADS_TOKEN` | Token da conta autorizada com a permissão `ads_read`. |
| `PRIMAX_META_APP_SECRET` | App Secret da Meta usado para verificar assinaturas do webhook. |
| `PRIMAX_META_WEBHOOK_VERIFY_TOKEN` | Valor aleatório utilizado no cadastro do callback na Meta. |
| `PRIMAX_META_GRAPH_VERSION` | Versão opcional da Graph API. O padrão é `v27.0`. |

O callback do objeto Instagram é `https://rfosckpambfgyyodbfye.supabase.co/functions/v1/primax-marketing`. Cadastre o campo `comments` e ative a assinatura na conta profissional autorizada. Depois, valide no painel uma leitura de cada frente e um comentário de teste autorizado pela equipe.

As métricas do Instagram e dos anúncios são consultadas a cada cinco minutos com a aba visível. O webhook registra o identificador do comentário e da publicação sem armazenar o texto ou o autor. A tela consulta os avisos de comentários a cada minuto. As referências da Biblioteca de Anúncios ficam no Supabase com acesso pelos membros do painel.
