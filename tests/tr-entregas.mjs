// Node 24. O relógio e as entregas usam um banco em memória.
import { readFileSync } from 'node:fs'
import assert from 'node:assert/strict'
const src = readFileSync(
  new URL('../fisiologia/tr-lab/network.js', import.meta.url),
  'utf8',
)
const code = 'TABCD',
  k = 'salas-tr-lab/' + code,
  room = k + '/kv/session',
  req = k + '/pedidos',
  groups = new Map()
const db = new Map([
  [k, { jogo: 'tr-lab', dono: 'u' }],
  [
    room,
    {
      rev: 2,
      phase: 'run',
      block: 0,
      config: { type: 'TRS', blocks: [{ id: 'X' }] },
    },
  ],
  [k + '/kv/p_a', { uid: 'a', name: 'Ana', avatar: 2, received: {}, last: 0 }],
])
let now = 100000
const get = (ref) => {
  const d = db.get(ref)
  return {
    ref,
    id: ref.split('/').at(-1),
    exists: () => d != null,
    data: () =>
      d && { ...d, ...(d.received ? { received: { ...d.received } } : {}) },
    metadata: {},
  }
}
const list = (ref) => ({
  docs: [...db.keys()].filter((t) => t.startsWith(ref + '/')).map(get),
  metadata: {},
})
const fake = {
  getAuth: () => ({ currentUser: { uid: 'u' } }),
  getDocFromServer: get,
  getDocsFromServer: list,
  app: {},
  db,
  doc: (_, ...partes) => partes.join('/'),
  acompanhar: () => () => {},
  fs: {},
  collection: (_, k) => k,
  orderBy: (x) => x,
  query: (x) => x,
  confirm: () => false,
  serverTimestamp: () => {
    const current = now
    return { toMillis: () => current }
  },
  runTransaction: async (_, fn) => {
    const writes = []
    let r = await fn({
      get,
      set: (k, v) => writes.push(() => db.set(k, v)),
      delete: (k) => writes.push(() => db.delete(k)),
    })
    writes.forEach((f) => f())
    return r
  },
  onSnapshot: (p, opts, cb) => {
    groups.set(p, cb)
    return () => {}
  },
  deleteDoc: (x) => db.delete(x),
}
const loader = Function(
  ...Object.keys(fake),
  src.slice(src.indexOf('const anteriores = new Set()')).replaceAll('export ', '') +
    ';return {host,teacherRoom,command,process}',
)
const old = loader(...Object.values(fake)),
  N = loader(...Object.values(fake))
let current = await old.teacherRoom('u', code)
await N.teacherRoom('u', code)
await assert.rejects(old.command('u', code, current, 'pause', {}), /retomada/)
const state = () => db.get(room)
await N.command('u', code, state(), 'delivery', {})
assert.equal(state().phase, 'delivery')
assert.equal(db.get(k + '/pub/tr').controller, undefined)
const off = N.host(
  code,
  'u',
  () => {},
  (e) => {
    throw e
  },
)
groups.get(k + '/kv')(list(k + '/kv'))
const close = () => N.command('u', code, state(), 'closed', {})
await assert.rejects(close(), /Aguarde mais/)
const session = {
  id: 'myid',
  config: { type: 'TRS' },
  blocks: [{ id: 'X', records: [], training: [] }],
}
const data = 'j' + JSON.stringify(session)
function part(i, id = 'myid', key = 's') {
  const obj = {
    uid: 'a',
    em: fake.serverTimestamp(),
    j: JSON.stringify({
      kind: 'result',
      id,
      i,
      block: 0,
      total: 2,
      part: i === 0 ? data.slice(0, 32) : data.slice(32),
    }),
  }
  db.set(req + '/' + key + i, obj)
}
now += 20050
part(1)
await close()
assert.equal(state().phase, 'delivery')
part(0)
await assert.rejects(close(), /atualizadas/)
assert.equal(db.get(k + '/visoes/a').received[0], 'myid')
assert.equal(db.get(k + '/kv/r_a_0').data, data)
part(0, 'myid', 'x')
part(1, 'myid', 'x')
await assert.rejects(close(), /atualizadas/)
assert.equal(db.get(k + '/kv/r_a_0').data, data)
await close()
assert.equal(state().phase, 'closed')
off()
console.log(
  'TR Lab OK · sessão, relógio, bloco interrompido, reenvio e fechamento',
)

// O prefixo antigo é aceito somente para sessões do TR Lab.
db.set('jogos/TLEGA', { jogo: 'tr-lab', dono: 'u' })
db.set('jogos/TLEGA/kv/session', { phase: 'closed' })
assert.equal((await N.teacherRoom('u', 'TLEGA')).phase, 'closed')
db.set('jogos/TZERO', { jogo: 'ion-race', dono: 'u' })
await assert.rejects(N.teacherRoom('u', 'TZERO'), /não encontrada/)
