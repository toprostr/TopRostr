import { AuthCallback } from './Book.jsx'
import { BOOKING_FORM_URL } from './bookingForm.js'
import CoachingIcon from './CoachingIcon.jsx'
import { trackBookingClick } from './analytics.js'
import { useReveal } from './useReveal.js'
import { homeDescription, updatePageHead } from './seo.js'
import { useEffect, useRef, useState } from 'react'
import { Link, Navigate, NavLink, Outlet, Route, Routes, useLocation } from 'react-router'

function BrandLink({ lockup }) {
  return (
    <Link to="/" className="brand-link" aria-label="TopRostr home">
      <img className="brand-lockup" src={lockup} alt="" />
    </Link>
  )
}

function BookLink({ location, onClick, reveal }) {
  function handleClick() {
    trackBookingClick(location)
    onClick?.()
  }

  return (
    <a
      href={BOOKING_FORM_URL}
      target="_blank"
      rel="noopener noreferrer"
      className="book-link"
      onClick={handleClick}
      data-reveal={reveal}
    >
      Book an intro chat
    </a>
  )
}

function Header() {
  const [openLocationKey, setOpenLocationKey] = useState(null)
  const menuButton = useRef(null)
  const header = useRef(null)

  useEffect(() => {
    const bar = header.current
    function updateShadow() {
      bar.toggleAttribute('data-scrolled', window.scrollY > 0)
    }

    updateShadow()
    window.addEventListener('scroll', updateShadow, { passive: true })
    return () => window.removeEventListener('scroll', updateShadow)
  }, [])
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

  function handleBlur(event) {
    if (expanded && !event.currentTarget.contains(event.relatedTarget)) closeMenu()
  }

  return (
    <header className="site-header" ref={header} onKeyDown={handleKeyDown} onBlur={handleBlur}>
      <div className="container header-content">
        <BrandLink lockup="/brand/lockup-white-gold.svg" />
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
          <NavLink to="/about" onClick={closeMenu}>About</NavLink>
          <BookLink location="header" onClick={closeMenu} />
        </nav>
      </div>
    </header>
  )
}

function Footer() {
  return (
    <footer className="site-footer">
      <div className="container footer-content">
        <div>
          <BrandLink lockup="/brand/lockup-navy-gold.svg" />
          <p className="footer-legal">
            Independent career help. Company names and logos belong to their owners and don't imply endorsement.
          </p>
          <p>© 2026 TopRostr · Alejandro Suarez</p>
        </div>
        <nav aria-label="Footer">
          <NavLink to="/about">About</NavLink>
          <Link to="/privacy">Privacy</Link>
        </nav>
      </div>
    </footer>
  )
}

function Layout() {
  const location = useLocation()
  const previousLocation = useRef(location)
  const main = useRef(null)

  useEffect(() => {
    updatePageHead(location.pathname, import.meta.env.VITE_SITE_URL)
  }, [location.pathname])

  useEffect(() => {
    const navigated = previousLocation.current !== location
    previousLocation.current = location
    if (navigated) {
      main.current.focus({ preventScroll: true })
      document.documentElement.scrollTo?.(0, 0)
    }
  }, [location])

  function skipToContent(event) {
    event.preventDefault()
    main.current.focus()
  }

  return (
    <>
      <a className="skip-link" href="#main-content" onClick={skipToContent}>Skip to content</a>
      <Header />
      <main id="main-content" ref={main} tabIndex={-1}>
        <Outlet />
      </main>
      <Footer />
    </>
  )
}

function NotFound() {
  return (
    <section className="container simple-page">
      <h1>Page not found</h1>
      <Link to="/">Back to TopRostr</Link>
    </section>
  )
}

const founderNote = "I played D1 soccer at Monmouth, then went through internship and new-grad recruiting myself. Since then, I've been helping others make the same jump."

const logos = [
  ['capital-one.svg', 418, 150, 'Capital One'],
  ['jpmorganchase.svg', 1000, 142, 'JPMorganChase', 'wordmark'],
  ['mastercard-2019.svg', 1000, 618, 'Mastercard', 'circles'],
  ['truist.svg', 250, 58, 'Truist'],
  ['bristol-myers-squibb.svg', 820, 132, 'Bristol Myers Squibb', 'wide'],
  ['church-dwight.svg', 56, 56, 'Church & Dwight', 'seal'],
  ['loreal.svg', 800, 145, "L'Oréal"],
  ['estee-lauder-wordmark.png', 498, 84, 'Estée Lauder', 'estee'],
  ['michael-kors.svg', 577, 63, 'Michael Kors'],
  ['macys.svg', 36, 10, "Macy's"],
  ['kpmg.svg', 81, 32, 'KPMG'],
  ['nomura.svg', 498, 86, 'Nomura', 'wordmark'],
]

function Photo({ name, alt, width, height, loading, fetchPriority }) {
  return (
    <picture>
      <source srcSet={`/photos/${name}.webp`} type="image/webp" />
      <img src={`/photos/${name}.jpg`} alt={alt} width={width} height={height} loading={loading} fetchPriority={fetchPriority} />
    </picture>
  )
}

