# PRISMA — Ciência · Arte · Tecnologia | Atividades Extras

## Salas e relatórios temporários

O PRISMA organiza os jogos em coleções próprias. Íon Race, Chaveamento Muscular, OSTEON, TR Lab e as três versões do VAR usam coleções `salas-…`. As Operações de Fisiologia usam `salas-op-…`. A lista docente segue em `config/mestres`. As rotas `jogos` e `salas` permanecem disponíveis para concluir sessões antigas.

No próximo acesso do responsável, o jogo apaga suas salas com mais de uma hora sem atividade e os registros das partidas correspondentes. Uma sessão conectada envia sinais periódicos. Se quiser guardar resultados, exporte os relatórios antes de sair. A verificação usa o próprio navegador e o Firestore, sem serviço agendado.


## TR Lab na Sala de Aula

Em **Sala de Aula → Excitabilidade e Sistema Muscular**, o [TR Lab](https://atividades-extras.drmarionascimento.com.br/fisiologia/tr-lab/?professor=1) permite configurar a coleta por blocos, acompanhar a turma e exportar relatórios individuais e coletivos. O [guia docente](prisma/README.md#tr-lab-e-atividades-de-fisiologia-na-sala-de-aula) descreve os convites por QR, a retomada e os relatórios. A sessão usa o Firebase de Atividades Extras. As cópias de Íon Race, Chaveamento Muscular, OSTEON, VAR do Coração e VAR do Fôlego têm recursos locais e continuam disponíveis nas respectivas unidades.

## Central docente — edição inicial

**[Abrir PRISMA](https://atividades-extras.drmarionascimento.com.br/prisma/)** · [Guia da implementação](prisma/README.md) · [Critérios de avaliação](prisma/QA-CRITERIOS.md)

A central integra os catálogos de Fisiologia (Educação Física e Fisioterapia) e Ética, com navegação espacial por uma sala artística, busca, favoritos, recentes e abertura das atividades em seus repositórios originais. O catálogo inicial tem **135 entradas** (inclui variações de curso, 16 laboratórios docentes e os recursos públicos/experimentais distinguidos pelo estado de publicação). O portal utiliza autenticação Google e verificação de autorização em `config/mestres` no Firebase existente. Não cria outro projeto nem altera regras de acesso dos jogos.

A [vitrine anterior](https://atividades-extras.drmarionascimento.com.br/entrada-anterior.html) e os 16 laboratórios em `fisiologia/` são preservados enquanto a conta docente real é homologada. Os comentários históricos abaixo sobre sete laboratórios descrevem o estado anterior, não o catálogo atual. A nova central não contém senha simples nem gabaritos. A senha antiga, já exposta historicamente, não é uma proteção confiável; recomenda-se migrar a vitrine após a validação real e preservar gabaritos exclusivamente em local privado. As permissões de sala e os direitos autorais não foram modificados.

**© Prof. Mário César Nascimento, PhD.**

---

# Atividades Extras

> **ÁREA DE CONDUÇÃO DOCENTE:** acesso Google para professores autorizados; alunos participam por código/QR de sala, sem login Google docente. **Não confundir com [Fisiologia em Fuga](https://github.com/DrMarioNascimento/fisiologia-em-fuga)**, cujo acesso é público sem Google para EF, Fisioterapia e Percursos de Fisiologia. Agentes de IA: ler [AGENTS.md](AGENTS.md) antes de alterar controles.


## Disponibilidade e novidades — 24 de outubro de 2026

**Atividades de turma, com participação por código**. Os sete laboratórios de Fisiologia usam o acesso compartilhado em `fisiologia/sala-firebase.js`: a criação de salas exige uma conta Google autorizada em `config/mestres`; equipes entram com o código fornecido pelo professor. A apresentação pública não libera a criação de salas para qualquer conta.

Os simuladores individuais públicos estão no [portal de Fisiologia](https://fisiologia.drmarionascimento.com.br/). Ética e Pesquisa continuam propostas neste repositório, sem novas pastas implementadas.

[Ver todos os recursos públicos](https://www.drmarionascimento.com.br/#acesso-publico). O acesso respeita [LICENSE.md](LICENSE.md).

## Contexto técnico — registro de 19 de outubro de 2026

As missões implementadas continuam em `fisiologia/`; Ética e Pesquisa são frentes propostas. Os sete laboratórios compartilham o acesso de sala em `fisiologia/sala-firebase.js`. A unidade endócrina adicionada à Fisiologia Interativa não implica que uma missão endócrina já exista aqui. O domínio oficial está em [CNAME](CNAME).

## Recursos educacionais

Este projeto integra os recursos educacionais do Prof. Mário César Nascimento, PhD. A apresentação é pública e a participação nas salas depende do convite do professor, conforme [LICENSE.md](LICENSE.md). Recursos de Fisiologia têm finalidade educacional e não substituem diagnóstico, prescrição nem orientação clínica individual.

Portal do autor: https://www.drmarionascimento.com.br/


## Registro anterior de manutenção — 10 de outubro de 2026

O repositório contém a entrada geral e as missões em `fisiologia/`. As frentes de Ética e Pesquisa indicadas na organização são propostas, não pastas já implementadas.

As atividades individuais usam páginas estáticas. As salas compartilhadas dependem de Firebase/Firestore e de suas regras de acesso. Publicar o HTML e publicar as regras são etapas diferentes; para verificar uma sala, confira entrada por QR, participação em dois aparelhos, encerramento e acesso aos resultados. Não há uma suíte automatizada de testes nem workflow de CI neste repositório nesta revisão.


**Estado em 7 de outubro de 2026.** Só a pasta `fisiologia/` está publicada. `etica/` e `pesquisa/` ainda não existem. Licença de uso educacional restrito, revisão nesta data: repositório público não é código aberto.

Missões complementares para as disciplinas do autor. Uma **pasta por disciplina**. A publicação é sempre a branch `main` (GitHub Pages).

**Entrar:** [atividades-extras.drmarionascimento.com.br](https://atividades-extras.drmarionascimento.com.br/)

```
Atividades-Extras/
  index.html              ← porta de todas as disciplinas
  README.md
  LICENSE.md
  fisiologia/             ← extras de Fisiologia (no ar)
    index.html
    Operacao-*.html
  etica/                  ← ainda não criada
  pesquisa/               ← ainda não criada
```

Não use uma branch com o nome da disciplina. Branch `Fisiologia` parece pasta no GitHub, mas o site lê a `main`.

## Fisiologia

Vitrine: [atividades-extras.drmarionascimento.com.br/fisiologia/](https://atividades-extras.drmarionascimento.com.br/fisiologia/)

| Laboratório | Arquivo de entrada | Versões avulsas |
|---|---|---|
| Operação Fisiologia Celular · Fase 1 (transporte e potenciais de membrana) | `Operacao-Fisiologia-Celular-Fase-1.html` | — |
| Operação Fisiologia Celular · Fase 2 (laboratório e fisiologia humana) | `Operacao-Fisiologia-Celular-Fase-2.html` | — |
| Operação Unidade Motora (sistema muscular) | `Operacao-Sistema-Muscular.html` | `Operacao-Unidade-Motora*.html` |
| Operação Matriz Óssea | `Operacao-Matriz-Ossea-Lab.html` | `Operacao-Matriz-Ossea*.html` |
| Operação Circuito Fechado | `Operacao-Circuito-Fechado-Lab.html` | `Operacao-Circuito-Fechado*.html` |
| Operação Alvéolo Seguro | `Operacao-Alveolo-Seguro-Lab.html` | `Operacao-Alveolo-Seguro*.html` |
| Operação Fick em Campo | `Operacao-Fick-em-Campo-Lab.html` | `Operacao-Fick-em-Campo*.html` |

As versões avulsas (`com-cronometro`, `sem-cronometro` e a versão simples) continuam na pasta para não quebrar links e QR antigos. `Operacao-Membrana-Sitiada*.html` é uma versão anterior, fora da vitrine. Missões novas desta matéria entram em `fisiologia/`. Outra disciplina = pasta nova no mesmo nível (`etica/`, `pesquisa/`…).

Relacionados: [Fisiologia Interativa](https://github.com/DrMarioNascimento/fisiologia-interativa), [Fisiologia em Fuga](https://github.com/DrMarioNascimento/fisiologia-em-fuga) e [Eita!](https://eita.dragongames.dev.br/) (quiz-batalha, em testes abertos).

## Salas com QR (Firebase)

Os sete laboratórios de `fisiologia/` abrem pela sala, no formato do Laboratório do Pesquisador (Learning-lab/delineamentos):

- **Início:** *Entrar na sala* (equipes) e *🔒 Módulo do Professor* (Google; a conta precisa estar em `config/mestres` → `emails`).
- **Professor:** *Criar sessão* abre o **Painel do Professor**: grade de cartões das equipes (emoji, nome, caso, cadeados) e o placar da partida — **cadeados abertos**, **cadeados fechados** e equipes que concluíram. *Código · QR* abre o modal com QR, link e *Encerrar sessão*; *Configurar* fixa caso e cronômetro para todas. Tocar num cartão mostra tentativas, quantas vezes o cadeado fechou e o último diagnóstico.
- **Equipes:** código (ou QR) → nome da equipe + emoji → laboratório. Sem conta: a entrada é anônima.

Arquivos: `fisiologia/sala-firebase.js` (salas), `fisiologia/qr.js` (QR gerado no próprio navegador), `firestore.rules`.
Projeto Firebase: `atividades-extras-e40b6`.

Gabaritos, senhas e anotações do professor **não entram neste repositório**: tudo que está aqui é público, inclusive pelo endereço do GitHub Pages.

Configuração única no console do Firebase:

1. Firestore Database → criar o banco.
2. Authentication → Sign-in method → ativar **Google** e **Anônimo**.
3. Authentication → Settings → Domínios autorizados → `atividades-extras.drmarionascimento.com.br` (e demais domínios efetivamente utilizados).
4. Firestore → criar o documento `config/mestres` com o campo `emails` (array) contendo o e-mail do professor.
5. Publicar as regras (republicar sempre que `firestore.rules` mudar): `npx firebase-tools deploy --only firestore:rules` (ou colar `firestore.rules` em Firestore → Regras).

## Autoria

**Autor e titular declarado:** Mário César Nascimento, PhD.

## Licença e uso

Este repositório é disponibilizado para uso educacional e demonstração não comercial. A publicação no GitHub não autoriza copiar, adaptar, redistribuir, republicar, hospedar em outro endereço ou explorar comercialmente o código, as atividades ou os materiais. Consulte [LICENSE.md](LICENSE.md). Revisão documental desta nota: 7 de outubro de 2026.

## VAR em sala · Fisiologia

No PRISMA, em Educação Física e Fisioterapia, selecione Sistema muscular para [VAR do Músculo](https://atividades-extras.drmarionascimento.com.br/fisiologia/var-musculo/), Sistema cardiovascular para [VAR do Coração](https://atividades-extras.drmarionascimento.com.br/fisiologia/var-coracao/) ou Sistema respiratório para [VAR do Fôlego](https://atividades-extras.drmarionascimento.com.br/fisiologia/var-folego/).

A conta Google docente autorizada em `config/mestres` cria e retoma salas em coleções separadas por jogo no Firebase de Atividades Extras. Alunos usam o convite por QR ou código, apelido e figurinha. Os 40 emojis são exclusivos até o 40º ingresso. Mantenha o painel aberto até a entrega das reflexões. Projete somente o telão. O CSV contém respostas privadas.

Os jogos compartilham `fisiologia/var/` e usam a fonte e o gerador de QR locais de `fisiologia/ion-race/`, com licenças nessa pasta. Para repetir a bateria de motor, execute `node fisiologia/var/verificar.mjs` na raiz.
