import { ChartColumn, Compass, Home, Library, Search, type LucideIcon } from 'lucide-react'

export type NavItem = {
  to: string
  label: string
  icon: LucideIcon
  end: boolean
}

export const navItems: NavItem[] = [
  { to: '/', label: 'Home', icon: Home, end: true },
  { to: '/discover', label: 'Discover', icon: Compass, end: false },
  { to: '/search', label: 'Search', icon: Search, end: false },
  { to: '/charts', label: 'Charts', icon: ChartColumn, end: false },
  { to: '/library', label: 'Library', icon: Library, end: false },
]
