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

function Home() {
  return (
    <>
      <section className="container hero">
        <div>
          <h1>Your career,<br />{' '}with a plan.</h1>
          <p>1:1 career coaching for anyone serious about what's next.</p>
          <BookLink />
        </div>
      </section>
      <section className="how-it-works" id="how-it-works" tabIndex={-1} aria-labelledby="how-it-works-title">
        <h2 id="how-it-works-title">How it works</h2>
      </section>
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

export default function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route index element={<Home />} />
        <Route path="about" element={<Placeholder title="About" />} />
        <Route path="book" element={<Placeholder title="Book an intro chat" />} />
        <Route path="*" element={<NotFound />} />
      </Route>
    </Routes>
  )
}
