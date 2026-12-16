
import { useState } from 'react'
import {
  Link,
  Routes,
  Route,
  Navigate,
  useNavigate,
} from 'react-router-dom'

import Internships from './pages/Internships'
import InternshipDetails from './pages/InternshipDetails'
import Register from './pages/Register'
import Login from './pages/Login'
import Profile from './pages/Profile'

import { useAuth } from './context/useAuth'

const features = [
  {
    number: '01',
    icon: '⌕',
    title: 'Discover internships',
    description:
      'Explore internship opportunities across companies, roles, locations and work modes.',
  },
  {
    number: '02',
    icon: '✓',
    title: 'Check your eligibility',
    description:
      'Compare internship requirements against your profile and understand where you stand.',
  },
  {
    number: '03',
    icon: '↗',
    title: 'Track your applications',
    description:
      'Keep your opportunities organized and stay on top of your application journey.',
  },
]

const steps = [
  {
    number: '01',
    title: 'Build your profile',
    description:
      'Add your education, skills, experience and other relevant details.',
  },
  {
    number: '02',
    title: 'Explore opportunities',
    description:
      'Find internships and discover what companies are looking for.',
  },
  {
    number: '03',
    title: 'Check and apply',
    description:
      'Understand your eligibility and make informed application decisions.',
  },
]

function Brand({ light = false }) {
  return (
    <Link to="/" className="inline-flex items-center gap-2.5">
      <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-600 text-lg font-black text-white shadow-sm">
        F
      </span>
      <span
        className={`text-2xl font-extrabold tracking-tight ${
          light ? 'text-white' : 'text-navy-900'
        }`}
      >
        Fit<span className="text-brand-500">Check</span>
      </span>
    </Link>
  )
}

function Navbar() {
  const [menuOpen, setMenuOpen] = useState(false)
  const { isAuthenticated, loading, logout, user } = useAuth()
  const navigate = useNavigate()

  const closeMenu = () => setMenuOpen(false)

  const handleLogout = () => {
    logout()
    closeMenu()
    navigate('/', { replace: true })
  }

  const authLinks = (
    <>
      {isAuthenticated ? (
        <>
          <Link
            to="/profile"
            onClick={closeMenu}
            className="rounded-lg px-4 py-2.5 text-sm font-bold text-slate-700 transition hover:bg-slate-100"
          >
            {user?.name ? 'My profile' : 'Profile'}
          </Link>
          <button
            type="button"
            onClick={handleLogout}
            className="rounded-lg bg-slate-900 px-5 py-2.5 text-sm font-bold text-white shadow-sm transition hover:bg-slate-700"
          >
            Log out
          </button>
        </>
      ) : (
        <>
          <Link
            to="/login"
            onClick={closeMenu}
            className="rounded-lg px-4 py-2.5 text-sm font-bold text-slate-700 transition hover:bg-slate-100"
          >
            Log in
          </Link>
          <Link
            to="/register"
            onClick={closeMenu}
            className="rounded-lg bg-brand-600 px-5 py-2.5 text-sm font-bold text-white shadow-sm transition hover:bg-brand-700"
          >
            Get started
          </Link>
        </>
      )}
    </>
  )

  return (
    <header className="sticky top-0 z-50 border-b border-slate-200/80 bg-white/95 backdrop-blur-md">
      <nav
        className="mx-auto flex max-w-7xl items-center justify-between px-5 py-4 sm:px-8 lg:px-10"
        aria-label="Main navigation"
      >
        <Brand />

        <div className="hidden items-center gap-8 md:flex">
          <Link
            to="/"
            className="text-sm font-semibold text-slate-700 transition hover:text-brand-600"
          >
            Home
          </Link>
          <Link
            to="/internships"
            className="text-sm font-semibold text-slate-700 transition hover:text-brand-600"
          >
            Internships
          </Link>
          <a
            href="/#features"
            className="text-sm font-semibold text-slate-700 transition hover:text-brand-600"
          >
            Features
          </a>
          <a
            href="/#how-it-works"
            className="text-sm font-semibold text-slate-700 transition hover:text-brand-600"
          >
            How it works
          </a>
          <a
            href="/#about"
            className="text-sm font-semibold text-slate-700 transition hover:text-brand-600"
          >
            About
          </a>
        </div>

        <div className="hidden items-center gap-3 md:flex">
          {!loading && authLinks}
        </div>

        <button
          type="button"
          onClick={() => setMenuOpen(!menuOpen)}
          className="flex h-10 w-10 items-center justify-center rounded-lg border border-slate-200 text-xl text-slate-700 md:hidden"
          aria-label={menuOpen ? 'Close menu' : 'Open menu'}
          aria-expanded={menuOpen}
        >
          {menuOpen ? '×' : '☰'}
        </button>
      </nav>

      {menuOpen && (
        <div className="border-t border-slate-100 bg-white px-5 py-5 md:hidden">
          <div className="mx-auto flex max-w-7xl flex-col gap-4">
            <Link
              to="/"
              onClick={closeMenu}
              className="font-semibold text-slate-700"
            >
              Home
            </Link>
            <Link
              to="/internships"
              onClick={closeMenu}
              className="font-semibold text-slate-700"
            >
              Internships
            </Link>
            <a
              href="/#features"
              onClick={closeMenu}
              className="font-semibold text-slate-700"
            >
              Features
            </a>
            <a
              href="/#how-it-works"
              onClick={closeMenu}
              className="font-semibold text-slate-700"
            >
              How it works
            </a>
            <a
              href="/#about"
              onClick={closeMenu}
              className="font-semibold text-slate-700"
            >
              About
            </a>

            {!loading && (
              <div className="flex gap-3 border-t border-slate-100 pt-4">
                {authLinks}
              </div>
            )}
          </div>
        </div>
      )}
    </header>
  )
}

