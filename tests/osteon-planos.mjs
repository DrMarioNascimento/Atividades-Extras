// Node 24. Extrai o motor e os manipuladores do arquivo publicado.
import fs from 'node:fs'
import assert from 'node:assert/strict'
{
  const str = fs.readFileSync(
    new URL('../fisiologia/construa-o-osso/index.html', import.meta.url),
    'utf8',
  )
  const js = str.slice(
    str.indexOf('(function (root, factory)'),
    str.lastIndexOf('</script>'),
  )
  new Function(js)
  const E = Function(
    'const module={};' +
      str.slice(
        str.indexOf('(function (root, factory)'),
        str.indexOf('/* QR Code'),
      ) +
      ';return module.exports',
  )()
  const fn = Function(
    'E',
    str.slice(
      str.indexOf('  function applyRequest('),
      str.indexOf('  let nextBatch = null;'),
    ) + ';return applyRequest',
  )(E)
  const s = E.solo()
  s.deadline = Date.now() - 300
  function test(a, v, id) {
    const cmd = {
      type: 'plan',
      round: s.round,
      baseRevision: v,
      commands: [{ type: 'answer', answer: a }],
    }
    return fn(
      s,
      { uid: 'solo', tipo: 'aluno', j: JSON.stringify({ a: cmd }) },
      id,
    )
  }
  assert.equal(test(1, 0, 'a'), null)
  assert.equal(test(1, 0, 'a'), null)
  assert.equal(E.privateView(s, 'solo').planRevision, 1)
  assert.equal(test(2, 1, 'b'), null)
  assert.ok(test(1, 0, 'a').error)
  assert.ok(test(3, 1, 'c').error)
  assert.equal(s.teams[0].answers.solo, 2)
  assert.equal(E.privateView(s, 'solo').planRevision, 2)
  assert.equal(E.privateView(s, 'solo').planRequest, undefined)
  const root = (c) => 'jogos/' + c,
    sessionStorage = { getItem() {}, setItem() {}, removeItem() {} },
    db = new Map(),
    snap = (k) => ({ exists: () => db.has(k), data: () => db.get(k) })
  const fake = {
    runTransaction: async (db, f) =>
      f({
        get: snap,
        set: (k, v) => db.set(k, v),
        delete: (k) => db.delete(k),
      }),
    getDoc: snap,
    serverTimestamp: () => 1,
  }
  const code = 'OTAAA',
    room = root(code),
    user = () => ({ uid: 'prof' })
  db.set(room, { jogo: 'g', dono: 'prof' })
  db.set(room + '/kv/estado', { j: JSON.stringify(s) })
  let tick,
    activeCallback,
    written = 0
  fake.addDoc = async () => {
    written++
    return { id: '01234567890123456789' }
  }
  fake.onSnapshot = (ref, cb) => {
    activeCallback = cb
    return () => {}
  }
  const get = Function(
    'E',
    'panelId',
    'user',
    'db',
    'fs',
    'root',
    'sessionStorage',
    'setTimeout',
    `
const ref=k=>k,col=k=>k,waiting=new Map(),parse=JSON.parse,requireMaster=user,info=()=>db.get(room),room="jogos/OTAAA",GAME='g',identify=()=>1
` +
      str.slice(
        str.indexOf('    function setProjection('),
        str.indexOf('    async function create(s) {'),
      ) +
      str.slice(
        str.indexOf('    async function resume(c) {'),
        str.indexOf('    async function identify() {'),
      ) +
      str.slice(
        str.indexOf('    async function send(c, tipo, j) {'),
        str.indexOf('    async function heartbeat('),
      ) +
      ';return {resume,mutate,send}',
  )
  const init = (id) =>
    get(E, id, user, db, fake, root, sessionStorage, (fn) => {
      tick = fn
    })
  const a = init('1'),
    b = init('2')
  await a.resume(code)
  await b.resume(code)
  await assert.rejects(
    a.mutate(code, (s) => null),
    /outro painel/,
  )
  await b.mutate(code, (s) => null)
  const send = () => b.send(code, 'aluno', { a: 'repetir' })
  const p = send()
  await new Promise((r) => setImmediate(r))
  tick()
  await assert.rejects(p, /Sem confirmação/)
  const q = send()
  await new Promise((r) => setImmediate(r))
  activeCallback({ exists: () => true, data: () => ({ ok: true }) })
  assert.equal(await q, true)
  assert.equal(written, 1)
  console.log(
    'OSTEON OK. Plano revisado, troca de painel e reenvio sem duplicação.',
  )
}
