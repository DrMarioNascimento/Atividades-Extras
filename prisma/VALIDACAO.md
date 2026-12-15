# PRISMA 1.0 — relatório de validação

**© Prof. Mário César Nascimento, PhD.**  
Data: 14/12/2026 (Brasil). Evidência do produto, não aprendizagem ou observação de pessoas.

## Escopo e decisão

A instalação artística digital 2.5D e a central docente foram implementadas com a imagem discutida e aprovada pelo professor, barco do DERIVA Ética (cores e forma de referência), cronógrafo à esquerda da estante, ampulheta para DERIVA Fisiológico, computador para catálogo e os demais objetos semânticos. A sala, o café, o mar e a cortina são parte da composição. O movimento principal é aproximação de câmera e painel; não há malha navegável 3D real ou RA publicada. O objeto semântico/catálogo foi separado para permitir evolução.

## Triagem (A) — diagnóstico de proposta, não teste com pessoas

- Autonomia 4/4: navegação visual ou direta, filtros, busca e favoritos.
- Competência 3/4: orientação e retorno de estado; uso espontâneo por docentes reais ainda não testado.
- Vínculo: não aplicável à central individual; cada jogo mantém sua dinâmica.
- Fluxo 4/4 no desenho: acesso por objeto e saída rápida, busca por disciplina, sem exigência de resolver um enigma.
- Curiosidade 4/4 no desenho: objetos revelam assuntos e experiências com vínculo conceitual.
- Transporte narrativo: não aplicável como jogo narrativo; continuidade artística do ambiente preservada.

## C1/C2 adaptadas — navegador

Baterias independentes em Chromium, com perfis e tamanhos de tela diferentes. Dez usuários simulados por papel em cada bateria. A autenticação foi interceptada **somente pelo teste Playwright** para testar estado autorizado, não autorizado e logout; isso não valida o Google/Firebase real. O código publicado não possui tal modo de teste. A primeira tentativa de infraestrutura foi interrompida antes das sessões por incompatibilidade Ubuntu/Playwright; o runner foi fixado em Ubuntu 24.04 e as provas ocorreram.

| Fase | Docente /5 | Docente /10 | Visitante/apresentação /5 | Visitante/apresentação /10 |
|---|---:|---:|---:|---:|
| Linha de base (20 sessões) | 4,55 | 9,10 | 4,50 | 9,00 |
| Reteste (20 sessões) | 5,00 | 10,00 | 5,00 | 10,00 |
| Confirmação (20 sessões) | 5,00 | 10,00 | 5,00 | 10,00 |

A nota de navegação /5 é a média da adaptação do roteiro de dez grupos (sucesso integral = 5, execução parcial = proporcional). Não é a ficha de jogabilidade de um motor de jogo. Na linha de base, o perfil 4 (768 px) perdeu pontos por transbordamento horizontal; não se usou a média geral como compensação. Correção: barra superior adaptativa em largura de tablet, sem transbordamento. Corrigido também o caminho real de UTI Fisiológica apontado pela inspeção de código. Reteste e confirmação: **40 sessões completas sem erro**, notas individuais 5/5 e 10/10 em cada papel, com 20 novos contextos na confirmação. Não foram atribuídas notas a Google real, Safari físico ou satisfação.

Evidências:
- [Linha de base, falha de tablet](https://github.com/DrMarioNascimento/Atividades-Extras/actions/runs/49444488486)
- [Reteste e confirmação aprovados; JSON e capturas no artefato](https://github.com/DrMarioNascimento/Atividades-Extras/actions/runs/49444754966)
- Commit testado: `803b86a9bfded029861e58835ea4ba8aebe0f201`
- Verificações de origem dos links: 37 caminhos de Fisiologia conferidos; destinos das missões antigas e demais jogos checados nos repositórios (Comitê usa o endereço oficial de Firebase Hosting registrado em README). Escape Rooms usam os caminhos do catálogo de Fisiologia Interativa/rota HashRouter de Fisiologia em Fuga. Nem todos os destinos foram exercitados ao vivo. 

## D — régua de produção do aplicativo (prévia)

| Eixo | Peso | Nota /10 | Pontos | Evidência/limite |
|---|---:|---:|---:|---|
| Integridade, acesso e confiabilidade | 22 | pendente | — | Estados de acesso simulados aprovados; Firebase real, conta autorizada e regras implantadas ainda não conferidos no console. |
| Navegação e catálogo | 22 | 9,5 | 20,9 | 135 entradas classificadas, cinco ações navegáveis e fluxo conferido em 40 sessões; destinos exercitados por amostra. |
| Ergonomia e acessibilidade | 18 | 9,0 | 16,2 | 320–1920 px, controles 44px, tecla Escape, recuperação, reteste de tablet. Celular vertical usa lista ampla de objetos; falta iPhone físico. |
| Estética e resposta | 12 | 9,0 | 10,8 | Arte iterada e aprovada como referência; transição 2.5D, sem simular interação 3D ou movimento da cortina. |
| Coerência conceitual e organização | 10 | 9,5 | 9,5 | Ordem real dos cursos, relações semânticas dos objetos, separação de experimental/arquivado. |
| Experiência observada/engajamento | 12 | pendente | — | Nenhuma observação de pessoas; não inferir impacto real a partir de automação. |
| Publicação e manutenção | 4 | pendente | — | Versão e procedimento de reversão registrados, conferir publicação e login real. |

**Subtotal técnico/editorial avaliado: 57,4 de 62 pontos possíveis**, pesos restantes 38 ainda pendentes; não equivale a 92,6/100 nem constitui aprovação integral >90/95. Prévia funcional apta no escopo testado, sem alterar permissões de jogos. Seguir checagem pública, teste com professor e iPhone real; só então atualizar o placar integral com evidências e remover a vitrine anterior.

A referência de finalização dos jogos não implica placar de aprendizagem nesta central: o desfecho é abrir a atividade escolhida, não resolver o jogo. O balanço didático permanece em cada jogo.