function ProtectedRoute({ children }) {
  const { isAuthenticated, loading } = useAuth()

  if (loading) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-slate-950">
        <div className="text-center">
          <div className="mx-auto h-10 w-10 animate-spin rounded-full border-4 border-slate-700 border-t-brand-500" />
          <p className="mt-4 text-sm text-slate-400">
            Verifying your session...
          </p>
        </div>
      </main>
    )
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />
  }

  return children
}

function Hero() {
  return (
    <section id="home" className="relative isolate overflow-hidden bg-slate-50">
      <div className="absolute -right-32 -top-32 -z-10 h-96 w-96 rounded-full bg-blue-100/70 blur-3xl" />
      <div className="absolute -bottom-40 -left-32 -z-10 h-96 w-96 rounded-full bg-indigo-100/60 blur-3xl" />

      <div className="mx-auto grid max-w-7xl items-center gap-14 px-5 py-20 sm:px-8 sm:py-24 lg:grid-cols-2 lg:gap-16 lg:px-10 lg:py-28">
        <div>
          <div className="mb-7 inline-flex items-center gap-2 rounded-full border border-blue-100 bg-white px-4 py-2 text-xs font-bold tracking-wide text-brand-700 shadow-sm sm:text-sm">
            <span className="h-2 w-2 rounded-full bg-brand-500" />
            YOUR INTERNSHIP JOURNEY STARTS HERE
          </div>

          <h1 className="max-w-2xl text-4xl leading-[1.13] font-extrabold tracking-tight text-navy-900 sm:text-5xl lg:text-6xl">
            Find internships
            <span className="block text-brand-600">that fit your future.</span>
          </h1>

          <p className="mt-7 max-w-xl text-base leading-8 text-slate-600 sm:text-lg">
            Stop guessing whether you qualify. Discover internship
            opportunities, check your eligibility and take the next step
            towards your career with FitCheck.
          </p>

          <div className="mt-9 flex flex-col gap-4 sm:flex-row">
            <Link
              to="/internships"
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-brand-600 px-7 py-4 font-bold text-white shadow-lg shadow-blue-600/20 transition hover:-translate-y-0.5 hover:bg-brand-700"
            >
              Explore internships
              <span aria-hidden="true">→</span>
            </Link>
            <a
              href="#how-it-works"
              className="inline-flex items-center justify-center rounded-xl border border-slate-300 bg-white px-7 py-4 font-bold text-slate-700 transition hover:border-brand-300 hover:bg-blue-50"
            >
              See how it works
            </a>
          </div>

          <div className="mt-10 flex flex-wrap items-center gap-x-6 gap-y-3 text-sm text-slate-500">
            <span className="inline-flex items-center gap-2">
              <span className="font-bold text-brand-600">✓</span>
              Student-focused
            </span>
            <span className="inline-flex items-center gap-2">
              <span className="font-bold text-brand-600">✓</span>
              Eligibility insights
            </span>
            <span className="inline-flex items-center gap-2">
              <span className="font-bold text-brand-600">✓</span>
              Organized applications
            </span>
          </div>
        </div>

        <div className="relative mx-auto w-full max-w-xl">
          <div className="absolute -inset-5 rounded-[2rem] bg-blue-200/40 blur-2xl" />

          <div className="relative rounded-3xl border border-slate-200 bg-white p-5 shadow-2xl shadow-slate-300/40 sm:p-7">
            <div className="flex items-center justify-between border-b border-slate-100 pb-5">
              <div>
                <p className="text-sm font-bold text-slate-500">
                  YOUR CAREER SPACE
                </p>
                <h2 className="mt-1 text-xl font-extrabold text-navy-900">
                  Internship overview
                </h2>
              </div>
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-blue-50 text-xl text-brand-600">
                ✦
              </div>
            </div>

            <div className="mt-6 rounded-2xl bg-navy-900 p-6 text-white">
              <p className="text-sm font-medium text-blue-200">
                Your next opportunity
              </p>
              <p className="mt-2 text-2xl font-extrabold">
                Starts with knowing your fit.
              </p>
              <p className="mt-3 text-sm leading-6 text-slate-300">
                Understand requirements before you apply.
              </p>
              <div className="mt-6 h-2 overflow-hidden rounded-full bg-white/15">
                <div className="h-full w-3/4 rounded-full bg-blue-400" />
              </div>
              <p className="mt-2 text-xs text-blue-200">
                Discover. Evaluate. Apply.
              </p>
            </div>

            <div className="mt-6">
              <p className="mb-4 font-bold text-navy-900">
                Eligibility insights
              </p>

              <div className="space-y-3">
                <div className="flex items-center gap-3 rounded-xl border border-green-100 bg-green-50 p-4">
                  <span className="flex h-9 w-9 items-center justify-center rounded-full bg-green-100 font-bold text-green-700">
                    ✓
                  </span>
                  <div>
                    <p className="text-sm font-bold text-slate-800">Matched</p>
                    <p className="text-xs text-slate-500">
                      Requirements supported by your profile
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-3 rounded-xl border border-amber-100 bg-amber-50 p-4">
                  <span className="flex h-9 w-9 items-center justify-center rounded-full bg-amber-100 font-bold text-amber-700">
                    ?
                  </span>
                  <div>
                    <p className="text-sm font-bold text-slate-800">Uncertain</p>
                    <p className="text-xs text-slate-500">
                      More information may be needed
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-3 rounded-xl border border-red-100 bg-red-50 p-4">
                  <span className="flex h-9 w-9 items-center justify-center rounded-full bg-red-100 font-bold text-red-700">
                    ×
                  </span>
                  <div>
                    <p className="text-sm font-bold text-slate-800">
                      Not Matched
                    </p>
                    <p className="text-xs text-slate-500">
                      One or more requirements are not satisfied
                    </p>
                  </div>
                </div>
              </div>
            </div>

            <p className="mt-5 text-center text-xs text-slate-400">
              Illustrative interface preview
            </p>
          </div>

          <div className="absolute -bottom-5 -left-3 hidden rounded-2xl border border-slate-100 bg-white px-5 py-4 shadow-xl sm:block">
            <p className="text-xs font-semibold text-slate-500">
              YOUR NEXT STEP
            </p>
            <p className="mt-1 font-bold text-navy-900">
              Make informed applications.
            </p>
          </div>
        </div>
      </div>
    </section>
  )
}

