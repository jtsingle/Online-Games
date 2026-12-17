import { initializeApp } from 'firebase/app'
import {
  browserPopupRedirectResolver, browserSessionPersistence, connectAuthEmulator, GoogleAuthProvider,
  initializeAuth, OAuthProvider, onAuthStateChanged, signInWithPopup, signOut, type User,
} from 'firebase/auth'
import { connectFirestoreEmulator, doc, getDoc, getFirestore, runTransaction, type DocumentSnapshot } from 'firebase/firestore/lite'
import { games } from './library'
import type { Game, Outcome } from './model'
import { mergeStatus, readStatus, record, type PlayStatus } from './progress'

const projectId = import.meta.env.VITE_FIREBASE_PROJECT_ID
const app = initializeApp({
  projectId, authDomain: `${projectId}.firebaseapp.com`,
  appId: import.meta.env.VITE_FIREBASE_APP_ID,
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
})
const auth = initializeAuth(app, { persistence: browserSessionPersistence })
const db = getFirestore(app)
if (import.meta.env.DEV && import.meta.env.MODE === 'emulator' && projectId === 'demo-online-games') {
  connectAuthEmulator(auth, 'http://127.0.0.1:9099', { disableWarnings: true })
  connectFirestoreEmulator(db, '127.0.0.1', 8080)
}

export type Provider = 'google' | 'microsoft'

export async function login(kind: Provider) {
  const provider = kind === 'google'
    ? new GoogleAuthProvider().setCustomParameters({ prompt: 'select_account' })
    : new OAuthProvider('microsoft.com').setCustomParameters({ prompt: 'select_account', tenant: 'consumers' })
  await signInWithPopup(auth, provider, browserPopupRedirectResolver)
}

export const logout = () => signOut(auth)

const empty = (): PlayStatus => ({ modes: {}, stages: {} })
const hasEdits = (changes: PlayStatus) => Object.keys(changes.stages).length > 0
const read = (snapshot: DocumentSnapshot) => snapshot.exists() ? readStatus(snapshot.data(), games) : empty()

async function exchange(uid: string, changes: PlayStatus) {
  if (auth.currentUser?.uid !== uid) throw new Error('The account changed')
  const ref = doc(db, 'progress', uid)
  if (!hasEdits(changes)) return read(await getDoc(ref))
  return runTransaction(db, async transaction => {
    const remote = read(await transaction.get(ref))
    const status = mergeStatus(remote, changes, games)
    transaction.set(ref, status)
    return status
  })
}

export type Account = {
  uid: string
  name: string
  status?: PlayStatus
  saving: boolean
  error: string
  play: (game: Game, mode: number, level: number, outcome?: Outcome) => void
  sync: () => void
}

// A round can finish before its start saves. Serialize writes and retain only unconfirmed changes.
function openSave(user: User, notify: (account: Account) => void) {
  const { uid } = user
  const key = `online-games:pending:${projectId}:${uid}`
  let closed = false
  let pending = empty()
  let sending = empty()
  let cacheError = ''
  const account: Account = {
    uid, name: user.displayName || user.email || 'Player', saving: false, error: '',
    play(game, mode, level, outcome) {
      if (closed || !account.status) throw new Error('No active save')
      const next = record(account.status, game, mode, level, outcome)
      account.status = next
      const id = `${game.id}:${mode}`
      pending.modes[game.id] = mode
      pending.stages[id] = next.stages[id]
      cache()
      publish()
      void sync()
    },
    sync,
  }
  function publish() {
    if (!closed) notify({ ...account, error: account.error || cacheError })
  }
  function unsaved(): PlayStatus {
    return {
      modes: { ...sending.modes, ...pending.modes },
      stages: { ...sending.stages, ...pending.stages },
    }
  }
  function cache() {
    try {
      const edits = unsaved()
      if (hasEdits(edits)) localStorage.setItem(key, JSON.stringify(edits))
      else localStorage.removeItem(key)
      cacheError = ''
    } catch {
      cacheError = 'Device storage is unavailable. Keep this tab open until progress syncs.'
    }
  }
  async function sync() {
    if (closed || account.saving) return
    account.saving = true
    account.error = ''
    sending = pending
    pending = empty()
    publish()
    try {
      const confirmed = await exchange(uid, sending)
      if (closed) return
      account.status = mergeStatus(confirmed, pending, games)
      sending = empty()
      cache()
    } catch {
      if (closed) return
      pending = unsaved()
      sending = empty()
      account.error = account.status
        ? 'Progress has not synced. Check your connection and try again.'
        : 'Could not load your progress. Retry or sign out to play as a guest.'
    }
    account.saving = false
    publish()
    if (!account.error && hasEdits(pending)) void sync()
  }
  try {
    const text = localStorage.getItem(key)
    if (text) pending = readStatus(JSON.parse(text), games)
  } catch {
    cacheError = 'Could not read pending progress on this device.'
  }
  void sync()
  window.addEventListener('online', sync)
  return () => {
    closed = true
    window.removeEventListener('online', sync)
  }
}

export function watch(notify: (account?: Account) => void) {
  let close: (() => void) | undefined
  const unsubscribe = onAuthStateChanged(auth, user => {
    close?.()
    if (user) close = openSave(user, notify)
    else notify()
  })
  return () => { unsubscribe(); close?.() }
}
