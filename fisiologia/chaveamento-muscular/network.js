import * as E from './engine.js?v=1.2.0'

// O professor é a autoridade da partida. Os aparelhos enviam pedidos; só o
// proprietário autorizado grava o estado, a projeção e as visões individuais.
// Usa o contrato de salas do DERIVA, sem ampliar as permissões do projeto.
const CONFIG = {
  apiKey: 'AIzaSyCDpYpar6S9X1uQvjm8yf4WXJGxXHxZLNM',
  authDomain: 'atividades-extras-e40b6.firebaseapp.com',
  projectId: 'atividades-extras-e40b6',
  storageBucket: 'atividades-extras-e40b6.firebasestorage.app',
  messagingSenderId: '220943378937',
  appId: '1:220943378937:web:7c24574644d58a760bf528',
}
const SDK = 'https://www.gstatic.com/firebasejs/11.10.0/firebase-'
const GAME = 'chaveamento-muscular'
let fs, db, au, auth, ready

export function boot() {
  if (!ready) ready = Promise.all(['app', 'auth', 'firestore'].map(lib => import(SDK + lib + '.js'))).then(async ([apps, a, f]) => {
    const app = apps.initializeApp(CONFIG, GAME)
    au = a; fs = f
    db = f.initializeFirestore(app, { experimentalAutoDetectLongPolling: true })
    auth = a.getAuth(app)
    await auth.authStateReady()
  }).catch(error => { ready = null; throw error })
  return ready
}

const doc = path => fs.doc(db, path)
const get = async path => (await fs.getDocFromServer(doc(path))).data()
// Salas de jogo do padrão Sala de Aula: coleção própria 'jogos' (as Operações ficam em 'salas').
const colecao = 'salas-chaveamento-muscular'
const anteriores = new Set()
const root = codigo => (anteriores.has(codigo) ? 'jogos' : colecao) + '/' + codigo
const mem = code => root(code) + '/kv/chave'
export const pub = code => root(code) + '/pub/chave'
export const view = (code, uid) => root(code) + '/visoes/' + uid
const encode = value => ({ j: JSON.stringify(value) })
const decode = value => value?.j ? JSON.parse(value.j) : null
const personal = (state, person) => E.personView(state, person)
const publicState = (state, time) => ({ ...E.project(state), hostAt: time })
const expectedUser = uid => {
  if (!uid || auth.currentUser?.uid !== uid) throw Error('Sua identificação mudou. Entre novamente na sala.')
}

export async function signOut() { await boot(); await au.signOut(auth) }

export async function teacher() {
  await boot()
  let user = auth.currentUser
  if (!user || user.isAnonymous) user = (await au.signInWithPopup(auth, new au.GoogleAuthProvider())).user
  const allowed = await get('config/mestres').catch(error => {
    if (error.code !== 'permission-denied') throw error
  })
  if (!user.emailVerified || !allowed?.emails?.includes(user.email)) {
    await au.signOut(auth)
    throw Error('Conta sem autorização para conduzir. Entre com a conta Google docente cadastrada para o Deriva.')
  }
  if(typeof window !== 'undefined') await import('../inatividade.mjs').then(m => m.limparSalas(fs, db, user.uid))
  return user.uid
}

export async function identify() {
  await boot()
  if (!auth.currentUser) await au.signInAnonymously(auth)
  return auth.currentUser.uid
}

export async function check(code) {
  await boot()
  if (!/^[A-Z0-9]{5}$/.test(code)) throw Error('Código incompleto. Confira os cinco caracteres.')
  const atual = await get(colecao + '/' + code)
  const meta = atual || await get('jogos/' + code)
  if (!meta || meta.jogo !== GAME) throw Error('Sala do Chaveamento Muscular não encontrada. Confira o código.')
  if (!atual) anteriores.add(code)
  else anteriores.delete(code)
  return meta
}

