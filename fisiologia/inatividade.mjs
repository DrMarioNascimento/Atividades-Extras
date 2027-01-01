// Limpeza oportunista pelo titular. Sempre use o SDK da própria sala (inclusive no emulador).
const HORA = 60 * 60 * 1000
const emMs = valor => valor?.toMillis?.() ?? (Number.isFinite(valor) ? valor : 0)
const criacao = d => d?.criadaEm ?? d?.createdAt ?? d?.em ?? d?.criadaEmMs
const igual = (a, b) => a?.isEqual ? a.isEqual(b) : a === b
const encerrada = d => d.ativa === false || d.aulaEncerrada === true || d.closed === true
const avisar = e => console.warn('Limpeza adiada até o próximo acesso do mestre.', e?.code || e?.name)

// Sinal leve. Não usa fila de gravações offline nem recria uma sala que já saiu do banco.
export function acompanhar(fs, db, caminho, uid, titular, presente = () => true) {
  let geracao, timer, parou = false
  const parar = () => { parou = true; clearInterval(timer) }
  async function sinal() {
    if (parou || !presente()) return parar()
    const ref = fs.doc(db, caminho)
    try {
      await fs.runTransaction(db, async tx => {
        const d = (await tx.get(ref)).data()
        if (!d || d.limpandoEm || encerrada(d) || (titular && d[titular] !== uid)
          || (geracao && !igual(geracao, criacao(d)))) return parar()
        geracao = criacao(d)
        if (!parou && presente()) tx.update(ref, { atividadeEm: fs.serverTimestamp() })
      })
    } catch (e) { if (e?.code === 'permission-denied') parar() }
  }
  timer = setInterval(sinal, 3 * 60 * 1000)
  void sinal()
  return parar
}

// Enquanto o aluno acompanha a sala, preserva o último sinal mesmo sem enviar uma jogada.
export function acompanharAluno(fs, db, caminho, uid) {
  let timer, geracao, parou = false
  const parar = () => { parou = true; clearInterval(timer) }
  async function sinal() {
    try {
      await fs.runTransaction(db, async tx => {
        const d = (await tx.get(fs.doc(db, caminho))).data()
        if (!d || d.limpandoEm || encerrada(d) || (geracao && !igual(geracao, criacao(d)))) return parar()
        geracao = criacao(d)
        if (!parou) tx.set(fs.doc(db, caminho + '/presenca/ativo-' + uid), { em: fs.serverTimestamp() })
      })
    } catch (e) { if (e?.code === 'permission-denied') parar() }
  }
  timer = setInterval(sinal, 5 * 60 * 1000)
  void sinal()
  return parar
}

const pendentes = new WeakMap()
export function limpar(fs, db, uid, esquemas) {
  if (!uid) return Promise.resolve()
  if (pendentes.get(db)?.uid === uid) return pendentes.get(db).promessa
  const promessa = Promise.all(esquemas.map(e => varrer(fs, db, uid, e).catch(avisar)))
    .finally(() => { if (pendentes.get(db)?.promessa === promessa) pendentes.delete(db) })
  pendentes.set(db, { uid, promessa })
  return promessa
}

async function varrer(fs, db, uid, esquema) {
  const { colecao, titular, aceita } = esquema
  const filtros = titular ? [fs.where(titular, '==', uid)] : []
  const base = fs.collection(db, colecao)
  let pagina
  do {
    const cursor = pagina ? [fs.startAfter(pagina.docs.at(-1))] : []
    pagina = await fs.getDocsFromServer(fs.query(base, ...filtros, ...cursor, fs.limit(25)))
    for (const snap of pagina.docs) {
      const d = snap.data()
      if ((titular && d[titular] !== uid) || !aceita(d) || !emMs(criacao(d))) continue
      const ultimo = Math.max(...[d.atividadeEm, criacao(d), d.encerradaEm, d.encerradaEmMs].map(emMs))
      if (!d.limpandoEm && Date.now() - ultimo <= HORA) continue
      await retirar(fs, db, snap, esquema).catch(avisar)
    }
  } while (pagina.size === 25)
}

