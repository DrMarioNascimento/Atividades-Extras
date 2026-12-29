import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
// Executar com Node 24. As mesmas funções de sala rodam com documentos em memória.
// O teste remove a inicialização dos SDKs. Não há acesso a projetos ou salas reais.
const source = (path) => new URL('../fisiologia/' + path, import.meta.url)
const read = (path) => readFileSync(source(path), 'utf8')
const networks = new Map()
async function network(game, unit) {
  const key = game + unit
  if (!networks.has(key)) {
    const js = read(game + '/network.js')
    const start = js.indexOf('export function boot('),
      end = js.indexOf('const doc', start)
    assert.ok(start > 0 && end > start)
    const module =
      js
        .slice(0, start)
        .replace('./engine.js', source(game + '/engine.js').href) +
      'export function boot(){}; export function loadAdapter(adapter){db={};fs=adapter;auth={currentUser:{uid:"teacher"}}}\n' +
      js.slice(end)
    networks.set(
      key,
      import(
        'data:text/javascript;base64,' +
          Buffer.from(module).toString('base64') +
          '#' +
          key
      ),
    )
  }
  return networks.get(key)
}
globalThis.document = { body: { dataset: { unit: '4' } } }
const log = [],
  todo = []
let tick, unit
let t = 10000000
Date.now = () => t
globalThis.setTimeout = (cb, ms) => {
  let x = { cb, ms }
  todo.push(x)
  return x
}
globalThis.clearTimeout = (x) => {
  if (x) x.skip = true
}
globalThis.setInterval = (fn) => {
  tick = fn
  return 1
}
globalThis.clearInterval = () => {}
async function drain() {
  let n = 0
  while (todo.length) {
    if (n++ > 40) throw Error('loop')
    let item = todo.shift()
    if (!item.skip) {
      item.cb()
      await new Promise((r) => setImmediate(r))
    }
  }
}
async function test(gm, n, variant) {
  const ion = gm === 'ion-race',
    vr = gm === 'var',
    ch = !ion && !vr
  const E = await import(source(gm + '/engine.js')),
    N = await network(gm, unit)
  const prefix = 'jogos/ABCDE',
    mem = prefix + '/kv/' + (ion ? 'ion' : vr ? 'var' : 'chave')
  const cfg = {
    seats: n,
    sec: 30,
    read: 10,
    review: 15,
    display: 'celular',
    count: 4,
    mode: 1,
    unit,
    n: 5,
    time: [30, 10, 20, 25, 40, 15, 30],
    manual: false,
    teamSize: 5,
    format: 'placement',
    minutes: 25,
  }
  const st = E.fresh(cfg, 42),
    people = Array.from({ length: n }, (_, i) => 'user' + i)
  for (let [i, u] of people.entries()) {
    let error = E.enter(
      st,
      u,
      { name: 'Aluno ' + i, icon: i % (E.icons?.length || 40) },
      t - 500,
    )
    if (error) throw Error(error + ' ' + i)
  }
  const store = new Map([
    [
      prefix,
      {
        jogo: vr
          ? { 2: 'var-musculo', 4: 'var-coracao', 5: 'var-folego' }[unit]
          : gm,
        dono: 'teacher',
      },
    ],
    [mem, { j: JSON.stringify(st) }],
  ])
  const stamp = (at) => ({ toMillis: () => at })
  const get = (ref) => {
    let value = store.get(ref.p)
    return {
      id: ref.id,
      ref,
      data: () => value,
      exists: () => value !== undefined,
    }
  }
  const ref = (_, p) => ({ p, id: p.split('/').at(-1) })
  let onPackets,
    stopped = false
  const errors = []
  const adapter = {
    doc: ref,
    collection: ref,
    orderBy: (x) => x,
    query: (x) => x,
    serverTimestamp: () => stamp(t),
    getDocFromServer: get,
    setDoc: (ref, data) => store.set(ref.p, data),
    onSnapshot: (r, cb) => {
      if (r.p.endsWith('/pedidos')) onPackets = cb
      return () => {}
    },
    getDocsFromServer: async (r) => ({
      docs: [...store.keys()]
        .filter((p) => p.startsWith(r.p + '/'))
        .map((p) => get(ref(null, p))),
    }),
    runTransaction: async (_, cb) => {
      let ops = []
      let value = await cb({
        get,
        set: (r, v) => ops.push(() => store.set(r.p, v)),
        delete: (r) => ops.push(() => store.delete(r.p)),
      })
      ops.forEach((fn) => fn())
      return value
    },
  }
  N.loadAdapter(adapter)
  let host = await N.host(
    'ABCDE',
    'teacher',
    () => {},
    (err) => {
      errors.push(err)
      console.error(err)
      throw err
    },
  )
  const state = () => JSON.parse(store.get(mem).j)
  async function cmd(c) {
    host.command(c)
    await drain()
  }
  await cmd('draw')
  await cmd(vr ? 'next' : 'start')
  if (ion) await cmd('next')
  const s = state()
  assert.equal(s.phase, ion ? 'side' : vr ? 'election' : 'question')
  const eligible = people.filter(
    (id) => !ch || s.playingTeams.includes(s.people[E.idFor(id)].team),
  )
  const evt = [],
    votes = []
  const packet = (u, msg, at) => {
    const r = ref(null, prefix + '/pedidos/r' + evt.length)
    store.set(r.p, { uid: u, j: JSON.stringify(msg), em: stamp(at) })
    evt.push({ type: 'added', doc: get(r) })
  }
  const notify = (ar) => onPackets({ docChanges: () => ar })
  t += s.limit - 150
  if (variant === 'pings')
    for (const u of people) packet(u, { cmd: 'ping' }, t - 100)
  for (let u of eligible) {
    let p = s.people[E.idFor(u)]
    let m = vr
      ? { cmd: 'pick', key: E.choices(s, p)[0][0], seq: s.seq }
      : { cmd: 'pick', pick: 0, key: ion ? E.task(s, p).key : s.current.key }
    votes.push([u, m])
    packet(u, m, t)
  }
  if (variant === 'duplicate') for (let [u, m] of votes) packet(u, m, t + 1)
  const delay = ['late', 'restart'].includes(variant) ? 1 : 0
  notify(evt.slice(0, evt.length - delay))
  if (variant !== 'pings') await drain()
  if (variant === 'restart') {
    host.close()
    t += 40
    host = await N.host(
      'ABCDE',
      'teacher',
      () => {},
      (err) => {
        throw err
      },
    )
    notify(evt.slice(-1))
    await drain()
    await cmd(vr ? 'pause' : 'resume')
  }
  t += 1050
  tick()
  await drain()
  if (variant === 'late') {
    notify(evt.slice(-delay))
    await drain()
  }
  const end = state()
  assert.notEqual(end.phase, s.phase)
  let ok = eligible.filter((id) => {
    const p = end.people[E.idFor(id)]
    return vr ? p.electionVote != null : Object.keys(p.log).length === 1
  }).length
  let left = [...store.keys()].filter((k) => k.includes('/pedidos/')).length
  assert.equal(ok, eligible.length, gm + ' ' + variant + ' ' + n)
  assert.equal(left, 0)
  assert.equal(errors.length, 0)
  log.push({
    gm,
    unit: vr ? unit : null,
    n,
    variant,
    eligible: eligible.length,
    events: evt.length,
    ok,
    left,
    errors: errors.length,
  })
  host.close()
}
for (unit of [2, 4, 5]) {
  document.body.dataset.unit = String(unit)
  for (const gm of unit === 4
    ? ['ion-race', 'var', 'chaveamento-muscular']
    : ['var'])
    for (const n of [35, 50, gm == 'var' ? 70 : gm == 'ion-race' ? 80 : 64])
      for (let v of ['normal', 'duplicate', 'late', 'pings', 'restart'])
        await test(gm, n, v)
}
assert.equal(log.length, 75)
console.log(
  log.length,
  'cenários de fila concluídos,',
  log.reduce((n, row) => n + row.ok, 0),
  'escolhas preservadas.',
)
for (const gm of ['ion-race', 'var', 'chaveamento-muscular']) {
  const E = await import(source(gm + '/engine.js'))
  const ion = gm === 'ion-race',
    vr = gm === 'var',
    ch = !ion && !vr
  const start = 10_000_000
  const cfg = {
    seats: 35,
    sec: 30,
    read: 10,
    review: 15,
    display: 'celular',
    count: 4,
    mode: 1,
    unit: 4,
    n: 5,
    time: [30, 10, 20, 25, 40, 15, 30],
    manual: false,
    teamSize: 5,
    format: 'placement',
    minutes: 25,
  }
  const s = E.fresh(cfg, 42)
  const uids = Array.from({ length: 35 }, (_, i) => 'user' + i)
  for (const [i, id] of uids.entries())
    assert.ok(
      !E.enter(
        s,
        id,
        { name: 'Aluno ' + i, icon: i % (E.icons?.length || 40) },
        start - 50,
      ),
    )
  for (const cmd of ion
    ? ['draw', 'start', 'next']
    : ['draw', vr ? 'next' : 'start'])
    assert.ok(E.control(s, cmd, start))
  const uid = uids.find(
      (id) => !ch || s.playingTeams.includes(s.people[E.idFor(id)].team),
    ),
    p = s.people[E.idFor(uid)]
  const msg = vr
    ? { cmd: 'pick', key: E.choices(s, p)[0][0], seq: s.seq }
    : { cmd: 'pick', pick: 0, key: ion ? E.task(s, p).key : s.current.key }
  const accept = (state, time) =>
    E.answer(structuredClone(state), uid, msg, time)
  assert.equal(accept(s, start - 1), false)
  assert.equal(accept(s, start + s.limit), true)
  assert.equal(accept(s, start + s.limit + 1), false)
  if (ch) {
    let q = structuredClone(s)
    q.deadlineAt = start + 500
    assert.equal(accept(q, start + 499), true)
    assert.equal(accept(q, start + 500), false)
    assert.ok(E.control(q, 'pause', start + 200))
    assert.equal(E.control(q, 'resume', start + 502), false)
    assert.ok(E.control(q, 'timeout', start + 1400))
    assert.equal(q.phase, 'end')
  }
  assert.ok(E.control(s, 'pause', start + 90))
  assert.equal(accept(s, start + 50), true)
  assert.equal(accept(s, start + 100), false)
  assert.ok(E.control(s, vr ? 'pause' : 'resume', start + 150))
  assert.ok(E.control(s, 'pause', start + 190))
  assert.ok(E.control(s, vr ? 'pause' : 'resume', start + 230))
  for (const [ms, valid] of [
    [50, true],
    [110, false],
    [156, true],
    [202, false],
    [240, true],
    [s.limit + 101, false],
  ])
    assert.equal(accept(s, start + ms), valid)
  if (vr) {
    for (const mode of ['manual', 'timed']) {
      const st = structuredClone(s)
      E.control(st, 'mode', start + 300, mode)
      for (const ph of [
        'election',
        'theme',
        'read',
        'prepare',
        'act',
        'vote',
        'feedback',
      ]) {
        assert.equal(st.phase, ph)
        for (const id of uids) {
          const p = st.people[E.idFor(id)],
            op = E.choices(st, p)
          if (!op.length) continue
          const m = { cmd: 'pick', seq: st.seq, key: op[0][0] }
          const t = st.start + st.limit + 1000
          assert.equal(
            E.answer(structuredClone(st), id, m, t),
            mode === 'manual',
          )
          assert.ok(E.answer(st, id, m, st.start + 500))
          assert.equal(E.answer(st, id, m, st.start + 600), false)
        }
        if (ph !== 'feedback')
          assert.ok(E.control(st, 'next', st.start + st.limit + 1100))
      }
    }
  }
  console.log(gm, 'OK')
}

const entries = JSON.parse(read('../prisma/catalog.json')).entries
const rooms = new Set(
  entries
    .filter((e) => e.status === 'ready' && e.mode === 'sala')
    .map((e) => e.id),
)
for (const id of ['comite', 'vila-etica', 'deriva-etica'])
  assert.ok(rooms.has(id))
assert.ok(!rooms.has('limiar-etico'))