// Presença do telão: ele carimba a hora; o painel do professor confere se está recente.
export async function beacon(code) { await boot(); await fs.setDoc(doc(root(code) + '/presenca/telao'), { em: fs.serverTimestamp() }) }
export function watchTelao(code, callback, fail) {
  return fs.onSnapshot(doc(root(code) + '/presenca/telao'), snapshot => {
    const t = snapshot.data()?.em
    callback(t?.toMillis ? t.toMillis() : 0)
  }, fail)
}
export async function request(code, uid, message) {
  await boot(); expectedUser(uid)
  if (!/^[A-Z0-9]{5}$/.test(code)) throw Error('Código de sala inválido.')
  if (!message || !['enter', 'ping', 'pick', 'reaction'].includes(message.cmd)) throw Error('Pedido inválido.')
  const payload = encode(message)
  if (payload.j.length > 4000) throw Error('Pedido inválido.')
  await fs.addDoc(fs.collection(db, root(code) + '/pedidos'), {
    uid, tipo: message.cmd === 'enter' ? 'entrar' : 'aluno', ...payload, em: fs.serverTimestamp(),
  })
}

export function watch(path, callback, fail) {
  return fs.onSnapshot(doc(path), { includeMetadataChanges: true }, snapshot => {
    if (snapshot.metadata.fromCache || snapshot.metadata.hasPendingWrites) return
    try { callback(decode(snapshot.data())) } catch (error) { fail(error) }
  }, fail)
}