function Features() {
  return (
    <section id="features" className="bg-white px-5 py-24 sm:px-8 lg:px-10">
      <div className="mx-auto max-w-7xl">
        <div className="mx-auto max-w-2xl text-center">
          <p className="text-sm font-extrabold tracking-[0.18em] text-brand-600 uppercase">
            What FitCheck offers
          </p>
          <h2 className="mt-4 text-3xl font-extrabold tracking-tight text-navy-900 sm:text-4xl">
            Your internship search, made smarter.
          </h2>
          <p className="mt-5 leading-7 text-slate-600">
            Everything you need to discover opportunities and make more
            informed decisions about your internship journey.
          </p>
        </div>

        <div className="mt-14 grid gap-6 md:grid-cols-3">
          {features.map((feature) => (
            <article
              key={feature.number}
              className="group rounded-2xl border border-slate-200 bg-white p-8 transition duration-300 hover:-translate-y-1 hover:border-blue-200 hover:shadow-xl hover:shadow-blue-900/5"
            >
              <div className="flex items-center justify-between">
                <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-blue-50 text-3xl font-semibold text-brand-600 transition group-hover:bg-brand-600 group-hover:text-white">
                  {feature.icon}
                </span>
                <span className="text-sm font-bold text-slate-300">
                  {feature.number}
                </span>
              </div>
              <h3 className="mt-7 text-xl font-extrabold text-navy-900">
                {feature.title}
              </h3>
              <p className="mt-3 leading-7 text-slate-600">
                {feature.description}
              </p>
            </article>
          ))}
        </div>
      </div>
    </section>
  )
}