async function retirar(fs, db, snap, { titular, aceita, filhos, sinais }) {
  const ref = snap.ref, anterior = snap.data()
  async function sinalDesde(corte) {
    for (const [nome, campos] of Object.entries(sinais)) {
      const col = fs.collection(ref, nome)
      for (const campo of campos) {
        const ultimos = await fs.getDocsFromServer(fs.query(col, fs.orderBy(campo, 'desc'), fs.limit(1)))
        if (!ultimos.empty && emMs(ultimos.docs[0].data()[campo]) >= corte) return true
      }
    }
    return false
  }
  // Não bloqueie uma turma com alunos ativos mesmo que o mestre tenha saído.
  if (!anterior.limpandoEm && await sinalDesde(Date.now() - HORA)) return
  const mesma = d => d && aceita(d) && (!titular || d[titular] === anterior[titular])
    && igual(criacao(d), criacao(anterior))
  // O bloqueio impede novas gravações nas subcoleções. Se houver falha, outro
  // acesso retoma a limpeza, sempre conferindo o dono, a geração e o bloqueio.
  const bloqueada = await fs.runTransaction(db, async tx => {
    const d = (await tx.get(ref)).data()
    if (!mesma(d)) return false
    if (d.limpandoEm) return true
    if (!igual(d.atividadeEm, anterior.atividadeEm) || !igual(d.encerradaEm, anterior.encerradaEm)
      || !igual(d.encerradaEmMs, anterior.encerradaEmMs) || d.ativa !== anterior.ativa || d.closed !== anterior.closed) return false
    tx.update(ref, { limpandoEm: fs.serverTimestamp() })
    return true
  })
  if (!bloqueada) return
  const d = (await fs.getDocFromServer(ref)).data()
  if (!mesma(d) || !emMs(d.limpandoEm)) return
  const corte = emMs(d.limpandoEm) - HORA
  const confirmar = async acao => fs.runTransaction(db, async tx => {
    const agora = (await tx.get(ref)).data()
    if (!mesma(agora) || !igual(agora.limpandoEm, d.limpandoEm)) return false
    acao(tx)
    return true
  })
  // Só decide depois de congelar a fila de pedidos e de consultar o servidor.
  if (await sinalDesde(corte)) {
    await confirmar(tx => tx.update(ref, { limpandoEm: fs.deleteField(), atividadeEm: fs.serverTimestamp() }))
    return
  }
  for (const nome of filhos) {
    const consulta = fs.query(fs.collection(ref, nome), fs.limit(100))
    for (;;) {
      const lote = await fs.getDocsFromServer(consulta)
      if (lote.empty) break
      if (!await confirmar(tx => lote.docs.forEach(filho => tx.delete(filho.ref)))) return
      if (lote.size < 100) break
    }
  }
  await confirmar(tx => tx.delete(ref))
}

const jogos = {
  'ion-race': 'salas-ion-race',
  'chaveamento-muscular': 'salas-chaveamento-muscular',
  'var-coracao': 'salas-var-coracao',
  'var-folego': 'salas-var-folego',
  'osteon-construa-osso-v2': 'salas-osteon',
  'var-musculo': 'salas-var-musculo',
  'tr-lab': 'salas-tr-lab'
}
const esquemas = ['jogos', ...Object.values(jogos)].map(colecao => ({
  colecao, titular: 'dono',
  aceita: d => Object.hasOwn(jogos, d.jogo) && (colecao === 'jogos' || jogos[d.jogo] === colecao),
  filhos: ['kv', 'pub', 'visoes', 'pedidos', 'respostas', 'presenca'],
  sinais: { presenca: ['em'], pedidos: ['em'], pub: ['em'], kv: ['em'] },
}))

export const operacoes = {
  'Operacao-Alveolo-Seguro-Lab': 'salas-op-alveolo-seguro',
  'Operacao-Circuito-Fechado-Lab': 'salas-op-circuito-fechado',
  'Operacao-Fick-em-Campo-Lab': 'salas-op-fick-em-campo',
  'Operacao-Fisiologia-Celular-Fase-1': 'salas-op-fisiologia-celular-fase-1',
  'Operacao-Fisiologia-Celular-Fase-2': 'salas-op-fisiologia-celular-fase-2',
  'Operacao-Matriz-Ossea-Lab': 'salas-op-matriz-ossea',
  'Operacao-Sistema-Muscular': 'salas-op-sistema-muscular',
  'Operacao-digestao-Lab': 'salas-op-digestao',
  'Operacao-eixos-Lab': 'salas-op-eixos',
  'Operacao-linfa-Lab': 'salas-op-linfa',
  'Operacao-pele-Lab': 'salas-op-pele',
  'Operacao-repro-Lab': 'salas-op-repro',
  'Operacao-rim-Lab': 'salas-op-rim',
  'Operacao-snc-Lab': 'salas-op-snc',
  'Operacao-snp-Lab': 'salas-op-snp',
  'Operacao-temperatura-Lab': 'salas-op-temperatura'
}
for (const colecao of ['salas', ...Object.values(operacoes)]) {
  esquemas.push({
    colecao, titular: 'mestreUid',
    aceita: d => typeof d.lab === 'string' && (colecao === 'salas' || operacoes[d.lab] === colecao),
    filhos: ['equipes', 'presenca'],
    sinais: { equipes: ['vistoMs', 'atualizadoEmMs'], presenca: ['ms'] }
  })
}

export const limparSalas = (fs, db, uid) => limpar(fs, db, uid, esquemas)
