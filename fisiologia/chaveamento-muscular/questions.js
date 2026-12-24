/**
 * Chaveamento Muscular — banco autoral revisado em 13/12/2026; enunciados de reconhecimento contextualizados em 20/12/2026.
 * Respostas e distratores usam índices originais; o motor embaralha a exibição.
 * Dados numéricos dos enunciados são exemplos didáticos, não medidas clínicas.
 */
export const SOURCES = {
  nmj: { titulo: 'Katz e Miledi (1967) — The timing of calcium action during neuromuscular transmission', url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC1396115/' },
  sliding: { titulo: 'Huxley e Niedergerke (1954) — Structural changes in muscle during contraction', url: 'https://doi.org/10.1038/173971a0' },
  troponin: { titulo: 'Ebashi, Ebashi e Kodama (1967) — Troponin as the Ca++-receptive protein', url: 'https://pubmed.ncbi.nlm.nih.gov/6073169/' },
  atp: { titulo: 'Lymn e Taylor (1971) — Mechanism of ATP hydrolysis by actomyosin', url: 'https://pubmed.ncbi.nlm.nih.gov/4258719/' },
  length: { titulo: 'Gordon, Huxley e Julian (1966) — Isometric tension and sarcomere length', url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC1357553/' },
  isometric: { titulo: 'Ito e colaboradores (1998) — Nonisometric behavior of fascicles during isometric contractions', url: 'https://pubmed.ncbi.nlm.nih.gov/9760310/' },
  calciumPump: { titulo: 'Hasselbach e Makinose (1961) — ATP-dependent calcium pump of muscle', url: 'https://pubmed.ncbi.nlm.nih.gov/13712164/' },
  excitability: { titulo: 'Hodgkin e Huxley (1952) — Membrane current, conduction and excitation in nerve', url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC1392413/' },
  recruitment: { titulo: 'Henneman (1957) — Relation between size of neurons and susceptibility to discharge', url: 'https://pubmed.ncbi.nlm.nih.gov/13495469/' },
  timing: { titulo: 'Estudo experimental — Device latencies in smartphone cognitive testing', url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC9918597/' }
};

export const QUESTIONS = [
  {
    id: 'rec-01', topic: 'Junção neuromuscular', kind: 'recognize',
    prompt: 'Na academia, um aluno fecha o punho com força. Qual mensageiro químico atravessa a junção entre o motoneurônio e a fibra muscular esquelética?',
    options: ['Dopamina', 'Acetilcolina', 'Noradrenalina', 'GABA'], correct: 1,
    explanation: 'A acetilcolina (ACh) é liberada pelo terminal motor e ativa receptores nicotínicos na placa motora.',
    distractors: ['Dopamina participa de outros circuitos; não é o transmissor dessa junção.', 'ACh é o neurotransmissor da junção neuromuscular esquelética.', 'Noradrenalina é importante em outras conexões, mas não substitui a ACh nessa junção.', 'GABA é importante em circuitos inibitórios; não é o transmissor dessa placa motora.'], sourceIds: ['nmj']
  },
  {
    id: 'rec-02', topic: 'Junção neuromuscular', kind: 'recognize',
    prompt: 'Na largada, o comando do atleta passa do nervo para o músculo. Em qual local a entrada de Ca²⁺ provoca a liberação de ACh?',
    options: ['No citosol muscular, a partir do retículo', 'Nos túbulos T, após a contração', 'Na troponina, antes de passar à fenda', 'No terminal do motoneurônio'], correct: 3,
    explanation: 'A despolarização abre canais de Ca²⁺ do terminal pré-sináptico. A entrada de Ca²⁺ favorece a exocitose das vesículas.',
    distractors: ['O Ca²⁺ que regula os filamentos atua depois, em outra etapa.', 'A ativação dos túbulos T é uma etapa posterior à transmissão sináptica.', 'Troponina não libera ACh nem fornece Ca²⁺ à fenda sináptica.', 'A entrada ocorre no terminal motor, antes da liberação de ACh.'], sourceIds: ['nmj']
  },
  {
    id: 'rec-03', topic: 'Sarcômero', kind: 'recognize',
    prompt: 'Ao observar ao microscópio o músculo de um velocista, você percorre uma faixa contrátil de um disco Z até o disco Z seguinte. Que estrutura é essa?',
    options: ['Sarcômero', 'Fascículo', 'Fibra muscular inteira', 'Tendão'], correct: 0,
    explanation: 'O sarcômero é delimitado pelos discos Z. Vários sarcômeros em série formam cada miofibrila.',
    distractors: ['Os discos Z delimitam um sarcômero.', 'Um fascículo reúne várias fibras, em uma escala maior.', 'Uma fibra contém muitas miofibrilas e muitos sarcômeros.', 'O tendão transmite força; não é uma unidade contrátil entre discos Z.'], sourceIds: ['sliding']
  },
  {
    id: 'rec-04', topic: 'Acoplamento e cálcio', kind: 'recognize',
    prompt: 'No início de um arranque de 100 m, o Ca²⁺ sobe no citosol da fibra. A qual proteína reguladora do filamento fino ele se liga para liberar os sítios da actina?',
    options: ['Tropomiosina', 'Miosina', 'Troponina C', 'Actina'], correct: 2,
    explanation: 'A ligação à troponina C modifica o complexo regulador e a posição da tropomiosina, permitindo maior interação actina–miosina.',
    distractors: ['A tropomiosina muda de posição, mas o sensor de Ca²⁺ perguntado é a troponina C.', 'No músculo esquelético, o alvo regulador perguntado é a troponina C.', 'Ca²⁺ liga-se à troponina C e favorece a ativação do filamento fino.', 'A actina contém os sítios de interação; o sensor regulador de Ca²⁺ é a troponina C.'], sourceIds: ['troponin']
  },
  {
    id: 'rec-05', topic: 'Sarcômero', kind: 'recognize',
    prompt: 'Num corte de músculo ao microscópio, uma faixa escura tem o mesmo comprimento dos filamentos grossos de miosina. Que faixa é essa?',
    options: ['Banda I', 'Banda A', 'Disco Z', 'Somente a zona H'], correct: 1,
    explanation: 'A banda A corresponde à extensão dos filamentos grossos. A zona H é apenas sua região central sem sobreposição de filamentos finos.',
    distractors: ['A banda I contém filamentos finos sem sobreposição com os grossos.', 'A banda A acompanha o comprimento total dos filamentos grossos.', 'O disco Z delimita o sarcômero; não acompanha toda a miosina.', 'A zona H é uma parte da banda A, não toda a extensão dos filamentos grossos.'], sourceIds: ['sliding']
  },
  {
    id: 'rec-06', topic: 'ATP e pontes cruzadas', kind: 'recognize',
    prompt: 'Sem ATP, as cabeças de miosina ficam presas à actina e o músculo enrijece. O que a ligação de uma nova molécula de ATP favorece imediatamente?',
    options: ['A liberação de ACh', 'A entrada de Ca²⁺ no terminal motor', 'O encurtamento do filamento de actina', 'O desprendimento da miosina da actina'], correct: 3,
    explanation: 'A ligação de ATP reduz a afinidade da miosina pela actina. A hidrólise posterior participa do reposicionamento da cabeça.',
    distractors: ['A exocitose de ACh pertence à etapa pré-sináptica.', 'O terminal motor fica antes da ativação dos filamentos.', 'Os filamentos deslizam; a actina não precisa encurtar.', 'A nova ligação de ATP favorece o desprendimento actina–miosina.'], sourceIds: ['atp']
  },
  {
    id: 'rec-07', topic: 'Relaxamento', kind: 'recognize',
    prompt: 'Ao fim de uma série de supino, o atleta relaxa o músculo e o Ca²⁺ do citosol cai. Qual transporte contribui diretamente para essa queda?',
    options: ['Recaptação pelo retículo sarcoplasmático usando ATP', 'Liberação contínua de Ca²⁺ pelo retículo', 'Ligação de Ca²⁺ à troponina sem posterior remoção', 'Entrada adicional de Ca²⁺ no citosol'], correct: 0,
    explanation: 'A bomba SERCA usa ATP para transportar Ca²⁺ do citosol para o retículo sarcoplasmático, favorecendo a desativação do filamento fino.',
    distractors: ['A recaptação de Ca²⁺ pelo retículo participa diretamente do relaxamento.', 'Liberação pelo retículo aumenta a disponibilidade citosólica, em vez de removê-la.', 'A ligação à troponina favorece ativação; não substitui a remoção de Ca²⁺.', 'Entrada adicional no citosol não explica a queda de Ca²⁺ perguntada.'], sourceIds: ['calciumPump']
  },
  {
    id: 'rec-08', topic: 'Controle da força', kind: 'recognize',
    prompt: 'Para segurar um ovo sem quebrá-lo, o sistema nervoso ativa poucas unidades motoras. O que compõe cada unidade motora?',
    options: ['Um fascículo e seu tendão', 'Todos os neurônios que controlam um músculo', 'Um motoneurônio e as fibras musculares que ele inerva', 'Uma fibra muscular e suas miofibrilas'], correct: 2,
    explanation: 'A unidade motora reúne um motoneurônio somático e o conjunto de fibras musculares por ele inervadas.',
    distractors: ['Fascículo e tendão são estruturas anatômicas; a unidade motora é definida pela inervação.', 'Um músculo recebe várias unidades; a definição começa com um único motoneurônio.', 'O neurônio e suas fibras formam a unidade funcional de recrutamento.', 'Miofibrilas são componentes contráteis da fibra, não a definição de unidade motora.'], sourceIds: ['recruitment']
  },
  {
    id: 'rec-09', topic: 'Acoplamento e cálcio', kind: 'recognize',
    prompt: 'Em um sprint, o sinal elétrico precisa chegar rápido ao interior da fibra, não só à superfície. Qual é o papel dos túbulos T nesse acoplamento excitação–contração?',
    options: ['Degradar ACh na fenda sináptica', 'Conduzir a despolarização para regiões profundas da fibra', 'Recaptar Ca²⁺ para o retículo durante o relaxamento', 'Ligar a cabeça de miosina diretamente à actina'], correct: 1,
    explanation: 'Os túbulos T são invaginações do sarcolema. A despolarização alcança o interior da fibra e se acopla à liberação de Ca²⁺ pelo retículo.',
    distractors: ['A degradação da ACh cabe principalmente à acetilcolinesterase.', 'Os túbulos T levam a despolarização ao interior da fibra.', 'A recaptação é função das bombas do retículo, não a função dos túbulos T.', 'A ligação actina–miosina ocorre nos filamentos; túbulos T participam da transmissão elétrica.']
  },
  {
    id: 'pre-01', topic: 'Junção neuromuscular', kind: 'predict',
    prompt: 'Em um experimento, canais de Ca²⁺ do terminal motor são bloqueados. O potencial de ação ainda chega ao terminal. O que se espera primeiro?',
    options: ['Maior liberação de ACh', 'Menor liberação de Ca²⁺ pela troponina', 'Menor liberação de ACh', 'Potencial de placa maior pela redução de Ca²⁺'], correct: 2,
    explanation: 'Mesmo com a chegada do potencial de ação, menos entrada de Ca²⁺ reduz o sinal para a exocitose de ACh.',
    distractors: ['O bloqueio reduz, em vez de ampliar, o sinal de Ca²⁺ para exocitose.', 'O primeiro alvo descrito é o terminal motor; troponina não é um reservatório liberador de Ca²⁺.', 'Menos Ca²⁺ pré-sináptico tende a reduzir a liberação de ACh.', 'Menor liberação de ACh não justifica um potencial de placa maior.'], sourceIds: ['nmj']
  },
  {
    id: 'pre-02', topic: 'Junção neuromuscular', kind: 'predict',
    prompt: 'Com a mesma quantidade de ACh liberada, menos receptores nicotínicos funcionam na placa motora. Qual resultado é esperado?',
    options: ['Potencial de placa menor, com possível falha em atingir o limiar', 'Potencial de placa sempre maior', 'Cada potencial de ação muscular passa a ter metade da amplitude', 'O potencial de placa permanece igual porque é tudo-ou-nada'], correct: 0,
    explanation: 'Menos receptores funcionais podem gerar menor corrente de placa. Se a despolarização não atingir o limiar, o potencial de ação muscular pode não ocorrer.',
    distractors: ['A menor resposta de placa pode comprometer a chegada ao limiar.', 'Menos receptores não justificam uma resposta de placa obrigatoriamente maior.', 'Uma falha de disparo não equivale a um potencial de ação de meia amplitude.', 'O potencial de placa é graduado; não deve ser confundido com o potencial de ação.'], sourceIds: ['nmj', 'excitability']
  },
  {
    id: 'pre-03', topic: 'Relaxamento', kind: 'predict',
    prompt: 'Após o último estímulo, a recaptação de Ca²⁺ pelo retículo fica mais lenta. Mantidas as outras condições, qual mudança é esperada?',
    options: ['Relaxamento mais rápido pela maior permanência de Ca²⁺', 'Relaxamento igual, pois só a ACh determina sua duração', 'Menor ativação porque Ca²⁺ impede a ligação actina–miosina', 'Persistência maior da ativação e relaxamento mais lento'], correct: 3,
    explanation: 'Com remoção mais lenta do Ca²⁺ citosólico, a ativação do filamento fino tende a persistir por mais tempo.',
    distractors: ['A menor velocidade de recaptação não favorece um relaxamento mais rápido.', 'O relaxamento também depende dos eventos na fibra, incluindo a remoção de Ca²⁺.', 'Ca²⁺ ligado à troponina favorece a ativação dos filamentos.', 'Ca²⁺ citosólico mantido por mais tempo pode retardar a desativação.'], sourceIds: ['calciumPump']
  },
  {
    id: 'pre-04', topic: 'Excitabilidade', kind: 'predict',
    prompt: 'Uma única fibra recebe dois estímulos isolados, ambos acima do limiar e separados por recuperação completa. O segundo é mais intenso. O que se espera dos potenciais de ação?',
    options: ['O segundo terá amplitude proporcional ao estímulo', 'Terão amplitudes semelhantes nas mesmas condições da membrana', 'O primeiro será só um potencial de placa', 'O segundo terá metade da velocidade por ser mais intenso'], correct: 1,
    explanation: 'Na mesma fibra recuperada, a amplitude do potencial de ação não cresce proporcionalmente à intensidade de um estímulo supralimiar.',
    distractors: ['Isso confunde intensidade do estímulo com amplitude de um evento tudo-ou-nada.', 'O potencial de ação da mesma fibra mantém amplitude semelhante nessas condições.', 'Um potencial de ação não muda de natureza por ser o primeiro.', 'Não há relação proporcional desse tipo entre intensidade e velocidade de condução.'], sourceIds: ['excitability']
  },
  {
    id: 'pre-05', topic: 'Controle da força', kind: 'predict',
    prompt: 'Estímulos eficazes chegam à mesma fibra com menor intervalo, antes do relaxamento completo, mas fora do período refratário. Qual efeito pode ocorrer?',
    options: ['Somação da amplitude dos potenciais de ação', 'Relaxamento completo mais rápido a cada estímulo', 'Somação mecânica e maior tensão', 'Queda obrigatória de força por redução da frequência'], correct: 2,
    explanation: 'A resposta mecânica dura mais que o potencial de ação. Novo estímulo pode elevar a ativação antes de a força retornar ao repouso.',
    distractors: ['A somação é mecânica; não exige aumento da amplitude de cada potencial de ação.', 'Os estímulos chegam antes do relaxamento completo; não há razão para inferir que ele acelerou.', 'Contrações sucessivas podem se somar quando a fibra ainda não relaxou.', 'Menor intervalo significa maior frequência, e não a redução indicada na opção.']
  },
  {
    id: 'pre-06', topic: 'Comprimento e tensão', kind: 'predict',
    prompt: 'Um sarcômero é alongado além da região ótima, reduzindo a sobreposição actina–miosina. Com igual ativação, o que tende a ocorrer com a força ATIVA?',
    options: ['Diminuir pela menor possibilidade de interação entre os filamentos', 'Aumentar de forma contínua, acompanhando o ganho de comprimento', 'Permanecer igual, pois a ativação da fibra não mudou', 'Tornar-se igual à tensão passiva por definição'], correct: 0,
    explanation: 'A menor sobreposição pode reduzir a força ativa. A tensão passiva tem outra origem e pode aumentar no alongamento.',
    distractors: ['Menor sobreposição pode reduzir a força produzida pelas pontes cruzadas.', 'A força ativa não cresce indefinidamente ao alongar.', 'A relação comprimento–tensão depende da geometria dos filamentos.', 'Tensão ativa e passiva são componentes distintos.'], sourceIds: ['length']
  },
  {
    id: 'pre-07', topic: 'Junção neuromuscular', kind: 'predict',
    prompt: 'A acetilcolinesterase atua mais lentamente. Qual efeito DIRETO se espera sobre a ACh já liberada na fenda?',
    options: ['Sua degradação fica mais rápida', 'Sua ligação aos receptores é bloqueada diretamente', 'Sua liberação pelo terminal cessa automaticamente', 'Sua degradação fica mais lenta e sua permanência pode aumentar'], correct: 3,
    explanation: 'A acetilcolinesterase degrada ACh. Sua redução de atividade pode prolongar a presença do transmissor; isso não garante força maior indefinidamente.',
    distractors: ['Menor atividade da enzima tende a tornar a degradação mais lenta.', 'A menor degradação não bloqueia, por si, a capacidade de ligação ao receptor.', 'A enzima na fenda não é um comando que interrompe automaticamente a exocitose.', 'A ação direta é reduzir a velocidade de degradação da ACh.']
  },
  {
    id: 'pre-08', topic: 'ATP e pontes cruzadas', kind: 'predict',
    prompt: 'Em uma preparação experimental, o ATP torna-se muito escasso. Quais processos ficam comprometidos?',
    options: ['Desprendimento actina–miosina, mas a recaptação de Ca²⁺ fica preservada', 'Desprendimento actina–miosina e recaptação de Ca²⁺', 'Recaptação de Ca²⁺, mas o desprendimento fica preservado', 'Apenas a ligação direta de Ca²⁺ à troponina'], correct: 1,
    explanation: 'ATP participa tanto do ciclo das pontes cruzadas quanto do transporte de Ca²⁺ pelo retículo. Relaxar também exige processos dependentes de ATP.',
    distractors: ['A recaptação de Ca²⁺ também utiliza uma ATPase; não fica necessariamente preservada.', 'Ambos dependem de ATP e podem ficar prejudicados.', 'A ligação de novo ATP também é necessária para o desprendimento da miosina.', 'O problema não se limita ao sensor de Ca²⁺; afeta pontes cruzadas e bombeamento.'], sourceIds: ['atp', 'calciumPump']
  },
  {
    id: 'pre-09', topic: 'Excitabilidade', kind: 'predict',
    prompt: 'Durante um potencial de ação, a saída de K⁺ pelos canais envolvidos na repolarização é reduzida. Mantidas as demais condições, o retorno do potencial tende a ficar:',
    options: ['Mais rápido pela menor saída de cargas positivas', 'Inalterado, pois K⁺ não participa da repolarização', 'Mais lento', 'Mais rápido porque o estímulo aumenta a amplitude'], correct: 2,
    explanation: 'A corrente de K⁺ contribui para a repolarização. Reduzi-la pode atrasar o retorno do potencial, nas condições descritas.',
    distractors: ['Menor saída de carga positiva não facilita o retorno ao potencial negativo.', 'A corrente de K⁺ participa da repolarização descrita.', 'Menor corrente repolarizante de K⁺ tende a retardar o retorno.', 'Não foi descrito aumento do estímulo; a alteração é na corrente repolarizante.'], sourceIds: ['excitability']
  },
  {
    id: 'app-01', topic: 'Tipos de contração', kind: 'apply',
    prompt: 'Uma pessoa sustenta um halter com o cotovelo parado. Os flexores produzem força. Como classificar a tarefa no nível da articulação?',
    options: ['Isométrica', 'Concêntrica', 'Excêntrica', 'Sem contração muscular'], correct: 0,
    explanation: 'Há produção de força sem movimento articular perceptível: tarefa isométrica. Isso não garante comprimento invariável de cada fascículo, pois tecidos elásticos podem se deformar.',
    distractors: ['Força com posição articular mantida caracteriza a tarefa isométrica.', 'Uma ação concêntrica envolve encurtamento ativo associado à ação considerada.', 'Uma ação excêntrica envolve alongamento ativo, não demonstrado pela posição mantida.', 'Ausência de movimento articular não significa ausência de atividade muscular.'], sourceIds: ['isometric']
  },
  {
    id: 'app-02', topic: 'Tipos de contração', kind: 'apply',
    prompt: 'Ao baixar lentamente um halter, os flexores do cotovelo continuam ativos e se alongam para controlar a descida. Essa ação é:',
    options: ['Concêntrica', 'Isométrica', 'Passiva por definição', 'Excêntrica'], correct: 3,
    explanation: 'A ação é excêntrica: o músculo produz força enquanto se alonga. Controlar uma descida não significa desligar o músculo.',
    distractors: ['Na ação concêntrica, o músculo ativo encurta.', 'A descrição informa alongamento, não posição mantida.', 'O enunciado informa que os flexores continuam ativos.', 'Produção ativa de força durante alongamento caracteriza a ação excêntrica.']
  },
  {
    id: 'app-03', topic: 'Tipos de contração', kind: 'apply',
    prompt: 'Ao levantar um halter, os flexores ativos encurtam e o cotovelo se flexiona. Qual ação foi descrita?',
    options: ['Excêntrica', 'Concêntrica', 'Isométrica', 'Relaxamento completo'], correct: 1,
    explanation: 'Encurtamento acompanhado de produção ativa de força caracteriza a ação concêntrica.',
    distractors: ['Excêntrica requer alongamento do músculo ativo.', 'A descrição combina força ativa e encurtamento.', 'A descrição inclui movimento e encurtamento, não manutenção da posição.', 'O levantamento descrito depende de atividade dos flexores.']
  },
  {
    id: 'app-04', topic: 'Tipos de contração', kind: 'apply',
    prompt: 'Em um dinamômetro isocinético, o segmento se move na velocidade angular programada, enquanto o torque pode variar. O que caracteriza essa condição?',
    options: ['Força obrigatoriamente constante', 'Ausência de movimento articular', 'Velocidade angular controlada', 'Ausência de gasto de ATP'], correct: 2,
    explanation: 'Isocinético descreve controle da velocidade angular. Isso não obriga torque, força ou ativação a permanecerem constantes.',
    distractors: ['Velocidade constante não implica força ou torque constantes.', 'O segmento se move, conforme o enunciado.', 'O controle da velocidade angular é a característica apresentada.', 'A atividade muscular continua envolvendo processos dependentes de ATP.']
  },
  {
    id: 'app-05', topic: 'Controle da força', kind: 'apply',
    prompt: 'Para ajustar finamente a força ao segurar um objeto delicado, qual organização permite acrescentar força em passos menores?',
    options: ['Unidades motoras com poucas fibras por neurônio', 'Unidades motoras com muitas fibras por neurônio', 'Potenciais de ação cada vez menores na mesma fibra', 'Ativação simultânea obrigatória de todas as unidades'], correct: 0,
    explanation: 'Unidades com menos fibras permitem passos menores de recrutamento. O ajuste também depende da frequência de disparo e do controle da tarefa.',
    distractors: ['Acrescentar unidades menores permite graduar a força em passos menores.', 'Grupos maiores acrescentam força em passos maiores, mantidas as demais condições.', 'A graduação da força não depende de produzir potenciais de ação fracionários.', 'Ativar todas as unidades obrigatoriamente impediria graduar a força por recrutamento.'], sourceIds: ['recruitment']
  },
  {
    id: 'app-06', topic: 'Controle da força', kind: 'apply',
    prompt: 'Ao aumentar gradualmente a força de uma preensão, quais ajustes neurais podem contribuir?',
    options: ['Alongar os filamentos de actina a cada disparo', 'Aumentar apenas a velocidade de condução dos axônios', 'Aumentar proporcionalmente a amplitude de cada potencial de ação', 'Recrutar mais unidades e modificar suas frequências de disparo'], correct: 3,
    explanation: 'A força pode ser modulada pelo recrutamento de unidades motoras e pelas frequências de disparo das unidades ativas.',
    distractors: ['O ajuste imediato de força não depende de alongar os filamentos de actina.', 'Velocidade de condução não substitui recrutamento e frequência como mecanismos de graduação de força.', 'Potencial de ação individual não cresce proporcionalmente à força desejada.', 'Recrutamento e frequência são mecanismos de graduação da força.'], sourceIds: ['recruitment']
  },
  {
    id: 'app-07', topic: 'ATP e pontes cruzadas', kind: 'apply',
    prompt: 'Um aluno diz: “Se mantenho a carga parada, meu músculo não precisa de ATP”. Qual resposta relaciona corretamente mecanismo e tarefa?',
    options: ['Correto: sem deslocamento externo não há processos ativos', 'Incorreto: manutenção de força e gradientes iônicos pode consumir ATP', 'Correto: as pontes ficam fixas e não precisam renovar ciclos', 'Incorreto: ATP só é utilizado no instante de levantar a carga'], correct: 1,
    explanation: 'Trabalho externo nulo não significa custo metabólico nulo. Pontes cruzadas e transporte iônico podem consumir ATP durante a manutenção da postura.',
    distractors: ['Manter posição pode exigir atividade muscular mesmo sem deslocamento externo.', 'O metabolismo sustenta processos ativos mesmo na tarefa isométrica.', 'A manutenção de força não exige que todas as pontes permaneçam permanentemente fixas.', 'O uso de ATP pode continuar enquanto a carga é mantida, além do instante inicial.'], sourceIds: ['atp', 'isometric']
  },
  {
    id: 'app-08', topic: 'Acoplamento e cálcio', kind: 'apply',
    prompt: 'Num experimento, a fibra apresenta potencial de ação normal, mas a liberação de Ca²⁺ pelo retículo foi impedida. Qual relação explica a baixa força?',
    options: ['O potencial de ação normal garante força máxima, com ou sem Ca²⁺ liberado', 'A ACh não entrou no núcleo da fibra, etapa exigida para gerar força', 'A excitação elétrica ocorreu, mas a ativação dos filamentos ficou comprometida', 'A miosina é dispensável quando existe potencial de ação na fibra'], correct: 2,
    explanation: 'O sinal elétrico precisa ser acoplado à elevação de Ca²⁺ citosólico e à ativação do filamento fino. Excitação e força não são o mesmo evento.',
    distractors: ['Um potencial de ação não garante, sozinho, liberação de Ca²⁺ e força máxima.', 'A ação da ACh ocorre em receptores de membrana, não no núcleo.', 'O bloqueio interrompe uma etapa entre excitação e interação dos filamentos.', 'A força contrátil depende da interação actina–miosina.'], sourceIds: ['troponin']
  },
  {
    id: 'app-09', topic: 'Junção neuromuscular', kind: 'apply',
    prompt: 'Um bloqueador ocupa receptores nicotínicos sem ativá-los. Na mesma fibra, o estímulo direto do sarcolema ainda provoca contração. Qual etapa foi afetada mais diretamente?',
    options: ['Recepção do sinal de ACh na placa motora', 'Ligação do cálcio à troponina em todas as fibras', 'Formação dos filamentos grossos', 'Transmissão mecânica de força pelo tendão'], correct: 0,
    explanation: 'A ocupação dos receptores dificulta a transmissão na placa motora. O estímulo direto pode contornar essa etapa, desde que as etapas posteriores permaneçam funcionais.',
    distractors: ['O bloqueador atua na recepção da ACh descrita no enunciado.', 'O enunciado localiza a ação no receptor nicotínico, não na troponina.', 'Não foi descrita alteração estrutural na formação de miosina.', 'O alvo informado é sináptico, não tendíneo.'], sourceIds: ['nmj']
  },
  {
    id: 'ana-01', topic: 'Excitabilidade', kind: 'analyze',
    prompt: 'Dados didáticos de uma única fibra recuperada: estímulos de 1, 2 e 3 unidades produzem, respectivamente, nenhum potencial de ação, 100 mV e 101 mV de amplitude. Qual leitura é compatível?',
    options: ['A amplitude é sempre proporcional ao estímulo', 'O primeiro estímulo produziu um potencial de ação invisível de 50 mV', 'Força muscular e amplitude elétrica são a mesma grandeza', 'Há limiar; acima dele, os potenciais têm amplitude semelhante'], correct: 3,
    explanation: 'A série ilustra limiar de disparo e amplitudes semelhantes acima dele. Os números são exemplos; não definem valores universais da fibra.',
    distractors: ['Os dados não mostram crescimento proporcional de amplitude entre 2 e 3 unidades.', 'Ausência de disparo não autoriza inventar uma amplitude não registrada.', 'Força e potencial elétrico têm naturezas e unidades diferentes.', 'A transição sem disparo → disparo é compatível com limiar e comportamento tudo-ou-nada.'], sourceIds: ['excitability']
  },
  {
    id: 'ana-02', topic: 'Controle da força', kind: 'analyze',
    prompt: 'Em um registro didático, potenciais de ação separados persistem, enquanto a força deixa de retornar ao repouso entre estímulos. Qual interpretação é adequada?',
    options: ['As amplitudes elétricas se somaram em um potencial gigante', 'As respostas mecânicas estão se somando', 'A força registrada demonstra relaxamento completo entre estímulos', 'A frequência caiu, permitindo contrações mais isoladas'], correct: 1,
    explanation: 'É possível haver somação mecânica com potenciais de ação elétricos separados. As duas respostas têm durações e mecanismos diferentes.',
    distractors: ['O próprio registro informa potenciais de ação separados.', 'A força que não retorna ao repouso é evidência de somação mecânica.', 'A força que não retorna ao repouso contradiz relaxamento completo entre estímulos.', 'Contrações mais isoladas teriam maior oportunidade de retornar ao repouso.']
  },
  {
    id: 'ana-03', topic: 'Comprimento e tensão', kind: 'analyze',
    prompt: 'Dados didáticos, mesma ativação: curto = força ativa 40 e passiva 0; intermediário = ativa 100 e passiva 5; longo = ativa 50 e passiva 80 (unidades arbitrárias). Onde a força ativa é maior?',
    options: ['No longo, porque a soma é 130', 'No curto, porque não há tensão passiva', 'No intermediário, com força ativa 100', 'É impossível distinguir ativa e passiva nesses dados'], correct: 2,
    explanation: 'A pergunta é sobre a componente ativa: 100 no comprimento intermediário. O maior total no longo não significa maior força ativa.',
    distractors: ['130 corresponde à soma ativa + passiva, não à componente ativa.', 'Ausência de tensão passiva não implica força ativa máxima.', 'A comparação correta usa a mesma componente: 40, 100 e 50.', 'A tabela separa explicitamente as duas componentes.'], sourceIds: ['length']
  },
  {
    id: 'ana-04', topic: 'Sarcômero', kind: 'analyze',
    prompt: 'Durante um encurtamento fisiológico do sarcômero, qual conjunto de mudanças sustenta o modelo de deslizamento dos filamentos?',
    options: ['Discos Z se aproximam; banda A mantém extensão; bandas I e zona H diminuem', 'Discos Z se afastam; banda A desaparece; actina encurta', 'Miosina e actina encurtam na mesma proporção; discos Z ficam fixos', 'Banda A aumenta; zona H aumenta; sobreposição diminui'], correct: 0,
    explanation: 'A maior sobreposição aproxima os discos Z. Os filamentos conservam aproximadamente seu comprimento; por isso a extensão da banda A se mantém.',
    distractors: ['Esse conjunto é compatível com deslizamento e maior sobreposição.', 'O conjunto contradiz o encurtamento e a manutenção dos filamentos.', 'No modelo, o principal é deslizamento, não encurtamento das moléculas-filamento.', 'Aumento de H e menor sobreposição correspondem ao sentido oposto do encurtamento descrito.'], sourceIds: ['sliding']
  },
  {
    id: 'ana-05', topic: 'Junção neuromuscular', kind: 'analyze',
    prompt: 'Após o potencial de ação chegar ao terminal motor, qual sequência resume a transmissão para uma fibra esquelética que atinge o limiar?',
    options: ['ACh liberada → potencial de ação muscular → Ca²⁺ entra no terminal → potencial de placa', 'Potencial de ação muscular → potencial de placa → ACh liberada → Ca²⁺ entra no terminal', 'Potencial de placa → Ca²⁺ entra no terminal → ACh liberada → potencial de ação muscular', 'Ca²⁺ entra no terminal → ACh liberada → potencial de placa → potencial de ação muscular'], correct: 3,
    explanation: 'A entrada de Ca²⁺ pré-sináptico favorece exocitose. ACh ativa receptores, gera o potencial de placa e pode levar a membrana muscular ao limiar.',
    distractors: ['A entrada de Ca²⁺ no terminal precede a exocitose, não o contrário.', 'O potencial de ação muscular depende da despolarização de placa que o antecede.', 'O potencial de placa é consequência da ACh nos receptores, não o primeiro evento.', 'A sequência respeita o sentido pré-sináptico → sináptico → pós-sináptico.'], sourceIds: ['nmj']
  },
  {
    id: 'ana-06', topic: 'ATP e pontes cruzadas', kind: 'analyze',
    prompt: 'Partindo de miosina ligada à actina após um ciclo, qual sequência representa corretamente o início de um novo ciclo no modelo básico?',
    options: ['ATP se liga → hidrólise reposiciona a cabeça → miosina se desprende', 'ATP se liga → miosina se desprende → hidrólise favorece reposicionamento', 'Hidrólise reposiciona a cabeça → ATP se liga → miosina se desprende', 'Miosina se desprende → ATP se liga → hidrólise reposiciona a cabeça'], correct: 1,
    explanation: 'A ligação de ATP e a hidrólise são etapas distintas. No modelo básico, primeiro ocorre a ligação e o desprendimento; a hidrólise favorece reposicionar a cabeça.',
    distractors: ['No modelo básico, a ligação de ATP promove desprendimento antes da hidrólise descrita.', 'A sequência distingue ligação de ATP de sua hidrólise.', 'O ATP precisa se ligar antes de ser hidrolisado nessa sequência.', 'A opção coloca o desprendimento antes da ligação de ATP que o favorece.'], sourceIds: ['atp']
  },
  {
    id: 'ana-07', topic: 'Acoplamento e cálcio', kind: 'analyze',
    prompt: 'Duas etapas usam Ca²⁺: I — liberação de ACh; II — ativação do filamento fino. Qual associação está correta no músculo esquelético?',
    options: ['I: citosol muscular; II: terminal do motoneurônio', 'I: terminal do motoneurônio; II: fenda sináptica', 'I: terminal do motoneurônio; II: citosol muscular e troponina', 'I e II: apenas citosol da fibra muscular'], correct: 2,
    explanation: 'O Ca²⁺ pré-sináptico participa da exocitose de ACh. Depois, o Ca²⁺ liberado pelo retículo no citosol muscular regula os filamentos por meio da troponina.',
    distractors: ['Os compartimentos foram invertidos: a exocitose de ACh ocorre no terminal motor.', 'A regulação do filamento fino ocorre dentro da fibra, não na fenda sináptica.', 'A resposta distingue os compartimentos e as funções do Ca²⁺.', 'Essa opção omite o Ca²⁺ que age no terminal pré-sináptico.'], sourceIds: ['nmj', 'troponin']
  },
  {
    id: 'ana-08', topic: 'Tipos de contração', kind: 'analyze',
    prompt: 'Em uma tarefa com articulação fixa, o ultrassom registra encurtamento de fascículos e alongamento do tecido tendíneo. Qual conclusão é sustentada?',
    options: ['A tarefa pode ser isométrica na articulação sem comprimento fixo de cada fascículo', 'A articulação se moveu, pois todo fascículo que encurta gera movimento articular', 'A tarefa não é isométrica, pois isometria impede qualquer deformação interna', 'O tendão se contraiu ativamente como uma fibra muscular'], correct: 0,
    explanation: 'A posição articular mantida não exige imobilidade de todas as estruturas internas. Componentes elásticos podem alongar enquanto fascículos encurtam.',
    distractors: ['Essa leitura compatibiliza a posição externa com os registros internos.', 'O enunciado informa articulação fixa; o movimento interno não prova movimento articular.', 'A evidência descrita mostra deformação interna apesar da posição fixa.', 'Alongamento tendíneo não equivale à contração ativa de uma fibra muscular.'], sourceIds: ['isometric']
  },
  {
    id: 'ana-09', topic: 'Controle da força', kind: 'analyze',
    prompt: 'Modelo didático: cada fibra acrescenta 1 unidade de força. Sistema A: 1 unidade motora com 20 fibras. Sistema B: 4 unidades com 5 fibras cada. Considerando apenas recrutamento, qual tem passos menores?',
    options: ['A, porque só existe uma decisão de recrutamento', 'Ambos só permitem 0 ou 20 unidades de força', 'Não é possível comparar, mesmo no modelo descrito', 'B, porque pode acrescentar grupos de 5 fibras'], correct: 3,
    explanation: 'No modelo simplificado, B permite 0, 5, 10, 15 ou 20 unidades pela combinação de unidades recrutadas. Na realidade, frequência de disparo e outras propriedades também influenciam.',
    distractors: ['Um único grupo de 20 fornece menos passos de recrutamento nesse modelo.', 'B permite recrutar parte de suas quatro unidades.', 'As hipóteses explícitas permitem comparar os passos do modelo.', 'Grupos menores permitem incrementos menores de força por recrutamento.'], sourceIds: ['recruitment']
  }
];
