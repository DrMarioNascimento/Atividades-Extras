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
