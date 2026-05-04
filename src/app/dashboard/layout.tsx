import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { Sidebar } from '@/components/layout/Sidebar'
import type { Database } from '@/lib/supabase/types'

type Profile = Database['public']['Tables']['profiles']['Row']

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const supabase = await createClient()

  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const { data: profile } = await supabase
    .from('profiles')
    .select('full_name, role')
    .eq('id', user.id)
    .single<Pick<Profile, 'full_name' | 'role'>>()

  if (!profile) redirect('/login')

  return (
    <div className="dashboard-root">
      <Sidebar
        role={profile.role}
        userName={profile.full_name}
      />

      <div className="dashboard-main">
        {/* Top hairline bar with breadcrumb area */}
        <header className="dashboard-topbar">
          <div className="dashboard-topbar-rule" />
        </header>

        <main className="dashboard-content">
          {children}
        </main>
      </div>

      <style>{`
        .dashboard-root {
          display: flex;
          min-height: 100vh;
          background: var(--color-bone);
        }
        .dashboard-main {
          flex: 1;
          display: flex;
          flex-direction: column;
          min-width: 0;
          overflow: hidden;
        }
        .dashboard-topbar {
          position: sticky;
          top: 0;
          z-index: 10;
          background: var(--color-bone);
        }
        .dashboard-topbar-rule {
          height: 1px;
          background: var(--color-border);
        }
        .dashboard-content {
          flex: 1;
          padding: 48px 52px;
          overflow-y: auto;
        }
        @media (max-width: 900px) {
          .dashboard-content { padding: 28px 20px; }
        }
      `}</style>
    </div>
  )
}