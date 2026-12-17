import { CloudCheck, CloudOff, CloudUpload, LogOut, RefreshCw, UserRound } from 'lucide-react'
import { useState } from 'react'
import type { Account, Provider } from '../cloud'
import { Panel } from './ui/dialog'

type Cloud = typeof import('../cloud')

type Props = {
  client?: Cloud
  account?: Account
  close: () => void
}

function message(reason: unknown) {
  const code = reason instanceof Error && 'code' in reason ? reason.code : ''
  switch (code) {
    case 'auth/popup-closed-by-user':
    case 'auth/cancelled-popup-request': return 'Sign-in canceled. Your guest progress is unchanged.'
    case 'auth/popup-blocked': return 'Allow pop-ups for this site in your browser, then try again.'
    case 'auth/account-exists-with-different-credential': return 'Use the sign-in method you first used with this email.'
    case 'auth/network-request-failed': return 'Check your internet connection and try again.'
    default: return 'Could not sign in. Try again or keep playing as a guest.'
  }
}

export function AccountPanel({ client, account, close }: Props) {
  const [busy, wait] = useState(false)
  const [error, report] = useState('')
  async function connect(provider?: Provider) {
    if (!client || busy) return
    wait(true)
    report('')
    try {
      if (provider) await client.login(provider)
      else await client.logout()
    } catch (reason) {
      report(provider ? message(reason) : 'Could not sign out. Please try again.')
    } finally {
      wait(false)
    }
  }
  return (
    <Panel title={account ? 'Your progress' : 'Sign in'} close={busy || (account && !account.status) ? undefined : close}>
      {account ? (
        <>
          <div className="account-summary">
            <UserRound aria-hidden />
            <strong>{account.name}</strong>
          </div>
          <p role="status" className="sync-status">
            {account.error ? <CloudOff /> : account.saving ? <CloudUpload /> : <CloudCheck />}
            {account.error || (account.saving ? 'Syncing progress…' : 'Progress saved to your account.')}
          </p>
          <button className="secondary" disabled={account.saving || busy} onClick={account.sync}>
            <RefreshCw size={18} />{account.error ? 'Retry' : 'Sync now'}
          </button>
          <p className="tip">Use the same account on your other devices. Sign out before sharing this device.</p>
          <button className="plain" disabled={busy} onClick={() => connect()}><LogOut size={18} />Sign out</button>
        </>
      ) : (
        <>
          <p>Save completed levels, next levels, best scores and game modes across devices.</p>
          <p className="tip">For parents: Firebase handles sign-in and receives your provider profile. Guest progress stays separate. Favorites and settings stay on this device.</p>
          {client ? (
            <>
              <button className="secondary" disabled={busy} onClick={() => connect('google')}>Sign in with Google</button>
              {import.meta.env.VITE_FIREBASE_MICROSOFT === 'true' &&
                <button className="secondary" disabled={busy} onClick={() => connect('microsoft')}>Sign in with Microsoft</button>}
              {busy && <p role="status">Finish signing in in the new window.</p>}
            </>
          ) : <p role="alert">Sign-in is unavailable. Reload the page to try again.</p>}
          <button className="plain" disabled={busy} onClick={close}>Play as guest</button>
        </>
      )}
      {error && <p className="warning" role="alert">{error}</p>}
    </Panel>
  )
}
