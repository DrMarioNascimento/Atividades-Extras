# Revisão das atividades de sala pelas diretrizes do guia único (28/12/2026)

Régua: Guia dos jogos de Fisiologia, versão 2.2, Parte 1, modo em grupo.

| Atividade | Papel na abertura | Instrução curta | Progressão | Variação | Colaboração que abre | Gravação na sala |
|---|---|---|---|---|---|---|
| Operações de caso (Fases 1 e 2 da Celular, Sistema Muscular, as quatro "Lab" e as nove novas) | Faltava, incluído | Sim: escolher o caso e Iniciar | Fase 1 → Fase 2, só abre com a anterior certa | Vários casos; ordem das opções sorteada | Sim: ao errar, a tela manda conversar com a equipe antes de tentar de novo | Cada equipe no próprio documento |
| Operações de estações (Membrana Sitiada, Unidade Motora, Matriz Óssea, Circuito Fechado, Alvéolo Seguro, Fick em Campo) | Faltava, incluído | Sim: Iniciar missão e validar as chaves | Três estações → código final | Fixa (as estações são físicas) | Sim: as estações pedem divisão da equipe | Cada equipe no próprio documento |
| Íon Race | Sim | Sim | Sim | Sim | Comparação no telão | Ação avulsa; só quem conduz grava o estado |
| Chaveamento Muscular | Sim | Sim | Chave e repescagem | Sim | A equipe pensa junto e cada pessoa decide por si | Idem |
| OSTEON | Sim | Sim | Sim | Sim | Modo Construtor cooperativo | Idem |
| VAR do Músculo, do Coração e do Fôlego | Sim | Sim | Sim | Sim | O time sugere a frase e defende em cena | Idem |
| TR Lab da sala | Faltava, incluído | Sim | Blocos | Estímulos sorteados | Não se aplica (medida individual com telão) | Idem |

Pontos em aberto:

- As Operações de estações não variam entre turmas: quem já fez conhece as chaves. Variar pede novas fichas impressas.
- O erro nas Operações de caso obriga a reiniciar, o que já limita a tentativa e erro.
- Nada foi mexido no acesso do professor nem nas regras do banco.
- Simuladores e escapes públicos do catálogo ficam em outros repositórios e não entraram nesta revisão.

## Painel final do professor nas Operações (29/12/2026)

Modelo: Laboratório do Pesquisador, Instrumentos de Coleta. Mudança num arquivo só, `fisiologia/sala-firebase.js`, que serve as 16 Operações.

- Painel ao vivo: botão **Exportar CSV** da turma.
- Cartão da equipe: abre o relatório, com **Exportar imagem**, **Salvar em PDF** e **← Voltar à turma**. Entrou o tempo da equipe.
- Aula encerrada: o balanço virou a mesma grade de cartões, com **Salvar em PDF** e **Exportar CSV** da turma inteira e o relatório de cada equipe.
- Preparo da sala: o rótulo passou a ser **Como você conduz**.
- Nada foi mexido no login do professor nem nas regras do banco. O relatório é montado no aparelho de quem conduz.

Conferido no simulador de aula com 8 equipes simuladas (Operação Água em Trânsito): CSV, imagem, PDF e balanço final, sem erro de página. Não conferido em sala real nem em iPhone.

## Turma ao vivo nos jogos de sala (29/12/2026)

Componente único: `fisiologia/turma-ao-vivo.js`. Abre pelo botão **Turma · relatórios**, no painel do professor, durante a partida e no fim. Mostra um cartão por participante; o toque abre o relatório, com **Exportar imagem**, **Salvar em PDF** e **← Voltar à turma**. No topo, **Salvar em PDF** e **Exportar CSV** da turma. Enquanto a partida corre, a grade se atualiza sozinha.

| Jogo | O que o relatório de cada pessoa traz | Conferido no simulador de aula |
|---|---|---|
| Íon Race | Pontos, erros, sem resposta, tempo médio de envio, colocação | Durante e no fim, 12 participantes |
| Chaveamento Muscular | Equipe, acertos, respondidas, sem resposta, colocação da equipe | Durante. O fim não foi alcançado (campeonato longo) |
| VAR do Músculo, do Coração e do Fôlego | Time, lances jogados, acertos, vezes no ataque, pontos do time, reflexão final | VAR do Coração, durante e no fim, 14 participantes |
| OSTEON | Equipe, rodadas jogadas, equilíbrio na última rodada, metas cumpridas, selos, última missão | Durante e na quinta missão, 8 participantes |
| TR Lab da sala | Blocos recebidos e, por bloco, mediana, respostas válidas e erros | O teste da sala passou sem erro de página; o botão novo não foi acionado no teste |

Entrada: o Chaveamento passou a dizer **Copiar link**; o TR Lab ganhou o botão roxo **🔒 Só o Professor tem a chave**. Chaveamento e VAR já tinham a retirada de aluno com volta liberada.

Pendente no TR Lab: escolha **Como você conduz** e **Liberar entrada** (pedem mudança na sala, não só na tela).

## TR Lab da sala: "Como você conduz" e "Liberar entrada" (29/12/2026)

- **Como você conduz**, na tela "Sessões da turma": só celular, só telão ou celular + telão. Fica guardado no aparelho. Em "só celular" e "só telão" o botão "Telão ↗" some. Em "só telão", os cartões dos alunos não mostram a mediana individual, porque a tela está projetada.
- **Liberar entrada**: a sala nasce em preparo. Quem tenta entrar recebe o aviso de sala em preparo, o telão mostra o mesmo aviso e "Liberar bloco" só aparece depois de liberar. Salas criadas antes desta mudança seguem abertas.
- Sem mudança nas regras do banco: o estado novo usa os mesmos documentos que só o professor grava.
- O teste da sala (`prisma/qa/test_tr_sala.py`) ganhou estes passos e passa sem achados.

## "Só telão" nos três VAR (29/12/2026)

"Como você conduz" passa a ter as mesmas três opções em todas as atividades de sala: só celular, só telão e celular + telão. Nos VAR, em "só telão" a sala nasce aberta e o link "Abrir telão" some, como em "só celular". Conferido no simulador do VAR do Coração: as três opções aparecem, o texto de ajuda muda e a sala nasce com a entrada aberta.


## Conferência de 29/12/2026 (tarde)

- **Chaveamento Muscular, fim do campeonato.** Campeonato levado até o fim no simulador (12 participantes, três equipes). Na tela final o botão Turma · relatórios abre os 12 cartões com a situação "Concluiu", acertos, respostas e colocação da equipe; CSV e imagem do relatório individual gerados.
- **TR Lab da sala.** O teste da sala (`prisma/qa/test_tr_sala.py`) passou a cobrir o botão Turma · relatórios (três cartões, CSV e imagem) e o modo Só telão (o botão do telão some e os quadros deixam de mostrar a mediana de cada aluno). O relatório mostrava "Bloco 0" no primeiro bloco: corrigido para "Bloco 1".
- **Turma ao vivo.** Os cartões eram redesenhados a cada dois segundos, e um toque podia se perder nesse instante. Agora só redesenham quando algo muda. Rótulos do relatório individual subiram para 12 px.
- **VAR, Só telão.** Conferido no código: o link "Abrir telão" não aparece em Só celular nem em Só telão; a sala só nasce fechada em Celular + telão.

Não conferido: aparelho real (iPhone), sala real e Firebase real.