export async function create(cfg, uid) {
  await boot(); expectedUser(uid)
  for (let attempt = 0; attempt < 6; attempt++) {
    const random = crypto.getRandomValues(new Uint32Array(5))
    const code = 'C' + [...random.slice(1)].map(n => 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'[n % 32]).join('')
    const state = E.fresh(cfg, random[0])
    const created = await fs.runTransaction(db, async transaction => {
      if (anteriores.has(code)) return false
      const ref = doc(root(code))
      if ((await transaction.get(ref)).exists()) return false
      transaction.set(ref, { jogo: GAME, dono: uid, em: fs.serverTimestamp() })
      return true
    })
    if (!created) continue
    // Separado da reserva porque as regras genéricas verificam o dono na sala já existente.
    const batch = fs.writeBatch(db)
    batch.set(doc(mem(code)), encode(state))
    batch.set(doc(pub(code)), encode(publicState(state, Date.now())))
    await batch.commit()
    return code
  }
  throw Error('Não foi possível reservar um código. Tente criar a sala novamente.')
}

// Uma concessão por sala impede duas abas docentes de processarem a mesma fila.
// Pedido, estado e confirmação são consumidos na mesma transação; a releitura
// dos pedidos no servidor impede reaplicar uma cópia antiga do listener.
export async function host(code, uid, onState, fail) {
  await boot(); expectedUser(uid)
  const meta = await check(code)
  if (meta.dono !== uid) throw Error('Só o professor que criou a sala pode retomá-la.')
  const ref = doc(mem(code))
  const session = crypto.getRandomValues(new Uint32Array(4)).join('-')
  const marker = doc(root(code) + '/kv/clock')
  const before = Date.now()
  await fs.setDoc(marker, { em: fs.serverTimestamp() })
  const after = Date.now()
  const offset = (await fs.getDocFromServer(marker)).data().em.toMillis() - (before + after) / 2
  const clock = () => Math.round(Date.now() + offset)
  let state = await fs.runTransaction(db, async transaction => {
    const saved = (await transaction.get(ref)).data()
    const initial = decode(saved)
    if (!initial) throw Error('A sala ainda está sendo preparada. Tente retomá-la em alguns segundos.')
    if (!['end', 'lobby'].includes(initial.phase) && !initial.paused) E.control(initial, 'pause', clock())
    transaction.set(ref, { ...encode(initial), session })
    transaction.set(doc(pub(code)), encode(publicState(initial, clock())))
    for (const [key, person] of Object.entries(initial.people)) {
      const id = key.slice(2)
      transaction.set(doc(view(code, id)), { uid: id, ...encode(personal(initial, person)) })
    }
    return initial
  })

  let running = false, closed = false, wakeup, stopInbox = () => {}, stopLease = () => {}
  let lastPublic = clock()
  const inbox = new Map(), commands = []
  const report = () => onState(state, clock)
  const collection = fs.collection(db, root(code) + '/pedidos')
  // A leitura de fechamento usa um alvo distinto do listener de chegada, para
  // obter uma consulta ao servidor, sem reutilizar sua última fotografia.
  const confirmedRequests = fs.query(collection, fs.orderBy('em'))
  function schedule(milliseconds = 80) {
    if (!wakeup && !closed) wakeup = setTimeout(() => { wakeup = null; flush() }, milliseconds)
  }
  function prioritizeTimeout() {
    const now = clock()
    if (state.phase === 'end' || !E.durationExpired(state, now)) return false
    // O limite global não pausa com a rodada. Desde o corte, nenhum comando
    // abre outra fase. Os 800 ms servem só para receber pedidos já confirmados;
    // o motor continua rejeitando timestamps iguais ou posteriores ao limite.
    const pending = commands.find(item => item.cmd === 'timeout')
    commands.length = 0
    if (now >= state.deadlineAt + 800) commands.push(pending || {
      cmd: 'timeout', arg: null, seq: state.seq, automatic: true,
      fingerprint: JSON.stringify(['timeout', null, state.seq]),
    })
    return true
  }
  function command(cmd, arg = null, automatic = false) {
    if (closed) return
    if (prioritizeTimeout()) { if (commands.length) schedule(0); return }
    const fingerprint = JSON.stringify([cmd, arg, state.seq])
    if (commands.some(item => item.fingerprint === fingerprint)) return
    commands.push({ cmd, arg, seq: state.seq, automatic, fingerprint })
    schedule(0)
  }
  function remember(snapshot) {
    for (const item of snapshot.docs) {
      const data = item.data()
      if (data.em?.toMillis) inbox.set(item.id, { ref: item.ref, at: data.em.toMillis() })
    }
  }
  async function flush() {
    if (closed || running) return
    prioritizeTimeout()
    if (!commands.length && !inbox.size) return
    running = true
    let packets = [], action
    try {
      // Antes de fechar uma pergunta, leia a fila já confirmada pelo servidor.
      // Assim um listener lento não transforma uma resposta no prazo em omissão.
      if (['next', 'finish', 'timeout'].includes(commands[0]?.cmd)) remember(await fs.getDocsFromServer(confirmedRequests))
      packets = [...inbox.values()].sort((a, b) => a.at - b.at).slice(0, 80)
      // Lotes maiores são drenados antes de aplicar avanço/encerramento.
      action = inbox.size <= 80 ? commands[0] : null
      let published = false
      const updated = await fs.runTransaction(db, async transaction => {
        const reads = await Promise.all([transaction.get(ref), ...packets.map(packet => transaction.get(packet.ref))])
        const saved = reads[0].data()
        if (saved?.session !== session) throw Error('O painel foi retomado em outra aba.')
        const current = decode(saved), views = new Map()
        let changed = false, shared = false, allViews = false
        const stamped = reads.slice(1).map((snapshot, i) => ({ snapshot, packet: packets[i] }))
          .filter(item => item.snapshot.exists())
          .sort((a, b) => (a.snapshot.data().em?.toMillis?.() || 0) - (b.snapshot.data().em?.toMillis?.() || 0))
        for (const { snapshot, packet } of stamped) {
          transaction.delete(packet.ref)
          const data = snapshot.data(), at = data.em?.toMillis?.(), id = data.uid
          if (typeof id !== 'string' || !Number.isFinite(at)) continue
          let message
          try { message = decode(data) } catch { continue }
          if (!message || typeof message !== 'object') continue
          const key = E.idFor(id), person = current.people[key]
          if (message.cmd === 'enter') {
            const wasAssigned = current.assigned
            const error = E.enter(current, id, message, at)
            views.set(id, error ? { error } : personal(current, current.people[key]))
            if (!error) {
              changed = true; shared = true
              // Uma nova entrada pode invalidar o sorteio. Atualize os aparelhos
              // já presentes apenas nessa transição, sem regravar toda a turma
              // para cada entrada inicial.
              if (wasAssigned && !current.assigned) allViews = true
            }
          } else if (message.cmd === 'ping' && person && !person.out) {
            person.last = Math.max(person.last, at); changed = true
          } else if (['pick', 'reaction'].includes(message.cmd) && person && !person.out) {
            const accepted = E.answer(current, id, message, at)
            if (accepted) changed = true
            views.set(id, accepted ? personal(current, person) : { ...personal(current, person), rejected: String(message.key).slice(0,80) })
          }
        }
        if (action && (action.cmd === 'timeout' || action.seq === current.seq)) {
          const { cmd, arg, automatic } = action
          if (cmd === '_heartbeat') shared = true
          else if (cmd === 'timeout') {
            if (clock() >= current.deadlineAt + 800 && E.control(current, cmd, clock(), arg)) changed = shared = allViews = true
          } else if (!E.durationExpired(current, clock()) && !(automatic && (current.paused || E.left(current, clock()) > 0))) {
            if (E.control(current, cmd, clock(), arg)) changed = shared = allViews = true
          }
        }
        if (changed) {
          current.rev++
          transaction.set(ref, { ...encode(current), session })
        }
        if (shared) {
          transaction.set(doc(pub(code)), encode(publicState(current, clock())))
          published = true
        }
        if (allViews) for (const [key, person] of Object.entries(current.people)) views.set(key.slice(2), personal(current, person))
        // Removido na espera continua recebendo a devolutiva explícita de retirada.
        if (action?.cmd === 'out' && typeof action.arg === 'string' && !current.people[action.arg]) views.set(action.arg.slice(2), { out: true })
        for (const [id, value] of views) transaction.set(doc(view(code, id)), { uid: id, ...encode(value) })
        return current
      })
      state = updated
      if (published) lastPublic = clock()
      for (const packet of packets) inbox.delete(packet.ref.id)
      if (action) {
        const index = commands.indexOf(action)
        if (index >= 0) commands.splice(index, 1)
      }
      report()
    } catch (error) {
      if (/outra aba/.test(error.message) || error.code === 'permission-denied') {
        closed = true; stopInbox(); stopLease()
      }
      fail(error)
      if (!closed) schedule(1800)
    } finally {
      running = false
      if (inbox.size || commands.length) schedule(40)
    }
  }
  stopInbox = fs.onSnapshot(collection, snapshot => {
    for (const change of snapshot.docChanges()) {
      if (change.type === 'removed') continue
      const data = change.doc.data()
      if (data.em?.toMillis) inbox.set(change.doc.id, { ref: change.doc.ref, at: data.em.toMillis() })
    }
    schedule()
  }, fail)
  stopLease = fs.onSnapshot(ref, snapshot => {
    if (!snapshot.metadata.fromCache && snapshot.data()?.session !== session && !closed) {
      closed = true; stopInbox(); fail(Error('O painel foi retomado em outra aba.'))
    }
  }, fail)
  if(typeof window !== 'undefined') import('../inatividade.mjs').then(m =>
    m.acompanhar(fs, db, root(code), uid, 'dono', () => !closed && state.phase !== 'end'))
  const tick = setInterval(() => {
    if (closed || running) return
    if (prioritizeTimeout()) { if (commands.length) schedule(0); return }
    if (clock() - lastPublic > 12000 && state.phase !== 'end') command('_heartbeat')
    if (state.paused || ['end', 'lobby', 'stage'].includes(state.phase)) return
    if (state.phase === 'feedback' && !state.cfg.auto) return
    if (E.left(state, clock()) === 0 && E.elapsed(state, clock()) >= state.limit + (E.active(state) ? 800 : 0)) command('next', null, true)
  }, 150)
  report()
  return {
    command,
    close() { closed = true; stopInbox(); stopLease(); clearInterval(tick); clearTimeout(wakeup) },
  }
}
