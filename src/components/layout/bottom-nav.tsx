import { NavLink } from 'react-router'
import { navItems } from '@/components/layout/nav-items'
import { cn } from '@/lib/utils'

export function BottomNav() {
  return (
    <nav aria-label="Primary" className="border-t border-line bg-surface pb-[env(safe-area-inset-bottom)] md:hidden">
      <ul className="grid grid-cols-5">
        {navItems.map((item) => (
          <li key={item.to}>
            <NavLink
              to={item.to}
              end={item.end}
              className={({ isActive }) => cn(
                'flex min-h-16 flex-col items-center justify-center gap-1 text-[11px] font-semibold',
                isActive ? 'text-brass' : 'text-muted',
              )}
            >
              <item.icon aria-hidden="true" className="size-5" />
              {item.label}
            </NavLink>
          </li>
        ))}
      </ul>
    </nav>
  )
}
