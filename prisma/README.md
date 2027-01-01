# PRISMA — Ciência · Arte · Tecnologia

**© Prof. Mário César Nascimento, PhD**

Central docente e instalação artística digital — v1.6.2, edição revisada de navegação espacial em 2.5D. A imagem autoral foi iterada com o professor. A câmera aproxima um recorte da composição e revela o catálogo correspondente; não é uma malha 3D, nem RA já funcional. 

## Função de cada elemento

- Computador: catálogo completo. Escolher Educação Física, Fisioterapia ou Ética; assuntos na ordem do curso, sem números.
- Livros: Educação Física e Fisioterapia.
- Célula e microscópio: Fisiologia celular (a objetiva é um portal visual).
- Coração: sistema cardiovascular.
- Pulmões: sistema respiratório.
- Balança: Ética.
- Prisma: atividades integrativas; astrolábio: ferramentas transversais.
- Cronógrafo central na parede, entre janela e estante: O Cofre (acesso protegido original, Learning-lab).
- Ampulheta: DERIVA Fisiológico, caravana; o estado experimental/solo é preservado.
- Barco colorido (referência original DERIVA Ética): versões Solo e Tripulação.
- Café e cortina: somente atmosfera visual, sem função fictícia.

Todos os pontos sobre a obra são clicáveis, inclusive no celular vertical. Em retrato, **Aproximar sala** amplia o cenário e permite deslizamento horizontal; **Acessos da sala** mantém botões amplos organizados por área. Teclado navega por todos os controles. Movimentos respeitam a preferência por redução de animação. Tela cheia usa API quando disponível e modo visual imersivo como alternativa; não remove barras de sistema quando o navegador não oferece suporte.

## Composição visual v1.1

Janela à esquerda, mar verde-esmeralda e céu azul, relógio-cofre ampliado na parede central e estante mais compacta à direita. A mesa preserva a perspectiva e abriga astrolábio armilar, café, prisma, monitor, pulmões e microscópio em posições separadas. A biblioteca temática contém 18 volumes ilustrativos: 9 de Fisiologia, 3 de Ética, 2 de Filosofia, 2 de Game Design, 1 de Psicologia Comportamental e 1 de Teoria dos Jogos. Não são links para edições de livros. A imagem anterior fica preservada em `assets/sala-prisma.webp`; a nova composição produzida com geração de imagem está em `assets/sala-prisma-v1.1.webp`. Os treze hotspots e suas aproximações foram reposicionados; funções do catálogo e autenticação permanecem inalteradas.

## Composição visual v1.2

Monitor discretamente ampliado. Livros claros com títulos horizontais, volumes inclinados e diferentes alturas, preservando a tríade vertical de Ética. A biblioteca representada mantém Fisiologia 1 e 2, Ética, Bioética, Deontologia, Filosofia, Game Design, Psicologia Comportamental e Teoria dos Jogos. O cronógrafo é a geometria SVG original do Acervo — O Cofre v1.2 (arquivo do autor `Acervo_Cofre_1_2_Completo.zip`, `assets/cofre-modelo.html`), extraída para `cofre-visual.js`: quatro aros, 41 engrenagens, manivela, escalas, cristal, gradientes e ponteiros de hora local. A sala usa apenas o componente visual, com estado de demonstração; o clique mantém a entrada protegida do Cofre. Nenhum dado, autenticação, credencial ou lógica de seleção do acervo privado foi copiado. A imagem de fundo `assets/sala-prisma-v1.2.webp` deixa a parede livre para o SVG. Os 13 portais e a versão anterior foram preservados.

## Composição visual v1.3

Refinamento localizado: balança dourada de dois pratos nivelados e sem aro externo, preservada na divisão de Ética; ampulheta de vidro curvo e areia ocre deslocada para o centro da última prateleira, entre as pilhas horizontais; o livro verde inclinado trocou de lugar e agora se inclina à esquerda, na extremidade direita. Imagem `assets/sala-prisma-v1.3.webp`; área clicável do DERIVA Fisiológico relocada, área da balança ajustada. Acervo/Cofre original, catálogo, autenticação, funções e imagens anteriores preservados.