function HowItWorks() {
  return (
    <section
      id="how-it-works"
      className="bg-slate-50 px-5 py-24 sm:px-8 lg:px-10"
    >
      <div className="mx-auto max-w-7xl">
        <div className="mx-auto max-w-2xl text-center">
          <p className="text-sm font-extrabold tracking-[0.18em] text-brand-600 uppercase">
            Simple process
          </p>
          <h2 className="mt-4 text-3xl font-extrabold tracking-tight text-navy-900 sm:text-4xl">
            Three steps towards your next opportunity.
          </h2>
          <p className="mt-5 leading-7 text-slate-600">
            A clearer approach to finding internships that align with your
            skills and goals.
          </p>
        </div>

        <div className="mt-16 grid gap-10 md:grid-cols-3 md:gap-8">
          {steps.map((step, index) => (
            <article key={step.number} className="relative text-center">
              {index !== 2 && (
                <div className="absolute top-9 left-[65%] hidden h-px w-[70%] border-t-2 border-dashed border-blue-200 md:block" />
              )}
              <div className="relative mx-auto flex h-[4.5rem] w-[4.5rem] items-center justify-center rounded-2xl bg-brand-600 text-xl font-extrabold text-white shadow-lg shadow-blue-600/20">
                {step.number}
              </div>
              <h3 className="mt-7 text-xl font-extrabold text-navy-900">
                {step.title}
              </h3>
              <p className="mx-auto mt-3 max-w-xs leading-7 text-slate-600">
                {step.description}
              </p>
            </article>
          ))}
        </div>
      </div>
    </section>
  )
}

