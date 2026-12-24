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

A conta Google docente autorizada em `config/mestres` cria e retoma salas na coleção `jogos` do Firebase de Atividades Extras. Alunos usam o convite por QR ou código, apelido e figurinha. Os 40 emojis são exclusivos até o 40º ingresso. Mantenha o painel aberto até a entrega das reflexões. Projete somente o telão. O CSV contém respostas privadas.

Os jogos compartilham `fisiologia/var/` e usam a fonte e o gerador de QR locais de `fisiologia/ion-race/`, com licenças nessa pasta. Para repetir a bateria de motor, execute `node fisiologia/var/verificar.mjs` na raiz.
