import { isDeepStrictEqual } from 'node:util'
import { Firestore } from '@google-cloud/firestore'
import { getVercelOidcToken } from '@vercel/oidc'
import { initializeApp } from 'firebase-admin/app'
import { getAuth } from 'firebase-admin/auth'
import { GoogleAuth, IdentityPoolClient } from 'google-auth-library'
import { mergeStatus, readStatus, type GameRules, type PlayStatus } from '../src/playStatus.ts'

function database(projectId: string) {
  if (process.env.FIRESTORE_EMULATOR_HOST) return new Firestore({ projectId })
  const provider = process.env.GOOGLE_WORKLOAD_PROVIDER
  if (!provider || !/^projects\/\d+\/locations\/global\/workloadIdentityPools\/[\w-]+\/providers\/[\w-]+$/.test(provider)) {
    throw new Error('Missing or invalid Google workload provider')
  }
  const authClient = new IdentityPoolClient({
    audience: `//iam.googleapis.com/${provider}`,
    subject_token_type: 'urn:ietf:params:oauth:token-type:jwt',
    token_url: 'https://sts.googleapis.com/v1/token',
    subject_token_supplier: {
      getSubjectToken: () => getVercelOidcToken({ audience: `https://iam.googleapis.com/${provider}` }),
    },
    scopes: ['https://www.googleapis.com/auth/datastore'],
  })
  return new Firestore({ projectId, preferRest: true, auth: new GoogleAuth({ projectId, authClient }) })
}

export function firebase(projectId: string, games: GameRules[]) {
  const emulated = process.env.FIREBASE_AUTH_EMULATOR_HOST || process.env.FIRESTORE_EMULATOR_HOST
  if (emulated && (process.env.VERCEL || projectId !== 'demo-online-games' ||
    process.env.FIREBASE_AUTH_EMULATOR_HOST !== '127.0.0.1:9099' || process.env.FIRESTORE_EMULATOR_HOST !== '127.0.0.1:8080')) {
    throw new Error('Only the isolated local test project can use emulators')
  }
  const auth = getAuth(initializeApp({ projectId }))
  const db = database(projectId)
  const read = (data: unknown) => data === undefined ? { modes: {}, stages: {} } : readStatus(data, games)
  return {
    async identify(idToken: string) {
      try {
        const { uid, firebase } = await auth.verifyIdToken(idToken)
        const provider = firebase.sign_in_provider
        if (!['google.com', 'microsoft.com'].includes(provider) || !uid || uid.includes('/')) return null
        return { uid, provider }
      } catch (error) {
        if (error instanceof Error && 'code' in error &&
          ['auth/argument-error', 'auth/invalid-id-token', 'auth/id-token-expired', 'auth/id-token-revoked'].includes(String(error.code))) {
          return null
        }
        throw error
      }
    },
    async progress(uid: string, changes?: PlayStatus) {
      const ref = db.collection('progress').doc(uid)
      if (!changes) return read((await ref.get()).data())
      return db.runTransaction(async tx => {
        const stored = read((await tx.get(ref)).data())
        const merged = mergeStatus(stored, changes, games)
        if (!isDeepStrictEqual(stored, merged)) tx.set(ref, merged)
        return merged
      }, { maxAttempts: 3 })
    },
    async probe() {
      // A missing document also confirms connectivity and read permission. Never sample a player.
      await db.doc('system/health').get()
    },
  }
}

export function production(games: GameRules[]) {
  const project = process.env.FIREBASE_PROJECT_ID
  if (!project || process.env.VERCEL_ENV !== 'production') throw new Error('Production Firebase is not configured')
  return firebase(project, games)
}