function About() {
  return (
    <section id="about" className="bg-white px-5 py-24 sm:px-8 lg:px-10">
      <div className="mx-auto grid max-w-7xl items-center gap-12 lg:grid-cols-2">
        <div>
          <p className="text-sm font-extrabold tracking-[0.18em] text-brand-600 uppercase">
            Built for students
          </p>
          <h2 className="mt-4 text-3xl leading-tight font-extrabold tracking-tight text-navy-900 sm:text-4xl">
            Your skills deserve the right opportunity.
          </h2>
          <p className="mt-6 leading-8 text-slate-600">
            Finding an internship should be about more than scrolling through
            listings. FitCheck is designed to help students understand
            opportunities, evaluate requirements and organize their
            applications in one place.
          </p>
        </div>

        <div className="rounded-3xl bg-navy-900 p-8 text-white sm:p-10">
          <p className="text-sm font-bold tracking-widest text-blue-300 uppercase">
            The FitCheck approach
          </p>
          <div className="mt-8 space-y-7">
            {[
              ['Clarity', 'Understand what an internship actually requires.'],
              ['Confidence', 'Make decisions using evidence from your profile.'],
              ['Direction', 'Stay organized throughout your application journey.'],
            ].map(([title, description]) => (
              <div key={title} className="flex gap-4">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-blue-500/20 font-bold text-blue-300">
                  ✓
                </span>
                <div>
                  <h3 className="font-bold">{title}</h3>
                  <p className="mt-1 text-sm leading-6 text-slate-300">
                    {description}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  )
}

function CallToAction() {
  return (
    <section className="px-5 py-20 sm:px-8 lg:px-10">
      <div className="mx-auto max-w-7xl overflow-hidden rounded-3xl bg-brand-600 px-7 py-16 text-center text-white shadow-xl shadow-blue-600/15 sm:px-12">
        <h2 className="text-3xl font-extrabold tracking-tight sm:text-4xl">
          Ready to find your fit?
        </h2>
        <p className="mx-auto mt-5 max-w-2xl leading-7 text-blue-100">
          Start exploring a smarter way to discover internships and understand
          your eligibility.
        </p>
        <Link
          to="/internships"
          className="mt-8 inline-flex items-center gap-2 rounded-xl bg-white px-7 py-4 font-bold text-brand-700 transition hover:bg-blue-50"
        >
          Explore internships
          <span aria-hidden="true">→</span>
        </Link>
      </div>
    </section>
  )
}

function Footer() {
  return (
    <footer className="bg-navy-900 px-5 py-12 text-white sm:px-8 lg:px-10">
      <div className="mx-auto flex max-w-7xl flex-col justify-between gap-10 md:flex-row">
        <div className="max-w-sm">
          <Brand light />
          <p className="mt-5 text-sm leading-7 text-slate-400">
            Discover opportunities. Understand your eligibility. Take the next
            step in your career with FitCheck.
          </p>
        </div>

        <div>
          <h3 className="font-bold">Explore</h3>
          <div className="mt-4 flex flex-col gap-3 text-sm text-slate-400">
            <Link to="/" className="transition hover:text-white">
              Home
            </Link>
            <Link to="/internships" className="transition hover:text-white">
              Internships
            </Link>
            <a href="/#features" className="transition hover:text-white">
              Features
            </a>
            <a href="/#how-it-works" className="transition hover:text-white">
              How it works
            </a>
            <a href="/#about" className="transition hover:text-white">
              About
            </a>
          </div>
        </div>
      </div>

      <div className="mx-auto mt-12 max-w-7xl border-t border-white/10 pt-6 text-center text-xs text-slate-500 sm:text-left">
        © {new Date().getFullYear()} FitCheck. All rights reserved.
      </div>
    </footer>
  )
}

function HomePage() {
  return (
    <>
      <Navbar />
      <main>
        <Hero />
        <Features />
        <HowItWorks />
        <About />
        <CallToAction />
      </main>
      <Footer />
    </>
  )
}

function App() {
  return (
    <Routes>
      <Route path="/" element={<HomePage />} />

      <Route
        path="/internships"
        element={
          <>
            <Navbar />
            <Internships />
            <Footer />
          </>
        }
      />

      <Route
        path="/internships/:id"
        element={
          <>
            <Navbar />
            <InternshipDetails />
            <Footer />
          </>
        }
      />

      <Route path="/register" element={<Register />} />

      <Route path="/login" element={<Login />} />

      <Route
        path="/profile"
        element={
          <ProtectedRoute>
            <Profile />
          </ProtectedRoute>
        }
      />

      <Route path="*" element={<HomePage />} />
    </Routes>
  )
}

export default App
