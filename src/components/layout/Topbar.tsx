import { useEffect, useState, type ReactNode } from 'react'
import { ChevronRight, Moon, Store, Sun } from 'lucide-react'
import { clockTime, longDate } from '@/lib/format'
import type { ViewId } from '@/lib/types'

const titles: Record<ViewId, { title: string; subtitle: string }> = {
  overview: { title: 'Overview', subtitle: 'A live read on today at Market Street' },
  register: { title: 'Register', subtitle: 'Ring in the next sale' },
  products: { title: 'Products', subtitle: 'Catalog, pricing and stock levels' },
  orders: { title: 'Orders', subtitle: 'Every ticket from this shift' },
  customers: { title: 'Customers', subtitle: 'Regulars, rewards and visits' },
  insights: { title: 'Insights', subtitle: 'Patterns worth acting on' },
  settings: { title: 'Settings', subtitle: 'Terminal, store and preferences' },
}

interface TopbarProps {
  view: ViewId
  palette: ReactNode
  dark: boolean
  onToggleTheme: () => void
  online: boolean
}

export function Topbar({ view, palette, dark, onToggleTheme, online }: TopbarProps) {
  const [now, setNow] = useState(() => new Date())

  useEffect(() => {
    const timer = window.setInterval(() => setNow(new Date()), 20_000)
    return () => window.clearInterval(timer)
  }, [])

  const meta = titles[view]

  return (
    <header className="flex h-[74px] shrink-0 items-center gap-5 border-b border-border bg-card/80 px-6 backdrop-blur-md">
      <div className="min-w-0 shrink-0">
        <div className="flex items-center gap-1.5 text-[11px] font-medium text-muted-foreground">
          <Store size={12} />
          <span>Market Street</span>
          <ChevronRight size={12} className="opacity-50" />
          <span className="text-foreground/70">{meta.title}</span>
        </div>
        <h1 className="mt-1 truncate text-[19px] font-semibold tracking-[-0.03em]">
          {meta.title}
          <span className="ml-2 hidden text-[12px] font-normal tracking-normal text-muted-foreground xl:inline">
            {meta.subtitle}
          </span>
        </h1>
      </div>

      <div className="mx-auto flex w-full max-w-[420px] justify-center">{palette}</div>

      <div className="flex shrink-0 items-center gap-3">
        <div className="hidden text-right lg:block">
          <div className="num text-[13px] font-semibold">{clockTime(now)}</div>
          <div className="text-[10px] text-muted-foreground">{longDate(now)}</div>
        </div>
        <span className="hidden h-7 w-px bg-border lg:block" />
        <div className="hidden items-center gap-2 rounded-full border border-border bg-background px-3 py-1.5 text-[11px] font-medium md:flex">
          <span
            className={`size-1.5 rounded-full ${online ? 'bg-emerald-500 meridian-breathe' : 'bg-amber-500'}`}
          />
          {online ? 'Shift 07 open' : 'Demo shift'}
        </div>
        <button
          type="button"
          onClick={onToggleTheme}
          title={dark ? 'Switch to light theme' : 'Switch to dark theme'}
          className="grid size-9 place-items-center rounded-full border border-border bg-background text-muted-foreground transition-colors hover:text-foreground"
        >
          {dark ? <Sun size={16} /> : <Moon size={16} />}
        </button>
      </div>
    </header>
  )
}
