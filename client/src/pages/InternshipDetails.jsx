
import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import internshipApi from '../services/api'
import { useAuth } from '../context/useAuth'

function formatDate(date) {
  if (!date) return 'Not specified'

  const parsedDate = new Date(`${date}`.slice(0, 10))

  if (Number.isNaN(parsedDate.getTime())) return date

  return parsedDate.toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  })
}

function formatStipend(internship) {
  if (internship.stipend_amount === null || internship.stipend_amount === undefined) {
    return 'Not specified'
  }

  const amount = Number(internship.stipend_amount)

  if (!Number.isFinite(amount)) return 'Not specified'

  return `${internship.stipend_currency || 'INR'} ${amount.toLocaleString('en-IN')}`
}

function DetailItem({ label, value }) {
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-5">
      <p className="text-sm font-medium text-slate-500">{label}</p>
      <p className="mt-2 font-bold text-navy-900">{value || 'Not specified'}</p>
    </div>
  )
}

function EligibilityPanel({ id }) {
  const { token, isAuthenticated } = useAuth()

  const [eligibility, setEligibility] = useState(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  async function handleCheckEligibility() {
    if (!isAuthenticated || !token) return

    setLoading(true)
    setError('')
    setEligibility(null)

    try {
      const response = await internshipApi.checkEligibility(id, token)
      setEligibility(response.eligibility)
    } catch (err) {
      setError(err.message || 'Unable to check eligibility.')
    } finally {
      setLoading(false)
    }
  }

  const statusStyles = {
    Matched: {
      container: 'border-green-200 bg-green-50',
      badge: 'bg-green-100 text-green-800',
      description: 'Your profile meets the evaluated internship requirements.',
    },
    'Not Matched': {
      container: 'border-red-200 bg-red-50',
      badge: 'bg-red-100 text-red-800',
      description: 'Your profile does not meet one or more internship requirements.',
    },
    Uncertain: {
      container: 'border-amber-200 bg-amber-50',
      badge: 'bg-amber-100 text-amber-800',
      description: 'Some information is missing or needs confirmation.',
    },
  }

  const statusStyle = eligibility
    ? statusStyles[eligibility.status] || statusStyles.Uncertain
    : null

  return (
    <section className="mt-10 rounded-2xl border border-slate-200 bg-slate-50 p-6 sm:p-8">
      <div>
        <p className="text-sm font-bold uppercase tracking-widest text-brand-600">
          FitCheck assessment
        </p>

        <h2 className="mt-2 text-2xl font-extrabold text-navy-900">
          Check your eligibility
        </h2>

        <p className="mt-2 leading-7 text-slate-600">
          Compare your academic details and confirmed skills against this
          internship's eligibility requirements.
        </p>
      </div>

      {!isAuthenticated ? (
        <div className="mt-6 rounded-xl border border-blue-100 bg-white p-5">
          <p className="font-semibold text-navy-900">
            Log in to check your eligibility.
          </p>
          <p className="mt-2 text-sm text-slate-600">
            FitCheck uses your student profile to evaluate this opportunity.
          </p>
          <Link
            to="/login"
            className="mt-4 inline-flex rounded-xl bg-brand-600 px-6 py-3 font-bold text-white transition hover:bg-brand-700"
          >
            Log in to continue
          </Link>
        </div>
      ) : (
        <div className="mt-6">
          <button
            type="button"
            onClick={handleCheckEligibility}
            disabled={loading}
            className="inline-flex items-center justify-center rounded-xl bg-brand-600 px-6 py-3 font-bold text-white transition hover:bg-brand-700 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {loading ? 'Checking eligibility...' : 'Check my eligibility'}
          </button>

          {error && (
            <div
              role="alert"
              className="mt-5 rounded-xl border border-red-200 bg-red-50 p-4"
            >
              <p className="font-semibold text-red-800">
                Unable to check eligibility
              </p>
              <p className="mt-1 text-sm text-red-700">{error}</p>

              {error.toLowerCase().includes('profile') && (
                <Link
                  to="/profile"
                  className="mt-3 inline-flex font-bold text-brand-700 underline"
                >
                  Complete your student profile
                </Link>
              )}
            </div>
          )}

          {eligibility && statusStyle && (
            <div
              className={`mt-6 rounded-2xl border p-5 sm:p-6 ${statusStyle.container}`}
              aria-live="polite"
            >
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h3 className="text-xl font-extrabold text-navy-900">
                  Eligibility result
                </h3>

                <span
                  className={`rounded-full px-4 py-2 text-sm font-extrabold ${statusStyle.badge}`}
                >
                  {eligibility.status}
                </span>
              </div>

              <p className="mt-3 leading-7 text-slate-700">
                {statusStyle.description}
              </p>

              {eligibility.reasons?.length > 0 && (
                <div className="mt-6">
                  <h4 className="font-bold text-navy-900">
                    Requirement assessment
                  </h4>
                  <ul className="mt-3 space-y-2">
                    {eligibility.reasons.map((reason, index) => (
                      <li
                        key={`${index}-${reason}`}
                        className="flex gap-2 text-sm leading-6 text-slate-700"
                      >
                        <span aria-hidden="true">•</span>
                        <span>{reason}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {eligibility.uncertainReasons?.length > 0 && (
                <div className="mt-6">
                  <h4 className="font-bold text-amber-900">
                    Needs verification
                  </h4>
                  <ul className="mt-3 space-y-2">
                    {eligibility.uncertainReasons.map((reason, index) => (
                      <li
                        key={`${index}-${reason}`}
                        className="flex gap-2 text-sm leading-6 text-amber-900"
                      >
                        <span aria-hidden="true">•</span>
                        <span>{reason}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {eligibility.skills && (
                <div className="mt-6 border-t border-slate-200/70 pt-5">
                  <h4 className="font-bold text-navy-900">
                    Skills assessment
                  </h4>

                  <div className="mt-4 grid gap-4 sm:grid-cols-2">
                    <div className="rounded-xl bg-white/80 p-4">
                      <p className="font-semibold text-slate-700">
                        Required skills
                      </p>

                      <p className="mt-2 text-sm text-green-700">
                        Matched: {eligibility.skills.required?.matched?.length || 0}
                      </p>
                      <p className="mt-1 text-sm text-red-700">
                        Missing: {eligibility.skills.required?.missing?.length || 0}
                      </p>
                      <p className="mt-1 text-sm text-amber-700">
                        Uncertain: {eligibility.skills.required?.uncertain?.length || 0}
                      </p>

                      {eligibility.skills.required?.missing?.length > 0 && (
                        <p className="mt-3 text-sm text-slate-600">
                          Missing skills: {eligibility.skills.required.missing.join(', ')}
                        </p>
                      )}

                      {eligibility.skills.required?.uncertain?.length > 0 && (
                        <p className="mt-3 text-sm text-slate-600">
                          To verify: {eligibility.skills.required.uncertain.join(', ')}
                        </p>
                      )}
                    </div>

                    <div className="rounded-xl bg-white/80 p-4">
                      <p className="font-semibold text-slate-700">
                        Preferred skills
                      </p>

                      <p className="mt-2 text-sm text-green-700">
                        Matched: {eligibility.skills.preferred?.matched?.length || 0}
                      </p>
                      <p className="mt-1 text-sm text-slate-600">
                        Total preferred skills: {eligibility.skills.preferred?.total || 0}
                      </p>

                      {eligibility.skills.preferred?.matched?.length > 0 && (
                        <p className="mt-3 text-sm text-slate-600">
                          You have: {eligibility.skills.preferred.matched.join(', ')}
                        </p>
                      )}
                    </div>
                  </div>
                </div>
              )}

              <Link
                to="/profile"
                className="mt-6 inline-flex font-bold text-brand-700 underline underline-offset-4"
              >
                Review or update my profile
              </Link>
            </div>
          )}
        </div>
      )}
    </section>
  )
}

function InternshipDetails() {
  const { id } = useParams()

  const [internship, setInternship] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let isActive = true

    async function fetchInternship() {
      setLoading(true)
      setError('')

      try {
        const response = await internshipApi.getById(id)

        if (isActive) {
          setInternship(response.internship || response)
        }
      } catch (err) {
        if (isActive) {
          setError(err.message || 'Unable to load internship details.')
        }
      } finally {
        if (isActive) {
          setLoading(false)
        }
      }
    }

    fetchInternship()

    return () => {
      isActive = false
    }
  }, [id])

  if (loading) {
    return (
      <main className="min-h-screen bg-slate-50 px-5 py-24">
        <p className="text-center font-semibold text-slate-600">
          Loading internship details...
        </p>
      </main>
    )
  }

  if (error || !internship) {
    return (
      <main className="min-h-screen bg-slate-50 px-5 py-24">
        <div className="mx-auto max-w-xl rounded-2xl border border-red-100 bg-white p-8 text-center shadow-sm">
          <h1 className="text-2xl font-extrabold text-navy-900">
            Internship not found
          </h1>
          <p className="mt-3 text-slate-600">
            {error || 'This internship may have been removed or is unavailable.'}
          </p>
          <Link
            to="/internships"
            className="mt-6 inline-flex rounded-xl bg-brand-600 px-6 py-3 font-bold text-white transition hover:bg-brand-700"
          >
            Back to internships
          </Link>
        </div>
      </main>
    )
  }

  return (
    <main className="min-h-screen bg-slate-50 px-5 py-12 sm:px-8 lg:px-10">
      <div className="mx-auto max-w-5xl">
        <Link
          to="/internships"
          className="inline-flex items-center gap-2 font-semibold text-brand-600 transition hover:text-brand-700"
        >
          <span aria-hidden="true">←</span>
          Back to internships
        </Link>

        <section className="mt-8 overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm">
          <div className="bg-navy-900 px-7 py-10 text-white sm:px-10">
            <p className="text-sm font-bold uppercase tracking-widest text-blue-300">
              Internship opportunity
            </p>

            <h1 className="mt-4 text-3xl font-extrabold sm:text-4xl">
              {internship.role}
            </h1>

            <p className="mt-3 text-lg font-semibold text-blue-100">
              {internship.company}
            </p>

            <div className="mt-6 flex flex-wrap gap-3 text-sm">
              <span className="rounded-full bg-white/10 px-4 py-2">
                {internship.location}
              </span>

              {internship.work_mode && (
                <span className="rounded-full bg-white/10 px-4 py-2">
                  {internship.work_mode}
                </span>
              )}
            </div>
          </div>

          <div className="p-7 sm:p-10">
            <h2 className="text-xl font-extrabold text-navy-900">
              Internship overview
            </h2>

            <div className="mt-6 grid gap-4 sm:grid-cols-2">
              <DetailItem label="Company" value={internship.company} />
              <DetailItem label="Role" value={internship.role} />
              <DetailItem label="Location" value={internship.location} />
              <DetailItem label="Work mode" value={internship.work_mode} />
              <DetailItem label="Stipend" value={formatStipend(internship)} />
              <DetailItem
                label="Application deadline"
                value={formatDate(internship.application_deadline)}
              />
            </div>

            <div className="mt-10">
              <h2 className="text-xl font-extrabold text-navy-900">
                About this internship
              </h2>

              <p className="mt-4 whitespace-pre-line leading-8 text-slate-600">
                {internship.description || 'No description has been provided for this internship yet.'}
              </p>
            </div>

            <EligibilityPanel id={id} />

            <div className="mt-10 flex flex-col gap-3 border-t border-slate-100 pt-8 sm:flex-row">
              {internship.application_url ? (
                <a
                  href={internship.application_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center gap-2 rounded-xl bg-brand-600 px-7 py-4 font-bold text-white transition hover:bg-brand-700"
                >
                  Apply now
                  <span aria-hidden="true">↗</span>
                </a>
              ) : (
                <span className="inline-flex items-center justify-center rounded-xl bg-slate-100 px-7 py-4 font-semibold text-slate-500">
                  Application link unavailable
                </span>
              )}

              {internship.source_url && (
                <a
                  href={internship.source_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center rounded-xl border border-slate-300 px-7 py-4 font-bold text-slate-700 transition hover:bg-slate-50"
                >
                  View original source ↗
                </a>
              )}
            </div>
          </div>
        </section>
      </div>
    </main>
  )
}

export default InternshipDetails
