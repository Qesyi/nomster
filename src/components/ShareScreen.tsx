import { useToast } from '../hooks/toast'
import { roomLink } from '../lib/links'

interface Props {
  code: string
  swiping: boolean
  onContinue: () => void
}

export function ShareScreen({ code, swiping, onContinue }: Props) {
  const { notify } = useToast()
  const link = roomLink(code)
  const canShare = typeof navigator !== 'undefined' && 'share' in navigator

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(link)
      notify('Link copied')
    } catch {
      notify('Copy failed — select the link and copy it manually')
    }
  }
  const share = () => navigator.share({ title: 'Join my Nomster room', text: `Join room ${code}`, url: link }).catch(() => {})

  return (
    <div className="screen">
      <h1>{swiping ? 'Invite someone' : 'Room ready'}</h1>
      <p className="muted">Send this link. Once they open it and start swiping too, matches show up live.</p>
      <div className="card">
        <div className="code" aria-label={`Room code ${code.split('').join(' ')}`}>{code}</div>
        <div className="linkbox">{link}</div>
        <div className="row" style={{ marginTop: 10 }}>
          <button className="secondary" onClick={copy}>Copy link</button>
          {canShare && <button className="secondary" onClick={share}>Share…</button>}
        </div>
        <button style={{ marginTop: 10 }} onClick={onContinue}>{swiping ? 'Back to swiping' : 'Start swiping'}</button>
      </div>
    </div>
  )
}
