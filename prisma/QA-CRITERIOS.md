# PRISMA · protocolo de avaliação (antes das execuções)

Referência: **Réguas, fichas e escalas de avaliação**, v1.0, 09/12/2026, arquivo Escalas-de-avaliação-criterios(5).md. Como este produto é um catálogo espacial e não um jogo, a ficha B narrativa, os resultados de partida e os indicadores de aprendizagem não se aplicam. A ficha A será usada como diagnóstico de proposta; C1/C2 adaptadas à navegação do aplicativo, mantendo as metas >4/5 e >9/10 por função. Não testar os jogos neste ciclo como se fizessem parte do motor do PRISMA.

## Baterias

Dois perfis funcionais: docente e visitante/apresentação. Dez contextos independentes por perfil e bateria, larguras 320–1920 px (retrato, paisagem e desktop). Diagnóstico e confirmação; corrigir falhas antes de homologar. Teste de navegador emulado com autenticação interceptada no Playwright, nunca em código publicado. A sessão mock permite verificar acesso, busca, filtros, persistência, destinos, estados e logout; não comprova serviço Firebase nem credenciais do professor.

C1 adaptada: cinco componentes binários, validados pelas tarefas realizadas (navegação, efeito das alternativas, ação primária, variedade de caminhos, feedback). A pontuação de sucesso não mede aprendizagem, prazer ou impacto real. C2: dez grupos de provas funcionais por perfil, com notas individuais registradas no JSON. Qualquer erro que interrompa o percurso é bloqueador. Um teste não realizado fica pendente.

## Régua de produção adaptada (pesos fixados)

| Eixo | Peso |
|---|---:|
| Integridade, acesso e confiabilidade | 22 |
| Navegação e catálogo | 22 |
| Ergonomia e acessibilidade | 18 |
| Estética e resposta | 12 |
| Coerência conceitual e organização | 10 |
| Experiência observada/engajamento | 12 |
| Publicação e manutenção | 4 |

Meta histórica >90 e produção 95/100. A percepção de qualidade e engajamento requer pessoas; autorização real, iPhone físico, todos os destinos ao vivo e reversão não podem ser declarados comprovados sem execução. Não redistribuir pesos pendentes para inflar resultado. Publicação inicial como prévia funcional não é homologação integral nem liberação de jogos experimentais.

## Plano de validação futura

Teste Google real (conta autorizada, conta não autorizada, logout e reabertura), Chrome/Safari em aparelhos físicos, tela cheia iPhone, tempo de acesso à atividade durante aula e transições; entrevista de uso sobre integração ciência–arte–tecnologia; revisar fonte de cada jogo e marcar situação quando liberado. Verificação em RA só após existir uma malha e interação real.
