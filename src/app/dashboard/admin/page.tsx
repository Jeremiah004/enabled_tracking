import { createClient } from '@/lib/supabase/server'
import {
  BookOpen,
  GraduationCap,
  Clock,
  ArrowRight,
} from 'lucide-react'

// ── Helpers ──────────────────────────────────────────────────
function formatDate(dateStr: string) {
  return new Date(dateStr).toLocaleDateString('en-GB', {
    day:   '2-digit',
    month: 'short',
    year:  'numeric',
  })
}

function formatDuration(mins: number | null) {
  if (!mins) return '—'
  const h = Math.floor(mins / 60)
  const m = mins % 60
  if (h === 0) return `${m}m`
  return m === 0 ? `${h}h` : `${h}h ${m}m`
}

// ── Page (RSC) ───────────────────────────────────────────────
export default async function AdminOverviewPage() {
  const supabase = await createClient()

  // ── Parallel data fetches ────────────────────────────────
  const [
    { count: totalSessions },
    { count: totalTutors },
    { count: pendingPayments },
    { data: recentSessions },
  ] = await Promise.all([
    supabase
      .from('sessions')
      .select('*', { count: 'exact', head: true }),

    supabase
      .from('profiles')
      .select('*', { count: 'exact', head: true })
      .eq('role', 'tutor'),

    supabase
      .from('sessions')
      .select('*', { count: 'exact', head: true })
      .eq('is_paid', false),

    supabase
      .from('sessions')
      .select(`
        id,
        subject,
        session_date,
        start_time,
        end_time,
        duration_mins,
        is_paid,
        tutor:profiles!sessions_tutor_id_fkey ( full_name ),
        student:students!sessions_student_id_fkey ( name )
      `)
      .order('session_date', { ascending: false })
      .limit(5),
  ])

  const stats = [
    {
      label: 'Total Sessions',
      value: totalSessions ?? 0,
      icon:  BookOpen,
      note:  'All time',
    },
    {
      label: 'Active Tutors',
      value: totalTutors ?? 0,
      icon:  GraduationCap,
      note:  'On roster',
    },
    {
      label: 'Pending Payments',
      value: pendingPayments ?? 0,
      icon:  Clock,
      note:  'Unpaid sessions',
      alert: (pendingPayments ?? 0) > 0,
    },
  ]

  return (
    <div className="admin-page">

      {/* Page heading */}
      <div className="admin-heading">
        <p className="admin-heading-eyebrow">Administration</p>
        <h2 className="admin-heading-title">Overview</h2>
        <p className="admin-heading-date">
          {new Date().toLocaleDateString('en-GB', {
            weekday: 'long', day: 'numeric', month: 'long', year: 'numeric',
          })}
        </p>
      </div>

      <div className="admin-rule" />

      {/* ── QUICK STATS ───────────────────────────────────── */}
      <section className="stats-section" aria-label="Quick statistics">
        <div className="stats-grid">
          {stats.map((stat) => {
            const Icon = stat.icon
            return (
              <div
                key={stat.label}
                className={`stat-card${stat.alert ? ' stat-card--alert' : ''}`}
              >
                <div className="stat-card-top">
                  <span className="stat-label">{stat.label}</span>
                  <Icon
                    size={14}
                    strokeWidth={1.25}
                    className="stat-icon"
                    aria-hidden="true"
                  />
                </div>
                <span className="stat-value">{stat.value}</span>
                <span className="stat-note">{stat.note}</span>
              </div>
            )
          })}
        </div>
      </section>

      {/* ── RECENT SESSIONS ───────────────────────────────── */}
      <section className="sessions-section" aria-label="Recent sessions">
        <div className="sessions-header">
          <h3 className="sessions-title">Recent Sessions</h3>
          <a href="/admin/sessions" className="sessions-view-all">
            View all
            <ArrowRight size={12} strokeWidth={1.5} />
          </a>
        </div>

        <div className="sessions-table-wrapper">
          <table className="sessions-table">
            <thead>
              <tr>
                {['Date', 'Student', 'Tutor', 'Subject', 'Duration', 'Status'].map(h => (
                  <th key={h} className="sessions-th">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {!recentSessions || recentSessions.length === 0 ? (
                <tr>
                  <td colSpan={6} className="sessions-empty">
                    No sessions recorded yet.
                  </td>
                </tr>
              ) : (
                recentSessions.map((session, i) => (
                  <tr key={session.id} className="sessions-tr" style={{ animationDelay: `${i * 60}ms` }}>
                    <td className="sessions-td sessions-td--date">
                      {formatDate(session.session_date)}
                    </td>
                    <td className="sessions-td">
                      {(session.student as any)?.name ?? '—'}
                    </td>
                    <td className="sessions-td sessions-td--muted">
                      {(session.tutor as any)?.full_name ?? '—'}
                    </td>
                    <td className="sessions-td">
                      {session.subject}
                    </td>
                    <td className="sessions-td sessions-td--muted">
                      {formatDuration(session.duration_mins)}
                    </td>
                    <td className="sessions-td">
                      <span className={`badge ${session.is_paid ? 'badge--paid' : 'badge--pending'}`}>
                        {session.is_paid ? 'Paid' : 'Pending'}
                      </span>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>

      <style>{`
        .admin-page {
          display: flex;
          flex-direction: column;
          gap: 0;
          max-width: 1000px;
          animation: fadeIn 0.5s ease both;
        }
        @keyframes fadeIn {
          from { opacity: 0; transform: translateY(10px); }
          to   { opacity: 1; transform: translateY(0); }
        }

        /* Heading */
        .admin-heading {
          margin-bottom: 32px;
        }
        .admin-heading-eyebrow {
          font-family: var(--font-sans);
          font-size: 10px;
          font-weight: 300;
          letter-spacing: 0.3em;
          text-transform: uppercase;
          color: var(--color-muted);
          margin: 0 0 6px;
        }
        .admin-heading-title {
          font-family: var(--font-serif);
          font-size: 38px;
          font-weight: 300;
          color: var(--color-charcoal);
          margin: 0 0 4px;
          letter-spacing: 0.02em;
        }
        .admin-heading-date {
          font-family: var(--font-sans);
          font-size: 12px;
          font-weight: 300;
          color: var(--color-muted);
          margin: 0;
        }

        .admin-rule {
          height: 1px;
          background: var(--color-border);
          margin-bottom: 40px;
        }

        /* Stats */
        .stats-section { margin-bottom: 52px; }
        .stats-grid {
          display: grid;
          grid-template-columns: repeat(3, 1fr);
          gap: 1px;
          background: var(--color-border);
          border: 1px solid var(--color-border);
        }
        .stat-card {
          background: var(--color-bone);
          padding: 28px 28px 24px;
          display: flex;
          flex-direction: column;
          gap: 0;
          position: relative;
          transition: background 0.2s ease;
        }
        .stat-card:hover { background: var(--color-parchment); }
        .stat-card--alert .stat-value { color: #b94a3e; }

        .stat-card-top {
          display: flex;
          align-items: flex-start;
          justify-content: space-between;
          margin-bottom: 14px;
        }
        .stat-label {
          font-family: var(--font-sans);
          font-size: 10px;
          font-weight: 300;
          letter-spacing: 0.2em;
          text-transform: uppercase;
          color: var(--color-muted);
        }
        .stat-icon { color: var(--color-muted); margin-top: 1px; }
        .stat-value {
          font-family: var(--font-serif);
          font-size: 44px;
          font-weight: 300;
          color: var(--color-charcoal);
          line-height: 1;
          margin-bottom: 6px;
        }
        .stat-note {
          font-family: var(--font-sans);
          font-size: 11px;
          font-weight: 300;
          color: var(--color-muted);
        }

        /* Sessions */
        .sessions-section { }
        .sessions-header {
          display: flex;
          align-items: baseline;
          justify-content: space-between;
          margin-bottom: 16px;
        }
        .sessions-title {
          font-family: var(--font-serif);
          font-size: 20px;
          font-weight: 300;
          color: var(--color-charcoal);
          letter-spacing: 0.02em;
        }
        .sessions-view-all {
          font-family: var(--font-sans);
          font-size: 11px;
          font-weight: 300;
          letter-spacing: 0.12em;
          text-transform: uppercase;
          color: var(--color-muted);
          text-decoration: none;
          display: flex;
          align-items: center;
          gap: 5px;
          transition: color 0.15s ease;
        }
        .sessions-view-all:hover { color: var(--color-charcoal); }

        .sessions-table-wrapper {
          border: 1px solid var(--color-border);
          overflow-x: auto;
        }
        .sessions-table {
          width: 100%;
          border-collapse: collapse;
        }
        .sessions-th {
          font-family: var(--font-sans);
          font-size: 9px;
          font-weight: 400;
          letter-spacing: 0.22em;
          text-transform: uppercase;
          color: var(--color-muted);
          padding: 12px 20px;
          text-align: left;
          border-bottom: 1px solid var(--color-border);
          background: var(--color-parchment);
          white-space: nowrap;
        }
        .sessions-tr {
          border-bottom: 1px solid var(--color-border);
          animation: rowIn 0.4s ease both;
          transition: background 0.15s ease;
        }
        .sessions-tr:last-child { border-bottom: none; }
        .sessions-tr:hover { background: var(--color-parchment); }
        @keyframes rowIn {
          from { opacity: 0; }
          to   { opacity: 1; }
        }
        .sessions-td {
          font-family: var(--font-sans);
          font-size: 13px;
          font-weight: 300;
          color: var(--color-charcoal);
          padding: 16px 20px;
          vertical-align: middle;
          white-space: nowrap;
        }
        .sessions-td--date {
          font-family: var(--font-serif);
          font-size: 14px;
          font-style: italic;
          font-weight: 300;
        }
        .sessions-td--muted { color: var(--color-muted); }

        .sessions-empty {
          font-family: var(--font-sans);
          font-size: 13px;
          font-weight: 300;
          color: var(--color-muted);
          padding: 40px 20px;
          text-align: center;
          font-style: italic;
        }

        /* Badges */
        .badge {
          display: inline-block;
          font-family: var(--font-sans);
          font-size: 9px;
          font-weight: 400;
          letter-spacing: 0.18em;
          text-transform: uppercase;
          padding: 3px 9px;
          border: 1px solid currentColor;
        }
        .badge--paid    { color: #4a7c59; }
        .badge--pending { color: #b94a3e; }

        @media (max-width: 700px) {
          .stats-grid { grid-template-columns: 1fr; }
        }
      `}</style>
    </div>
  )
}