## Composição visual v1.4

O livro verde da extremidade direita repousa diretamente na pilha adjacente, com inclinação natural. O monitor usa quatro painéis de marca ilustrados por arquivos originais do professor, em uma camada HTML/CSS escalável, no lugar dos ícones genéricos. As imagens são cópias dos ativos publicados (não recriações por IA):

- `assets/monitor/fisiologia.jpg`: `DrMarioNascimento/fisiologia-interativa/assets/social/fisiologia-interativa-social-20261104.jpg` — figura fisiológica, recorte visual pelo CSS.
- `assets/monitor/etica.jpg`: `DrMarioNascimento/Etica/assets/social/etica-interativa-social-20261104.jpg` — bússola das escolhas, recorte visual pelo CSS.
- `assets/monitor/dragon.webp`: `DrMarioNascimento/Dragon/brand/dragon-busto.webp` — avatar original.
- `assets/monitor/mosaico.webp`: `DrMarioNascimento/mosaico-sala/assets/mosaico.webp` — peças coloridas originais, representativas do Universo Mosaico.

A tela é ilustração da central docente, não quatro novos botões: o monitor inteiro continua abrindo o mesmo catálogo protegido. O retrato do portal do computador usa a mesma composição. O fundo `assets/sala-prisma-v1.4.webp` preserva a geometria e deixa a tela vazia para a camada real, assim como o relógio-cofre usa seu SVG original. As versões anteriores, 13 portais e autenticação foram preservados.

## Interface e revisão visual v1.5

Cofre: os quatro rótulos ativos mantêm o formato, geometria e seleção original, mas o realce agora é um contorno discreto e fundo opaco escuro com letras claras, sem filtro de desfoque no texto. O brilho continua nos LEDs, não nos caracteres. O relógio original, quatro aros, 41 engrenagens e ponteiros permanecem intactos.

Tela cheia: ícone de quatro cantos de entrada e saída e pedido nativo equivalente ao `Etica/dilema-bonde-mobile/index.html` (Fullscreen API e prefixo WebKit), com adaptação de foco imediato do `fisiologia-interativa/biofeedback-respiratorio-smartphone.html` (prefixos, eventos, Escape, estado e fallback visual). O modo imersivo maximiza a área da cena, oculta a barra do aplicativo e mantém visível o comando para sair. Há o mesmo botão nas janelas do catálogo. No navegador iOS, barras do sistema podem permanecer se Fullscreen API for indisponível. Em retrato, a tela cheia aproxima o cenário com deslizamento horizontal, mantendo todos os acessos; o botão “Ver sala inteira” restaura a vista global. No modo normal, o clique direto também funciona, com opção de aproximação e lista acessível.

Paleta: fisiologia celular em verde-água, cardiovascular em coral, respiratório em azul, muscular/nervoso em violeta, osteoarticular em areia, ética em violetas e tons âmbar, ferramentas e integração em dourado/ardósia. Os grupos por área, cabeçalhos de assunto, filtros e cartões usam gradientes, bordas e sombras 3D, preservando os nomes, ordem das disciplinas e acesso protegido. Nenhuma alteração em catálogo, Firebase ou jogos. A arte de fundo v1.4 permanece enquanto se avalia o ajuste da altura da mesa.

## Revisão de tela cheia v1.6.1

A aproximação horizontal permanece um comando independente (“Aproximar sala” / “Ver sala inteira”). A tela cheia não ativa nem desativa essa aproximação; o enquadramento escolhido é preservado na entrada e na saída. O modo focado ajusta a sala proporcionalmente à área útil, com o botão de saída e os acessos fora da arte, respeitando as áreas seguras do dispositivo. Em retrato, a obra ocupa toda a largura útil e os controles ficam imediatamente abaixo; em desktop e paisagem, os acessos compartilham a faixa superior com o botão de saída, maximizando a altura da obra. A imagem, os pontos clicáveis, a paleta, o catálogo e a autenticação seguem inalterados. No iPhone, a disponibilidade da tela cheia nativa depende do navegador; o fallback visual continua disponível.