const services = [
  ['calendar', 'New grad & internship planning', "A plan for internships and new-grad roles, from where you are to what's next."],
  ['document', 'Resume review', "A clear, specific resume that matches the roles you're going after."],
  ['chat', 'Interview prep (non-technical)', 'Practice behavioral and recruiting conversations, not technical interviews.'],
  ['profile', 'LinkedIn & personal brand', 'A profile and story that make it easy to understand your work.'],
  ['folder', 'Portfolio help', "A focused set of work samples that show how you think and what you've done."],
]

function HomeRoute() {
  const { hash } = useLocation()
  return hash === '#how-it-works' ? <Navigate to="/book" replace /> : <Home />
}

function Home() {
  const home = useRef(null)
  useReveal(home)

  return (
    <div className="home" ref={home}>
      <section className="container hero">
        <div>
          <h1 data-reveal="">Let's talk about what's next.</h1>
          <p className="hero-subtitle" data-reveal="">{homeDescription}</p>
          <BookLink location="hero" reveal="" />
        </div>
        <div className="hero-logos">
          <p id="logo-label" className="logo-label" data-reveal="">Offers &amp; Interviews</p>
          <ul className="logos" role="list" aria-labelledby="logo-label">
            {logos.map(([file, width, height, name, size], index) => (
              <li key={file} data-reveal="" style={{ '--reveal-delay': `${index * 25}ms` }}><img src={`/logos/${file}`} alt={name} width={width} height={height} className={size} loading="lazy" /></li>
            ))}
          </ul>
        </div>
      </section>
      <section className="band soft">
        <h2 data-reveal="">Who is this for?</h2>
        <div className="audiences">
          <div data-reveal="">
            <CoachingIcon name="soccer" />
            <h3>Student athletes.</h3>
            <p>Getting ready for life after sport.</p>
          </div>
          <div data-reveal="">
            <CoachingIcon name="graduation" />
            <h3>College students.</h3>
            <p>Going after internships and first offers.</p>
          </div>
          <div data-reveal="">
            <CoachingIcon name="briefcase" />
            <h3>Early career.</h3>
            <p>Professionals looking for their next step.</p>
          </div>
        </div>
      </section>
      <section className="band" aria-labelledby="help-title">
        <h2 id="help-title" data-reveal="">How can I help?</h2>
        <div className="cards">
          {services.map(([icon, title, description]) => (
            <div className="card" key={title} data-reveal="">
              <CoachingIcon name={icon} />
              <h3>{title}</h3>
              <p>{description}</p>
            </div>
          ))}
        </div>
        <p className="job-board-note" data-reveal="">Job board: internships and early-career programs, coming soon.</p>
      </section>
      <section className="band soft" aria-labelledby="founder-title">
        <div className="founder">
          <div data-reveal="">
            <h2 id="founder-title">A note from Alejandro</h2>
            <p>{founderNote}</p>
            <p>I'm building a roster of people I can help, one conversation at a time.</p>
            <p className="signature">Alejandro Suarez</p>
          </div>
          <div className="founder-photos" data-reveal="">
            <Photo name="action-monmouth" alt="Alejandro Suarez with a soccer ball in a Monmouth kit" width={960} height={2079} loading="lazy" />
            <Photo name="headshot" alt="Portrait of Alejandro Suarez" width={798} height={800} loading="lazy" />
          </div>
        </div>
      </section>
      <section className="closing">
        <h2 data-reveal="">Ready to talk about what's next?</h2>
        <BookLink location="closing" reveal="" />
      </section>
    </div>
  )
}

function About() {
  return (
    <section className="container about">
      <div className="about-copy">
        <h1>Why TopRostr?</h1>
        <p>Most students are never shown how internship and new-grad recruiting actually works, and athletes have it hardest, since they're juggling practice, travel and class while everyone else is networking and prepping. TopRostr gives you a game plan: when to start, what to focus on, and how to stand out, in any industry.</p>
        <p>The approach is built with athletes in mind, but it works for anyone. I'm building a small rostr of people who are serious about what's next. If that's you, I'd like to hear your story.</p>
        <p className="signature">Alejandro Suarez</p>
        <BookLink location="about" />
      </div>
      <Photo name="action-monmouth" alt="Alejandro Suarez with a soccer ball in a Monmouth kit" width={960} height={2079} fetchPriority="high" />
    </section>
  )
}

function BookingPage() {
  return (
    <section className="container simple-page">
      <h1>Book an intro chat</h1>
      <p>Share a few details and I'll reach out to you on LinkedIn.</p>
      <BookLink location="book" />
    </section>
  )
}

function Privacy() {
  return (
    <section className="container simple-page privacy">
      <h1>Privacy</h1>
      <p>The TopRostr intro-chat form collects your name, email, LinkedIn URL, and notes about your goals.</p>
      <p>Alejandro uses this information only to review your request and reach out to you on LinkedIn. Your information is never sold or shared for marketing.</p>
      <p>To ask for deletion, contact <a href="mailto:toprostr@gmail.com">toprostr@gmail.com</a>.</p>
    </section>
  )
}

export default function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route index element={<HomeRoute />} />
        <Route path="about" element={<About />} />
        <Route path="privacy" element={<Privacy />} />
        <Route path="book" element={<BookingPage />} />
        <Route path="how-it-works" element={<Navigate to="/book" replace />} />
        <Route path="auth/callback" element={<AuthCallback />} />
        <Route path="*" element={<NotFound />} />
      </Route>
    </Routes>
  )
}
