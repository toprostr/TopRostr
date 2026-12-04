import { useEffect, useRef, useState } from 'react'
import { Link, NavLink, Outlet, Route, Routes, useLocation } from 'react-router'

function Wordmark() {
  return (
    <Link to="/" className="wordmark" aria-label="AS home">
      AS<span className="wordmark-dot" aria-hidden="true" />
    </Link>
  )
}

function BookLink({ onClick }) {
  return <Link to="/book" className="book-link" onClick={onClick}>Book an intro chat</Link>
}

function SiteLinks({ onClick }) {
  return (
    <>
      <NavLink to="/about" onClick={onClick}>About</NavLink>
      <Link to="/#how-it-works" onClick={onClick}>How it works</Link>
    </>
  )
}

function Header() {
  const [openLocationKey, setOpenLocationKey] = useState(null)
  const menuButton = useRef(null)
  const location = useLocation()
  const expanded = openLocationKey === location.key

  function closeMenu() {
    setOpenLocationKey(null)
  }

  function handleKeyDown(event) {
    if (expanded && event.key === 'Escape') {
      closeMenu()
      menuButton.current.focus()
    }
  }

  return (
    <header className="container site-header" onKeyDown={handleKeyDown}>
      <Wordmark />
      <button
        type="button"
        className="menu-button"
        ref={menuButton}
        aria-expanded={expanded}
        aria-controls="primary-nav"
        onClick={() => setOpenLocationKey(expanded ? null : location.key)}
      >
        Menu
      </button>
      <nav id="primary-nav" className="primary-nav" aria-label="Primary" data-open={expanded}>
        <SiteLinks onClick={closeMenu} />
        <BookLink onClick={closeMenu} />
      </nav>
    </header>
  )
}

function Footer() {
  return (
    <footer className="site-footer">
      <div className="container footer-content">
        <div>
          <Wordmark />
          <p className="footer-legal">
            Independent coaching. Company names and logos belong to their owners and don't imply endorsement.
          </p>
          <p>© 2026 AS</p>
        </div>
        <nav aria-label="Footer">
          <SiteLinks />
          <Link to="/privacy">Privacy</Link>
        </nav>
      </div>
    </footer>
  )
}

function Layout() {
  const location = useLocation()

  useEffect(() => {
    if (location.pathname === '/' && location.hash === '#how-it-works') {
      const section = document.getElementById('how-it-works')
      section?.focus({ preventScroll: true })
      section?.scrollIntoView?.()
    } else {
      document.documentElement.scrollTo?.(0, 0)
    }
  }, [location])

  return (
    <>
      <Header />
      <main>
        <Outlet />
      </main>
      <Footer />
    </>
  )
}

function Placeholder({ title }) {
  return (
    <section className="container simple-page">
      <h1>{title}</h1>
      <p>Coming soon.</p>
    </section>
  )
}

function NotFound() {
  return (
    <section className="container simple-page">
      <h1>Page not found</h1>
      <Link to="/">Back to home</Link>
    </section>
  )
}

const founderNote = "I played D1 soccer at Monmouth, then went through internship and new-grad recruiting myself. Since then, I've been helping others make the same jump."

const logos = [
  ['capital-one.svg', 'Capital One'],
  ['chase.svg', 'Chase'],
  ['mastercard-2019.svg', 'Mastercard', 'circles'],
  ['truist.svg', 'Truist'],
  ['bristol-myers-squibb.svg', 'Bristol Myers Squibb', 'wide'],
  ['church-dwight.svg', 'Church & Dwight', 'seal'],
  ['loreal.svg', "L'Oréal"],
  ['estee-lauder-wordmark.png', 'Estée Lauder', 'estee'],
  ['michael-kors.svg', 'Michael Kors'],
  ['macys.svg', "Macy's"],
  ['tangle-teezer.svg', 'Tangle Teezer', 'stacked'],
]

function Photo({ name, alt, width, height, loading }) {
  return (
    <picture>
      <source srcSet={`/photos/${name}.webp`} type="image/webp" />
      <img src={`/photos/${name}.jpg`} alt={alt} width={width} height={height} loading={loading} />
    </picture>
  )
}