## Revisão de tela cheia v1.6.2

Em paisagem, os comandos “Sair da tela cheia” e “Acessos da sala” ocupam uma coluna compacta à direita; a área reservada acima da imagem foi eliminada. A arte mantém sua proporção (1673 × 940), fica contida na área útil restante e cresce até a maior dimensão possível, sem recorte, alteração de escala relativa dos objetos ou sobreposição de controles. Em retrato, o enquadramento v1.6.1 permanece: toda a largura disponível e comandos abaixo da sala; a aproximação continua independente. A versão de fundo, as sobreposições originais, os 13 acessos, o catálogo e a autenticação não foram modificados. A suíte de validação contempla a ausência de interseção entre imagem e comandos nos dois eixos, proporção, área útil, rotação e acesso aos portais.

## Catálogo e status

As entradas provêm das páginas e catálogos dos repositórios Atividades-Extras, Fisiologia Interativa (EF/Fisioterapia), Ética, Lab-RA e os projetos relacionados. As duas sequências de curso foram extraídas de `inicio/dados-ef.js` e `inicio/dados-fi.js`. Atividades com caminhos separados por curso mantêm os links/identificadores. Simuladores são uma categoria opcional. Publicado significa **documentado no catálogo atual**, não certificação de utilização presencial. Em teste, em desenvolvimento e arquivados têm filtros separados; Sistemas em Corrida não tem botão de execução enquanto não houver destino validado. O catálogo usa URL e estado explícitos; não replica jogos, não altera regras dos respectivos projetos.

Favoritos e recentes usam armazenamento local por UID, sem guardar e-mails ou dados de alunos. Abertura de jogos mantém as autorizações próprias. Metadados e links públicos não constituem controle de acesso; não armazenar gabaritos, dados sensíveis ou credenciais no catálogo.

## Autenticação

Projeto Firebase existente `atividades-extras-e40b6`, mesmo app nomeado dos laboratórios. Firebase Auth Google, e-mail verificado, fim do acesso quando não autenticado e autorização consultada no servidor em `config/mestres`. Falha de rede ou lista inacessível mantém catálogo docente bloqueado. Não há senha local nem bypass de teste na implantação. O módulo original dos jogos e regras Firestore permanecem intactos. A leitura de `config/mestres` já é permitida nas regras existentes a contas autenticadas; não modificamos a regra ou o banco. A validação de uma conta real e as regras efetivamente publicadas no console precisam de conferência antes de remover a vitrine antiga. 

## Atualização de catálogo

Validar cada novo destino no respectivo repositório/site; escolher curso(s), assunto, tipo, estado, descrição e modo. IDs devem ser estáveis para favoritos e recentes. Os protótipos só migram para Publicados após revisão de sua situação. Não alterar identificadores já utilizados ou inventar caminhos de professor.

## RA futura

A separação entre composição, coordenadas semânticas (objetos) e catálogo JSON permite substituir a sala 2.5D por geometria GLB e âncoras de RA posteriormente. Ainda não há exportação GLB, WebXR, Quick Look, movimento verdadeiro da cortina/água, nem entrada AR. A versão 1 evita anunciar recursos inexistentes.

## Verificação e reversão

A suíte `qa/test_browser.py` é executada em navegador Chromium com adaptador de autenticação interceptado **somente na infraestrutura de testes**; não simula conexão real nem mede satisfação de pessoas. O workflow fornece notas e capturas por sessão; os resultados ficam no artefato GitHub Actions. Testar autorização real, publicação e Safari/iPhone físico separadamente. 

