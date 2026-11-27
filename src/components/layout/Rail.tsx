import {
  Activity,
  BadgeQuestionMark,
  ChartNoAxesCombined,
  LayoutDashboard,
  Package,
  ReceiptText,
  ScanLine,
  Settings2,
  Users,
} from 'lucide-react'
import type { ViewId } from '@/lib/types'

const items: { id: ViewId; label: string; icon: typeof Activity }[] = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard },
  { id: 'register', label: 'Register', icon: ScanLine },
  { id: 'products', label: 'Products', icon: Package },
  { id: 'orders', label: 'Orders', icon: ReceiptText },
  { id: 'customers', label: 'Customers', icon: Users },
  { id: 'insights', label: 'Insights', icon: ChartNoAxesCombined },
  { id: 'settings', label: 'Settings', icon: Settings2 },
]

interface RailProps {
  view: ViewId
  onChange: (view: ViewId) => void
}

export function Rail({ view, onChange }: RailProps) {
  return (
    <nav className="app-rail flex flex-col items-center py-5" aria-label="Primary navigation">
      <button
        type="button"
        onClick={() => onChange('overview')}
        className="relative grid size-11 place-items-center rounded-2xl bg-[#C8F169] text-[#141B23] shadow-[0_6px_22px_-10px_#C8F169] transition-transform hover:scale-105"
        aria-label="Meridian POS home"
      >
        <span className="text-[22px] font-black leading-none tracking-[-0.09em]">M</span>
        <span className="absolute -right-0.5 -top-0.5 size-2 rounded-full bg-[#FF8A5B] ring-2 ring-[#151B23]" />
      </button>

      <div className="mt-7 flex w-full flex-col items-center gap-1.5">
        {items.map((item) => {
          const active = view === item.id
          const Icon = item.icon
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onChange(item.id)}
              aria-current={active ? 'page' : undefined}
              title={item.label}
              className={`group relative flex w-[62px] flex-col items-center gap-1.5 rounded-xl py-2.5 text-[10px] font-medium transition-colors ${
                active
                  ? 'bg-white/10 text-[#C8F169]'
                  : 'text-white/45 hover:bg-white/5 hover:text-white/80'
              }`}
            >
              {active && (
                <span className="absolute -left-[6px] top-1/2 h-6 w-[3px] -translate-y-1/2 rounded-r-full bg-[#C8F169]" />
              )}
              <Icon size={19} strokeWidth={active ? 2.2 : 1.7} />
              <span>{item.label}</span>
            </button>
          )
        })}
      </div>

      <div className="mt-auto flex flex-col items-center gap-3">
        <button
          type="button"
          onClick={() => onChange('settings')}
          title="Help & settings"
          className="grid size-9 place-items-center rounded-full text-white/40 transition-colors hover:bg-white/5 hover:text-white/80"
        >
          <BadgeQuestionMark size={18} />
        </button>
        <div className="grid size-9 place-items-center rounded-full bg-gradient-to-br from-violet-400 to-indigo-600 text-[11px] font-bold text-white ring-2 ring-white/10">
          AM
        </div>
      </div>
    </nav>
  )
}