function Home() {
  return (
    <>
      <section className="container hero">
        <div>
          <h1>Your career,<br />{' '}with a plan.</h1>
          <p className="hero-subtitle">1:1 career coaching for anyone serious about what's next.</p>
          <BookLink />
        </div>
        <div className="hero-logos">
          <p id="logo-label" className="logo-label">Offers &amp; Interviews</p>
          <ul className="logos" role="list" aria-labelledby="logo-label">
            {logos.map(([file, name, size]) => (
              <li key={file}><img src={`/logos/${file}`} alt={name} className={size} /></li>
            ))}
          </ul>
        </div>
      </section>
      <section className="band soft">
        <h2>Who this is for</h2>
        <div className="audiences">
          <div>
            <h3>Student athletes</h3>
            <p>Getting ready for life after sport.</p>
          </div>
          <div>
            <h3>College students</h3>
            <p>Going after internships and first offers.</p>
          </div>
          <div>
            <h3>Early career</h3>
            <p>Professionals looking for their next step.</p>
          </div>
        </div>
      </section>
      <section className="band">
        <h2>What you get</h2>
        <div className="cards">
          <div className="card">
            <h3>1:1 coaching</h3>
            <p>One-on-one coaching on direction, networking, interviews, and personal brand.</p>
          </div>
          <div className="card">
            <h3>Job board</h3>
            <p>Internships and early-career programs, coming soon.</p>
          </div>
        </div>
      </section>
      <section className="band soft">
        <div className="founder">
          <div>
            <h2>A note from Alejandro</h2>
            <p>{founderNote}</p>
            <p className="signature">Alejandro Suarez</p>
          </div>
          <Photo name="headshot" alt="Portrait of Alejandro Suarez" width={798} height={800} loading="lazy" />
        </div>
      </section>
      <section className="band" id="how-it-works" tabIndex={-1} aria-labelledby="how-it-works-title">
        <h2 id="how-it-works-title">How it works</h2>
        <ol className="steps" role="list">
          <li>
            <span className="step-number" aria-hidden="true">01</span>
            <h3>Book an intro chat</h3>
            <p>Click “Book an intro chat,” sign in with an email link, and fill out a short form with your LinkedIn URL.</p>
          </li>
          <li>
            <span className="step-number" aria-hidden="true">02</span>
            <h3>Review</h3>
            <p>Alejandro reviews your request and reaches out on LinkedIn with a calendar link.</p>
          </li>
          <li>
            <span className="step-number" aria-hidden="true">03</span>
            <h3>Intro chat</h3>
            <p>You talk through your goals and leave with a plan for what's next.</p>
          </li>
        </ol>
      </section>
      <section className="closing">
        <h2>Ready to talk about what's next?</h2>
        <BookLink />
      </section>
    </>
  )
}

function About() {
  return (
    <section className="container about">
      <div className="about-copy">
        <h1>About</h1>
        <p>{founderNote}</p>
        <p className="signature">Alejandro Suarez</p>
        <BookLink />
      </div>
      <Photo name="action-monmouth" alt="Alejandro Suarez with a soccer ball in a Monmouth kit" width={960} height={2079} />
    </section>
  )
}

function Privacy() {
  return (
    <section className="container simple-page privacy">
      <h1>Privacy</h1>
      <p>The intro-chat form collects your name, email, LinkedIn URL, and notes about your goals.</p>
      <p>Alejandro uses this information only to review your request and reach out to you on LinkedIn. Your information is never sold or shared for marketing.</p>
      <p>To ask for deletion, contact [TODO: contact email].</p>
    </section>
  )
}

export default function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route index element={<Home />} />
        <Route path="about" element={<About />} />
        <Route path="privacy" element={<Privacy />} />
        <Route path="book" element={<Placeholder title="Book an intro chat" />} />
        <Route path="*" element={<NotFound />} />
      </Route>
    </Routes>
  )
}
