# PRISMA — Ciência · Arte · Tecnologia

**© Prof. Mário César Nascimento, PhD**

Central docente e instalação artística digital — v1.1, edição revisada de navegação espacial em 2.5D. A imagem autoral foi iterada com o professor. A câmera aproxima um recorte da composição e revela o catálogo correspondente; não é uma malha 3D, nem RA já funcional. 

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

Em celular vertical, o botão **Acessos da sala** garante alvos amplos; em telas maiores os pontos sobre a obra são clicáveis. Teclado navega por todos os controles. Movimentos respeitam a preferência por redução de animação. Tela cheia usa API quando disponível e modo visual imersivo como alternativa; não remove barras de sistema quando o navegador não oferece suporte.

## Composição visual v1.1

Janela à esquerda, mar verde-esmeralda e céu azul, relógio-cofre ampliado na parede central e estante mais compacta à direita. A mesa preserva a perspectiva e abriga astrolábio armilar, café, prisma, monitor, pulmões e microscópio em posições separadas. A biblioteca temática contém 18 volumes ilustrativos: 9 de Fisiologia, 3 de Ética, 2 de Filosofia, 2 de Game Design, 1 de Psicologia Comportamental e 1 de Teoria dos Jogos. Não são links para edições de livros. A imagem anterior fica preservada em `assets/sala-prisma.webp`; a nova composição produzida com geração de imagem está em `assets/sala-prisma-v1.1.webp`. Os treze hotspots e suas aproximações foram reposicionados; funções do catálogo e autenticação permanecem inalteradas.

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

