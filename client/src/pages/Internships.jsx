
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import internshipApi from '../services/api'

const INITIAL_FILTERS = {
  company: '',
  location: '',
  work_mode: '',
  stipend_type: '',
  min_stipend: '',
  max_stipend: '',
  sortBy: 'newest',
}

function Internships() {
  const [internships, setInternships] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [page, setPage] = useState(1)
  const [totalPages, setTotalPages] = useState(1)

  const [filters, setFilters] = useState(INITIAL_FILTERS)
  const [appliedFilters, setAppliedFilters] = useState(INITIAL_FILTERS)
  const [retryCount, setRetryCount] = useState(0)

  useEffect(() => {
    let cancelled = false

    async function fetchInternships() {
      setLoading(true)
      setError('')

      try {
        const params = {
          ...appliedFilters,
          page,
          limit: 10,
        }

        const hasFilters = Object.entries(appliedFilters).some(
          ([key, value]) => key !== 'sortBy' && value !== '',
        )

        const data = hasFilters
          ? await internshipApi.search(params)
          : await internshipApi.getAll(params)

        if (!cancelled) {
          setInternships(data.internships || [])
          setTotalPages(data.totalPages || 1)
        }
      } catch (err) {
        if (!cancelled) {
          setError(err.message || 'Unable to load internships.')
        }
      } finally {
        if (!cancelled) {
          setLoading(false)
        }
      }
    }

    fetchInternships()

    return () => {
      cancelled = true
    }
  }, [page, appliedFilters, retryCount])

  function handleFilterChange(event) {
    const { name, value } = event.target

    setFilters((current) => ({
      ...current,
      [name]: value,
    }))
  }

  function handleSearch(event) {
    event.preventDefault()

    const min = filters.min_stipend
    const max = filters.max_stipend

    if (min !== '' && Number(min) < 0) {
      setError('Minimum stipend cannot be negative.')
      return
    }

    if (max !== '' && Number(max) < 0) {
      setError('Maximum stipend cannot be negative.')
      return
    }

    if (min !== '' && max !== '' && Number(min) > Number(max)) {
      setError('Minimum stipend cannot exceed maximum stipend.')
      return
    }

    setError('')
    setPage(1)
    setAppliedFilters({ ...filters })
  }

  function handleClearFilters() {
    setFilters({ ...INITIAL_FILTERS })
    setAppliedFilters({ ...INITIAL_FILTERS })
    setPage(1)
    setError('')
  }

  function handleRetry() {
    setRetryCount((current) => current + 1)
  }

  return (
    <main className="min-h-screen bg-slate-50 px-5 py-12 sm:px-8 lg:px-10">
      <div className="mx-auto max-w-7xl">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <Link
              to="/"
              className="text-sm font-bold text-brand-600 hover:text-brand-700"
            >
              Back to home
            </Link>

            <h1 className="mt-5 text-3xl font-extrabold tracking-tight text-navy-900 sm:text-4xl">
              Explore internships
            </h1>

            <p className="mt-3 text-slate-600">
              Discover opportunities that match your career goals.
            </p>
          </div>
        </div>

        <form
          onSubmit={handleSearch}
          className="mt-10 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-extrabold text-navy-900">
                Find your internship
              </h2>
              <p className="mt-1 text-sm text-slate-500">
                Company and location use exact matching.
              </p>
            </div>

            <button
              type="button"
              onClick={handleClearFilters}
              className="text-sm font-bold text-brand-600 hover:text-brand-700"
            >
              Clear filters
            </button>
          </div>

          <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            <div>
              <label htmlFor="company" className="mb-2 block text-sm font-semibold text-slate-700">
                Company
              </label>
              <input
                id="company"
                name="company"
                type="text"
                value={filters.company}
                onChange={handleFilterChange}
                placeholder="e.g. Google"
                className="w-full rounded-xl border border-slate-300 px-4 py-3 text-sm outline-none transition focus:border-brand-500 focus:ring-2 focus:ring-brand-100"
              />
            </div>

            <div>
              <label htmlFor="location" className="mb-2 block text-sm font-semibold text-slate-700">
                Location
              </label>
              <input
                id="location"
                name="location"
                type="text"
                value={filters.location}
                onChange={handleFilterChange}
                placeholder="e.g. Bangalore"
                className="w-full rounded-xl border border-slate-300 px-4 py-3 text-sm outline-none transition focus:border-brand-500 focus:ring-2 focus:ring-brand-100"
              />
            </div>

            <div>
              <label htmlFor="work_mode" className="mb-2 block text-sm font-semibold text-slate-700">
                Work mode
              </label>
              <select
                id="work_mode"
                name="work_mode"
                value={filters.work_mode}
                onChange={handleFilterChange}
                className="w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm outline-none transition focus:border-brand-500 focus:ring-2 focus:ring-brand-100"
              >
                <option value="">All work modes</option>
                <option value="Remote">Remote</option>
                <option value="Hybrid">Hybrid</option>
                <option value="On-site">On-site</option>
              </select>
            </div>

            <div>
              <label htmlFor="stipend_type" className="mb-2 block text-sm font-semibold text-slate-700">
                Stipend
              </label>
              <select
                id="stipend_type"
                name="stipend_type"
                value={filters.stipend_type}
                onChange={handleFilterChange}
                className="w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm outline-none transition focus:border-brand-500 focus:ring-2 focus:ring-brand-100"
              >
                <option value="">All internships</option>
                <option value="paid">Paid</option>
                <option value="unpaid">Unpaid</option>
              </select>
            </div>

            <div>
              <label htmlFor="min_stipend" className="mb-2 block text-sm font-semibold text-slate-700">
                Minimum stipend
              </label>
              <input
                id="min_stipend"
                name="min_stipend"
                type="number"
                min="0"
                step="0.01"
                value={filters.min_stipend}
                onChange={handleFilterChange}
                placeholder="e.g. 5000"
                className="w-full rounded-xl border border-slate-300 px-4 py-3 text-sm outline-none transition focus:border-brand-500 focus:ring-2 focus:ring-brand-100"
              />
            </div>

            <div>
              <label htmlFor="max_stipend" className="mb-2 block text-sm font-semibold text-slate-700">
                Maximum stipend
              </label>
              <input
                id="max_stipend"
                name="max_stipend"
                type="number"
                min="0"
                step="0.01"
                value={filters.max_stipend}
                onChange={handleFilterChange}
                placeholder="e.g. 30000"
                className="w-full rounded-xl border border-slate-300 px-4 py-3 text-sm outline-none transition focus:border-brand-500 focus:ring-2 focus:ring-brand-100"
              />
            </div>

            <div>
              <label htmlFor="sortBy" className="mb-2 block text-sm font-semibold text-slate-700">
                Sort by
              </label>
              <select
                id="sortBy"
                name="sortBy"
                value={filters.sortBy}
                onChange={handleFilterChange}
                className="w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm outline-none transition focus:border-brand-500 focus:ring-2 focus:ring-brand-100"
              >
                <option value="newest">Newest first</option>
                <option value="company">Company name</option>
                <option value="stipend">Stipend</option>
              </select>
            </div>
          </div>

          <button
            type="submit"
            className="mt-6 rounded-xl bg-brand-600 px-7 py-3 text-sm font-bold text-white transition hover:bg-brand-700"
          >
            Search internships
          </button>
        </form>

        {loading && (
          <div className="mt-12 rounded-2xl border border-slate-200 bg-white p-10 text-center">
            <p className="font-semibold text-slate-600">
              Loading internships...
            </p>
          </div>
        )}

        {!loading && error && (
          <div className="mt-12 rounded-2xl border border-red-200 bg-red-50 p-8 text-center">
            <p className="font-bold text-red-700">
              Unable to load internships
            </p>
            <p className="mt-2 text-sm text-red-600">{error}</p>

            <button
              type="button"
              onClick={handleRetry}
              className="mt-5 rounded-lg bg-red-600 px-5 py-2.5 text-sm font-bold text-white hover:bg-red-700"
            >
              Try again
            </button>
          </div>
        )}

        {!loading && !error && internships.length === 0 && (
          <div className="mt-12 rounded-2xl border border-slate-200 bg-white p-10 text-center">
            <h2 className="text-xl font-bold text-navy-900">
              No internships found
            </h2>
            <p className="mt-2 text-slate-500">
              No internships match your current filters.
            </p>

            <button
              type="button"
              onClick={handleClearFilters}
              className="mt-5 rounded-lg bg-brand-600 px-5 py-2.5 text-sm font-bold text-white transition hover:bg-brand-700"
            >
              Clear filters
            </button>
          </div>
        )}

        {!loading && !error && internships.length > 0 && (
          <>
            <div className="mt-8 flex items-center justify-between">
              <h2 className="text-lg font-bold text-navy-900">
                Internship opportunities
              </h2>
              <p className="text-sm text-slate-500">
                Page {page} of {totalPages}
              </p>
            </div>

            <div className="mt-5 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
              {internships.map((internship) => (
                <article
                  key={internship.id}
                  className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm transition hover:-translate-y-1 hover:shadow-lg"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="text-sm font-bold text-brand-600">
                        {internship.company}
                      </p>

                      <h2 className="mt-2 text-lg font-extrabold text-navy-900">
                        {internship.role}
                      </h2>
                    </div>

                    <span className="rounded-lg bg-blue-50 px-3 py-1 text-xs font-bold text-brand-700">
                      Internship
                    </span>
                  </div>

                  <div className="mt-5 space-y-3 text-sm text-slate-600">
                    <p>
                      <span className="font-semibold text-slate-800">Location:</span>{' '}
                      {internship.location}
                    </p>

                    {internship.work_mode && (
                      <p>
                        <span className="font-semibold text-slate-800">Work mode:</span>{' '}
                        {internship.work_mode}
                      </p>
                    )}

                    {internship.stipend_amount !== null &&
                      internship.stipend_amount !== undefined && (
                        <p>
                          <span className="font-semibold text-slate-800">Stipend:</span>{' '}
                          {internship.stipend_currency || 'INR'}{' '}
                          {Number(internship.stipend_amount).toLocaleString('en-IN')}
                        </p>
                      )}

                    {internship.application_deadline && (
                      <p>
                        <span className="font-semibold text-slate-800">Deadline:</span>{' '}
                        {String(internship.application_deadline).slice(0, 10)}
                      </p>
                    )}
                  </div>

                  {internship.description && (
                    <p className="mt-5 line-clamp-3 text-sm leading-6 text-slate-500">
                      {internship.description}
                    </p>
                  )}

                  <div className="mt-6 flex flex-col gap-3">
                    <Link
                      to={`/internships/${internship.id}`}
                      className="inline-flex w-full items-center justify-center rounded-xl border border-brand-600 px-5 py-3 text-sm font-bold text-brand-700 transition hover:bg-brand-50"
                    >
                      View Details
                      <span className="ml-2" aria-hidden="true">→</span>
                    </Link>

                    {internship.application_url && (
                      <a
                        href={internship.application_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex w-full items-center justify-center rounded-xl bg-brand-600 px-5 py-3 text-sm font-bold text-white transition hover:bg-brand-700"
                      >
                        Apply now
                        <span className="ml-2" aria-hidden="true">↗</span>
                      </a>
                    )}
                  </div>
                </article>
              ))}
            </div>

            <div className="mt-10 flex items-center justify-center gap-5">
              <button
                type="button"
                disabled={page <= 1}
                onClick={() => setPage((current) => current - 1)}
                className="rounded-lg border border-slate-300 bg-white px-5 py-2.5 text-sm font-bold text-slate-700 transition hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-40"
              >
                Previous
              </button>

              <span className="text-sm font-semibold text-slate-600">
                Page {page} of {totalPages}
              </span>

              <button
                type="button"
                disabled={page >= totalPages}
                onClick={() => setPage((current) => current + 1)}
                className="rounded-lg border border-slate-300 bg-white px-5 py-2.5 text-sm font-bold text-slate-700 transition hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-40"
              >
                Next
              </button>
            </div>
          </>
        )}
      </div>
    </main>
  )
}

export default Internships
