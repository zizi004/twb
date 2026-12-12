import { LayoutDashboard, MicVocal } from 'lucide-react'
import { NavLink } from 'react-router'
import { navItems } from '@/components/layout/nav-items'
import { AccountLink } from '@/features/auth/account-link'
import { useAuth } from '@/hooks/use-auth'
import { cn } from '@/lib/utils'

export function Sidebar() {
  const auth = useAuth()
  return (
    <aside className="fixed inset-y-0 left-0 z-30 hidden w-60 flex-col border-r border-line bg-surface px-4 py-6 md:flex">
      <NavLink to="/" className="px-2">
        <span className="text-xl font-semibold tracking-tight text-brass">TWB Sound</span>
      </NavLink>
      <p className="mt-2 px-2 text-sm leading-5 text-muted">Find the sound. Hear the message. Grow in faith.</p>
      <nav aria-label="Primary" className="mt-8 flex flex-col gap-1">
        {navItems.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.end}
            className={({ isActive }) => cn(
              'flex min-h-11 items-center gap-3 rounded-xl px-3 text-sm font-semibold',
              isActive ? 'bg-soft text-brass' : 'text-ink hover:bg-canvas',
            )}
          >
            <item.icon aria-hidden="true" className="size-5" />
            {item.label}
          </NavLink>
        ))}
        <NavLink
          to="/studio"
          className={({ isActive }) => cn(
            'flex min-h-11 items-center gap-3 rounded-xl px-3 text-sm font-semibold',
            isActive ? 'bg-soft text-brass' : 'text-ink hover:bg-canvas',
          )}
        >
          <MicVocal aria-hidden="true" className="size-5" />
          Studio
        </NavLink>
        {auth.role === 'admin' ? (
          <NavLink
            to="/admin"
            className={({ isActive }) => cn(
              'flex min-h-11 items-center gap-3 rounded-xl px-3 text-sm font-semibold',
              isActive ? 'bg-soft text-brass' : 'text-ink hover:bg-canvas',
            )}
          >
            <LayoutDashboard aria-hidden="true" className="size-5" />
            Admin
          </NavLink>
        ) : null}
      </nav>
      <div className="mt-auto px-2 text-sm leading-5 text-muted">
        <AccountLink className="inline-flex font-semibold text-brass" />
      </div>
    </aside>
  )
}
