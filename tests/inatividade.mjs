// Verifica o limite, a separação das atividades e a retomada com um Firestore em memória.
import assert from 'node:assert/strict'
import { limparSalas, operacoes } from '../fisiologia/inatividade.mjs'
import { readdirSync, readFileSync } from 'node:fs'

const base = new URL('../fisiologia/', import.meta.url)
const labs = readdirSync(base).filter(f => f.endsWith('.html') && !f.includes('SUBSTITUIDO')
  && readFileSync(new URL(f, base), 'utf8').includes('sala-firebase.js'))
assert.deepEqual(labs.map(x => x.replace(/\.html$/, '')).sort(), Object.keys(operacoes).sort())
assert.equal(new Set(Object.values(operacoes)).size, labs.length)
const agora = 4_000_000
const anterior = agora - 3_600_001
const sala = { jogo: 'ion-race', dono: 'eu', em: anterior }
const banco = new Map([
  ['salas-ion-race/A', sala],
  ['salas-ion-race/A/kv/dados', { j: 'conteúdo' }],
  ['salas-ion-race/B', { ...sala, atividadeEm: anterior + 1 }],
  ['salas-ion-race/C', { ...sala, dono: 'outro' }],
  ['salas-ion-race/D', sala],
  ['salas-ion-race/D/presenca/aluno', { em: agora }],
  ['salas-ion-race/E', { ...sala, limpandoEm: agora }],
  ['salas-ion-race/E/visoes/aluno', { uid: 'aluno' }],
  ['salas-var-folego/A', { ...sala, jogo: 'var-folego', atividadeEm: agora }],
  ['jogos/A', { ...sala, jogo: 'outro-projeto' }],
  ['jogos/B', sala],
])
const ver = ref => ({ ref, data: () => banco.get(ref) })
const fs = {
  collection: (ref,nome) => ref === banco ? nome : ref + '/' + nome,
  query: (col,...op) => ({col, op}), where: () => null, orderBy: campo => campo,
  limit: () => null, serverTimestamp: () => agora, getDocFromServer: ver,
  getDocsFromServer({col,op}) {
    const docs = [...banco.keys()].filter(k => k.startsWith(col + '/')
      && !k.slice(col.length + 1).includes('/')).map(ver)
    if (op[0]) docs.sort((a,b) => b.data()[op[0]] - a.data()[op[0]])
    return { docs, size: docs.length, empty: !docs.length }
  },
  runTransaction: (_,f) => f({
    get: ver, update: (k,d) => banco.set(k, { ...banco.get(k), ...d }), delete: k => banco.delete(k),
  }),
}
const original = Date.now
try {
  Date.now = () => agora
  await limparSalas(fs, banco, 'eu')
  assert.deepEqual([...banco.keys()], [
    'salas-ion-race/B','salas-ion-race/C','salas-ion-race/D','salas-ion-race/D/presenca/aluno',
    'salas-var-folego/A','jogos/A',
  ])
  assert(!banco.get('salas-ion-race/D').limpandoEm)
} finally { Date.now = original }
console.log('OK, uma hora exata, atividade, titular, legado, retomada e coleções das Operações.')