O endereço antigo `/fisiologia/` segue preservado. O PRISMA é adicionado em `/prisma/`; uma entrada no portal geral pode ser desfeita revertendo o commit sem alterar qualquer jogo ou conteúdo. Caso o login real falhe, mantenha a página antiga e corrija antes da migração definitiva.


## VAR em sala · Fisiologia

No PRISMA, em Educação Física e Fisioterapia, selecione Sistema muscular para [VAR do Músculo](https://atividades-extras.drmarionascimento.com.br/fisiologia/var-musculo/), Sistema cardiovascular para [VAR do Coração](https://atividades-extras.drmarionascimento.com.br/fisiologia/var-coracao/) ou Sistema respiratório para [VAR do Fôlego](https://atividades-extras.drmarionascimento.com.br/fisiologia/var-folego/).

A conta Google docente autorizada em `config/mestres` cria e retoma salas em coleções separadas por jogo no Firebase de Atividades Extras. Alunos usam o convite por QR ou código, apelido e figurinha. Os 40 emojis são exclusivos até o 40º ingresso. Mantenha o painel aberto até a entrega das reflexões. Projete somente o telão. O CSV contém respostas privadas.

Os jogos compartilham `fisiologia/var/` e usam a fonte e o gerador de QR locais de `fisiologia/ion-race/`, com licenças nessa pasta. Para repetir a bateria de motor, execute `node fisiologia/var/verificar.mjs` na raiz.

## TR Lab e atividades de Fisiologia na Sala de Aula

O livro **Sala de Aula** abre as atividades em grupo, separadas por assunto. Os links abaixo usam as cópias independentes deste repositório.

| Unidade | Assunto | Acessos |
| --- | --- | --- |
| 1 | Fisiologia celular | [Íon Race](../fisiologia/ion-race/) |
| 2 | Excitabilidade e Sistema Muscular | [Chaveamento Muscular](../fisiologia/chaveamento-muscular/), [VAR do Músculo](../fisiologia/var-musculo/) e [TR Lab](../fisiologia/tr-lab/) |
| 3 | Sistema Osteoarticular | [OSTEON](../fisiologia/construa-o-osso/) |
| 4 | Sistema cardiovascular | [VAR do Coração](../fisiologia/var-coracao/) |
| 5 | Sistema respiratório | [VAR do Fôlego](../fisiologia/var-folego/) |

### Como conduzir o TR Lab

1. Entre no Prisma com sua conta docente. Selecione **Sala de Aula → Excitabilidade e Sistema Muscular → TR Lab**. A atividade reaproveita a conta docente do Prisma.
2. Selecione **Configurar nova sessão**. Escolha tarefa, modalidades, apresentação, protocolo e forma de resposta. Para comparar estudantes com o mesmo número de tentativas, escolha **Fixo**. Em testes auditivos, use fones. A vibração exige suporte do aparelho e confirmação do participante.
3. Compartilhe o código de cinco caracteres, o link ou o QR. Se houver um projetor, use **Telão**. Mantenha o painel individual na sua tela. Cada participante entra pelo próprio navegador com apelido e símbolo.
4. Acompanhe o treino. Selecione **Liberar bloco** para iniciar a coleta. A rede comunica a autorização e cada celular apresenta os estímulos e mede os intervalos localmente. Quem termina o treino após a liberação pode iniciar em seguida. **Pausar** e **Retomar** dependem da conexão de cada aluno.
5. Confira os recibos antes de avançar ou encerrar. O painel precisa ficar aberto para processar as entregas. Em caso de queda, reabra a sessão e peça ao aluno que volte pelo mesmo navegador. Uma tentativa em curso não é recuperada se a página for fechada. Blocos finalizados aguardam o recibo em uma fila local, quando o armazenamento está disponível.
6. Toque no card de um participante para examinar cada bloco ou o conjunto. Use **Relatórios** para imprimir ou salvar o PDF coletivo e baixar a planilha Excel com resumo, condições, comparações, participantes e tentativas. Os treinos são identificados e ficam fora dos cálculos principais. O arquivo contém informações individuais e deve ficar com o professor.
7. Após **Encerrar**, os resultados já recebidos permanecem disponíveis ao docente que criou a sala. Guarde o código para consultar em outro aparelho. O histórico local guarda até 60 códigos por conta. Encerrar não apaga os dados do Firestore.

O telão recebe contagens e, após todos entregarem o bloco, a mediana das medianas individuais quando há pelo menos três resultados completos com TR válido. A medição inclui latências do próprio dispositivo. Use-a para discussão didática e considere as diferenças entre aparelhos, modalidades e formas de resposta.

### Integração e verificação

A sessão usa o projeto de Atividades Extras e o contrato de jogos do Firestore. O professor cria e conduz a sala. Os participantes usam autenticação anônima. Os pedidos seguem para `jogos/{codigo}/pedidos`, os recibos para `visoes`, os registros individuais para `kv` e a projeção para `pub/tr`. O leitor do QR usa o navegador do aluno. A geração do QR ocorre no próprio aplicativo. O modo solo do Lab RA continua separado.

O teste `python prisma/qa/test_tr_lab.py` usa Playwright e Chromium com relógio virtual. A bateria `prisma/qa/test_browser.py` verifica a distribuição das seis entradas, a separação do solo e o destino do botão docente. O ensaio local com os emuladores de Auth e Firestore cobriu 35 participantes, dois blocos, reenvio, reconexão, acesso negado entre participantes e reabertura. Essa simulação usa as regras do repositório. A configuração ativa, o consumo real de cotas e os tempos físicos dos dispositivos exigem verificação em campo.



### TR Lab da sala: ajuste de 27/12/2026

Verificação técnica C2 do guia de escalas aplicada ao TR Lab individual (LAB-RA, v0.1.3) e trazida para cá no que cabe.

- **Trazido:** no relatório do aluno (`fisiologia/tr-lab/motor/`), abas com 44 px e letra de 12 px (nomes longos quebram em duas linhas) e nenhum texto abaixo de 12 px. Na entrada, o link "Voltar ao Prisma" passou de 42 para 44 px de altura.
- **Não cabe aqui:** o aviso de "sessão ainda não salva". Na sala o aluno não salva nada no aparelho: o resultado vai para a sala do professor.
- **Conferido:** `prisma/qa/test_tr_lab.py` aprovado depois do ajuste (motor com sala sintética, relógio virtual); entrada e tela de código medidas em 320×568 e 390×844, sem rolagem lateral, sem letra abaixo de 12 px e sem controle abaixo de 44 px.
- **Relatório do professor (turma):** montado com uma turma sintética de 32 alunos e dois blocos, em 390×844, 320×568 e 1366×768. Sem rolagem lateral e sem botão abaixo de 44 px. No celular, três rótulos tinham 11,4 a 11,7 px (título pequeno do topo, legenda dos cartões e nome das colunas em cada aluno); passaram para 12 px. No computador só o título pequeno estava abaixo.
- **Percurso inteiro com sala sintética** (`prisma/qa/test_tr_sala.py`): professor no celular e no computador, telão e três alunos (390, 320 e 430 px) em abas do mesmo navegador de teste, com a rede trocada por `prisma/qa/tr_rede_sintetica.js` (sem Firebase e sem conta Google). Cria a sessão, recebe os alunos, treino, libera o bloco, coleta, relatório da turma e encerramento. 38 telas medidas: sem rolagem lateral, sem letra abaixo de 12 px, sem controle abaixo de 44 px, nenhum erro de página.
- **Corrigido a partir desse percurso e de uma entrada real como aluno:** grade de símbolos no padrão das salas (40, a mesma do Íon Race, sem o sapo; antes eram 12, com o sapo); caixinhas de confirmação da preparação com 44 px de altura (tinham 26); letras de 9 a 11 px na preparação e na configuração (subtítulo da marca, "Bloco 1 de 1", rodapé, etiquetas e textos dos cartões de tarefa) passaram para 12 px.
- **Continua sem conferir:** login docente e regras do Firestore com sala real, QR lido por câmera, botão "Abrir telão" em outra janela, impressão e Excel do relatório, som, vibração e aparelho físico. O navegador do aplicativo Claude não conclui o login com Google desta página (a aba do login esconde a da sala).


### Operação Unidade Motora (`fisiologia/Operacao-Sistema-Muscular.html`): contas revistas em 27/12/2026

Usada em sala; o professor apontou que os controles e os números não estavam bons. O que estava errado e o que mudou:

| Antes | Agora |
|---|---|
| A força não aparecia enquanto o aluno mexia; só depois de testar, e errar encerrava a missão | "Força agora: 62% da máxima · alvo 65% ± 3" ao vivo, com barra por tipo de fibra e a faixa do alvo |
| Força em "unid." (0,4·I + 0,7·IIa + 1,3·IIx, até 240), alvo de 35 a 85 | Força em % da força máxima do músculo: tipo I entrega 20%, IIa 30%, IIx 50% (mesma proporção de antes, somando 100) |
| Princípio do tamanho: só barrava IIx acima de 25% com I abaixo de 25%. Passava com 25/0/42, por exemplo | Ordem de entrada I → IIa → IIx: o grupo de limiar mais alto só entra com o anterior em 80% ou mais e nunca fica mais recrutado que ele. Nos casos B e C, as IIx não podem entrar |
| Controle de 1 em 1%, bolinha pequena | Passo de 5%, bolinha de 32 px, faixa de toque de 44 px |
| Fase 2: bastava passar de 38 Hz (28 Hz nos casos de inclusão, "fibras de inclusão fundem em frequência menor"); 60 Hz sempre passava | A frequência de fusão depende da fibra mais rápida recrutada: tétano completo em 20 Hz (I), 30 Hz (IIa) e 40 Hz (IIx). Passa do tétano completo até 15 Hz acima; além disso é barrado (a força quase não sobe e o gasto de ATP aumenta) |
| Traçado desenhado com senos, sem relação com a conta | Traçado pela soma dos abalos, com índice de fusão e força na tela |
| Começar outro caso deixava "Cadeado Aberto" do caso anterior | Os cadeados voltam a fechado |

Modelo e simplificações estão no topo de `fisiologia/operacao-sistema-muscular.js`: três grupos de fibras no lugar de centenas de unidades motoras, uma só frequência para todas, abalo em forma g(t) = (t/τ)·e^(1−t/τ) com τ de 78, 52 e 39 ms. Referências para a ordem de grandeza: recrutamento ordenado (Henneman, 1957) e, no vasto lateral, recrutamento até cerca de 85% da força máxima com disparo máximo de 37 a 50 por segundo (De Luca e Hostage, J Neurophysiol 2010); unidades lentas humanas chegam à força máxima por volta de 33 Hz (Macefield, Fuglevand e Bigland-Ritchie; J Physiol 2000). Os números do jogo são didáticos, não medidas.

Conferido por `prisma/qa/test_operacao_muscular.py` em 390 e 320 px: os seis casos concluem com a resposta certa; só fibras rápidas, IIx antes das IIa, IIx num caso que não as admite, força fora do alvo, frequência baixa e frequência alta demais são barrados. Por enumeração, de 268 a 1.145 combinações dão a força certa em cada caso e só 4 a 40 respeitam a ordem. A camada da sala (cronômetro, cadeado da turma) foi trocada por funções vazias no teste.


### Verificação geral dos jogos de sala (27/12/2026)

Ciclo de medir, corrigir e medir de novo em todos os jogos de sala, pelo simulador de aula de cada um (telão, painel do professor e turma de robôs), com `prisma/qa/test_salas_sim.py`. O que se mede em cada tela: rolagem lateral, letra abaixo de 12 px, controle abaixo de 44 px e erro de página. Quem mediu também corrigiu. Não houve pessoas, sala real nem aparelho físico.

| Jogo | Percurso no teste | O que puxava para baixo | Correção | Depois |
|---|---|---|---|---|
| Íon Race | Partida inteira (8 rodadas, 12 robôs), 447 telas | Nada | Só a assinatura do rodapé, de 11,5 para 12 px | Sem achados |
| VAR do Coração, do Fôlego e do Músculo | Partida inteira (2 lances, 14 robôs), 228 a 237 telas cada | Botão PRISMA com 36 px; rodapé com 11,5 px | Botão com 44 px; rodapé com 12 px | Sem achados |
| Chaveamento Muscular | Começo do campeonato (dura até 25 min), 147 telas | Botão "PRISMA × MUSCULAR" com 30 px; 13 tamanhos de letra entre 9,9 e 11,8 px (placar, etiquetas, rodapé) | Botão com 44 px; letras em 12 px | Sem achados |
| OSTEON | Até a quinta de 5 missões, 471 telas | 42 tamanhos de letra entre 9,6 e 11,7 px; "Voltar ao PRISMA" com 15 a 33 px; abas recolhíveis com 19 a 37 px; "Ver osso", "Expulsar da sala", tela cheia e "Sair" abaixo de 44 px | Letras em 12 px; botões, seletores e abas recolhíveis com 44 px | Sem achados |
| 16 Operações Lab (as do simulador das Operações) | Entrada da turma e começo da missão, 71 telas cada | Três rótulos da camada de sala entre 9,5 e 11 px; link "← Operações de sala" com 15 px; símbolos da entrada com 40 px | Rótulos em 12 px; link e símbolos com 44 e 46 px | Sem achados nas 16 |
| 6 Operações antigas (escape) | Só a primeira tela, em 390 e 320 px | Alvéolo Seguro com 35 tamanhos entre 8 e 11 px; campos com 38 px; link de voltar com 15 a 20 px | Letras em 12 px; campos, botões e link com 44 px | Sem achados na primeira tela |
| TR Lab da sala | Percurso inteiro com sala sintética (seção acima) | Ver seção acima | Ver seção acima | Sem achados |

Limites desta verificação: é a parte técnica (ficha C2 do guia de escalas: tela, toque, leitura, fluxo sem erro). A jogabilidade por jogador (C1) e a régua de produção (D) pedem pessoas jogando e não foram aplicadas. No Chaveamento, no OSTEON e nas Operações o teste não chega ao fim da partida. Os robôs do simulador não erram como aluno. Login docente, Firebase, QR, som e aparelho físico ficaram de fora.

## TR Lab da sala: aparelho sem vibração não barra o aluno (27/12/2026)

O iPhone não oferece vibração pelo navegador (Safari, Chrome e os demais usam o mesmo motor). Antes, o aluno com iPhone caía em "Confira o aparelho" e ficava travado.

Agora:

- Bloco que usa só a vibração: o aluno fica de fora desse bloco, com aviso na tela, e volta no bloco seguinte. No painel do professor aparece "Sem vibração no aparelho" e ele não conta como entrega pendente.
- Bloco que mistura estímulos (combinada ou alternada): o aluno faz o bloco com os outros estímulos. O título do bloco na entrega fica com "sem vibração neste aparelho".
- Aparelho que tem a função mas não vibrou no teste: botão "Não vibrou: seguir sem a vibração" na preparação.

Atenção na leitura dos dados: no bloco misto, a entrega de quem fez sem vibração não tem os ensaios vibrotáteis. Não compare a mediana desse aluno com a de quem fez com os dois estímulos.

Arquivos: `fisiologia/tr-lab/motor/sala.js`, `motor/app.js`, `sala.js`, `network.js`. Teste: `prisma/qa/test_tr_sem_vibracao.py` (sala sintética, sem Firebase). Não testado em iPhone de verdade nem em sala real.
