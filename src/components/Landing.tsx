import { useEffect, useRef } from 'react'
import { Logo } from './Logo'

const STEPS = [
  { n: '1', title: 'Make a room', body: 'Allow your location once. Nomster deals you a shuffled deck of restaurants around you. No filters, no picking. Just see what comes up.' },
  { n: '2', title: 'Send the link', body: 'Text it to whoever you’re eating with. They pick a name and they’re in. No app to install, no account to make.' },
  { n: '3', title: 'Swipe together', body: 'Right for yes, left for no. The moment you both say yes to the same place, it lights up on both phones.' },
]

const FEATURES = [
  { title: 'Live matches', body: 'Both phones update the instant the second yes lands. No refreshing, no “wait, which one?”' },
  { title: 'Nothing to sign up for', body: 'Just a first name. Nomster never asks for an email or a password.' },
  { title: 'Search wider', body: 'Run out of places? Widen the radius and the deck refills with new places, never ones you’ve already seen.' },
  { title: 'Undo any swipe', body: 'Fat-fingered a great ramen spot? One tap brings it back. Your partner’s deck is never affected.' },
  { title: 'Installs like an app', body: 'Add it to your home screen and it opens full screen. If the connection drops, it tells you instead of freezing.' },
  { title: 'Leave any time', body: 'Tap Leave to step out. Your swipes are kept for 24 hours, so the same link or code drops you right back in.' },
]

const FAQ = [
  { q: 'Does the other person need to install anything?', a: 'No. The link opens in any browser. They enter a name and start swiping.' },
  { q: 'How many people can join?', a: 'It’s built for two. More can join the same room, and a restaurant counts as a match as soon as any two people like it.' },
  { q: 'What happens to my location?', a: 'It’s used when you create a room, to find restaurants nearby. Nomster’s server passes it to a free place-search service (Geoapify), and the room keeps it so “Search a wider area” works. The person you invite is never asked for theirs.' },
  { q: 'How long does a room last?', a: 'Until everyone has left, plus 24 hours in case you want to jump back in. A room nobody touches for 3 days is deleted too. After that, the swipes and matches are gone.' },
  { q: 'Is it free?', a: 'Yes. No ads and no sign-up.' },
]

function MockPhone() {
  return (
    <div className="mock" aria-hidden="true">
      <div className="mock-card mock-back" />
      <div className="mock-card mock-front">
        <div className="mock-photo" />
        <div className="mock-body">
          <strong>Trattoria Luna</strong>
          <span>Italian</span>
        </div>
      </div>
      <div className="mock-actions">
        <span className="mock-btn">✕</span>
        <span className="mock-btn mock-yes">♥</span>
      </div>
      <div className="mock-toast">It’s a match · Trattoria Luna</div>
    </div>
  )
}

export function Landing({ onStart }: { onStart: () => void }) {
  const root = useRef<HTMLDivElement>(null)

  // Fade sections in as they scroll into view. Falls back to "already visible".
  useEffect(() => {
    const items = root.current?.querySelectorAll<HTMLElement>('.reveal') ?? []
    if (typeof IntersectionObserver === 'undefined') {
      items.forEach((el) => el.classList.add('in'))
      return
    }
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (e.isIntersecting) {
            e.target.classList.add('in')
            io.unobserve(e.target)
          }
        }
      },
      { threshold: 0.15 },
    )
    items.forEach((el) => io.observe(el))
    return () => io.disconnect()
  }, [])

  return (
    <div className="lp" ref={root}>
      <header className="lp-nav">
        <div className="lp-wrap lp-nav-inner">
          <a className="lp-brand" href="#top" aria-label="Nomster home"><Logo className="logo lp-logo" />Nomster</a>
          <button className="small" onClick={onStart}>Start</button>
        </div>
      </header>

      <main id="top">
        <section className="lp-hero lp-wrap">
          <div className="reveal"><Logo className="logo lp-hero-logo" /></div>
          <p className="lp-eyebrow reveal">For two hungry people</p>
          <h1 className="lp-title reveal">Dinner,<br />decided.</h1>
          <p className="lp-lead reveal">
            Swipe through nearby restaurants together. When you both say yes to the same place, you’ll both know instantly.
          </p>
          <div className="lp-cta reveal">
            <button className="lp-primary" onClick={onStart}>Get started</button>
            <a className="lp-link" href="#how">See how it works &rsaquo;</a>
          </div>
          <div className="reveal"><MockPhone /></div>
        </section>

        <section id="how" className="lp-section lp-wrap">
          <h2 className="lp-h2 reveal">Three steps. Zero arguing.</h2>
          <ol className="lp-steps">
            {STEPS.map((s) => (
              <li key={s.n} className="lp-step reveal">
                <span className="lp-num" aria-hidden="true">{s.n}</span>
                <h3>{s.title}</h3>
                <p>{s.body}</p>
              </li>
            ))}
          </ol>
        </section>

        <section className="lp-band">
          <div className="lp-wrap lp-section">
            <h2 className="lp-h2 reveal">Small things, done properly.</h2>
            <div className="lp-grid">
              {FEATURES.map((f) => (
                <article key={f.title} className="lp-tile reveal">
                  <h3>{f.title}</h3>
                  <p>{f.body}</p>
                </article>
              ))}
            </div>
          </div>
        </section>

        <section className="lp-section lp-wrap lp-faq">
          <h2 className="lp-h2 reveal">Questions</h2>
          <div className="reveal">
            {FAQ.map((f) => (
              <details key={f.q}>
                <summary>{f.q}</summary>
                <p>{f.a}</p>
              </details>
            ))}
          </div>
        </section>

        <section className="lp-final lp-wrap">
          <h2 className="lp-h2 reveal">Ready when you’re hungry.</h2>
          <div className="reveal"><button className="lp-primary" onClick={onStart}>Pick a name and start</button></div>
        </section>
      </main>

      <footer className="lp-footer lp-wrap">
        <span>Nomster</span>
        <span>
          Map data &copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">OpenStreetMap contributors</a>
          {' · '}Powered by <a href="https://www.geoapify.com/" target="_blank" rel="noopener noreferrer">Geoapify</a>
        </span>
      </footer>
    </div>
  )
}
