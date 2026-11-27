import { useState } from 'react'
import { Mail, Phone, Plus, Search, Sparkles, UserRoundPlus, X } from 'lucide-react'
import { toast } from '@/components/toast-stack'
import { currency, number } from '@/lib/format'
import type { Customer } from '@/lib/types'

interface CustomersViewProps {
  customers: Customer[]
  onAdd: (customer: Customer) => void
}

const tierStyle: Record<Customer['tier'], string> = {
  Gold: 'bg-amber-500/12 text-amber-700 dark:text-amber-400',
  Silver: 'bg-slate-400/15 text-slate-600 dark:text-slate-300',
  Member: 'bg-primary/10 text-primary',
}

export function CustomersView({ customers, onAdd }: CustomersViewProps) {
  const [query, setQuery] = useState('')
  const [adding, setAdding] = useState(false)
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')

  const filtered = customers.filter((customer) => {
    const term = query.trim().toLowerCase()
    return (
      !term ||
      customer.name.toLowerCase().includes(term) ||
      customer.email.toLowerCase().includes(term) ||
      customer.tier.toLowerCase().includes(term)
    )
  })

  const submit = () => {
    if (!name.trim()) return
    const customer: Customer = {
      id: `c-${Date.now()}`,
      name: name.trim(),
      email: email.trim() || 'new@example.com',
      phone: '+1 415 000 0000',
      tier: 'Member',
      visits: 0,
      lifetimeSpend: 0,
      joined: new Date().toISOString().slice(0, 10),
      tone: 'bg-indigo-100 text-indigo-700',
    }
    onAdd(customer)
    setName('')
    setEmail('')
    setAdding(false)
    toast(`${customer.name} added to customers`, { type: 'success' })
  }

  return (
    <div className="scroll-slim min-h-0 flex-1 overflow-y-auto px-6 py-6">
      <div className="mx-auto max-w-[1320px] space-y-5">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <div className="eyebrow">Relationships</div>
            <h2 className="mt-1 text-[17px] font-semibold tracking-[-0.03em]">
              {customers.length} known customers
            </h2>
            <p className="mt-1 text-[12px] text-muted-foreground">
              {customers.filter((customer) => customer.tier === 'Gold').length} Gold members · repeat rate 42%
            </p>
          </div>
          <button
            type="button"
            onClick={() => setAdding(true)}
            className="inline-flex h-9 items-center gap-2 rounded-xl bg-primary px-3 text-[12px] font-semibold text-primary-foreground hover:opacity-90"
          >
            <UserRoundPlus size={14} /> Add customer
          </button>
        </div>

        <div className="relative max-w-sm">
          <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
          <input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search name, email or tier…"
            className="h-9 w-full rounded-xl border border-input bg-card pl-9 pr-3 text-[13px] outline-none focus:border-primary/50 focus:ring-2 focus:ring-ring/20"
          />
        </div>

        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {filtered.map((customer) => {
            const initials = customer.name
              .split(' ')
              .map((part) => part[0])
              .slice(0, 2)
              .join('')
            return (
              <div key={customer.id} className="surface group p-5 transition-transform hover:-translate-y-0.5">
                <div className="flex items-start justify-between">
                  <div className={`grid size-11 place-items-center rounded-full text-[13px] font-bold ${customer.tone}`}>
                    {initials}
                  </div>
                  <span className={`rounded-full px-2 py-1 text-[10px] font-bold ${tierStyle[customer.tier]}`}>
                    {customer.tier}
                  </span>
                </div>
                <h3 className="mt-4 text-[15px] font-semibold tracking-[-0.02em]">{customer.name}</h3>
                <div className="mt-2 space-y-1 text-[11px] text-muted-foreground">
                  <div className="flex items-center gap-2"><Mail size={12} /> {customer.email}</div>
                  <div className="flex items-center gap-2"><Phone size={12} /> {customer.phone}</div>
                </div>
                <div className="mt-4 grid grid-cols-2 gap-3 border-t border-border pt-4">
                  <div>
                    <div className="eyebrow">Visits</div>
                    <div className="num mt-1 text-[18px] font-bold">{number(customer.visits)}</div>
                  </div>
                  <div>
                    <div className="eyebrow">Lifetime</div>
                    <div className="num mt-1 text-[18px] font-bold">{currency(customer.lifetimeSpend, 0)}</div>
                  </div>
                </div>
                <div className="mt-3 flex items-center gap-1.5 text-[10px] text-muted-foreground">
                  <Sparkles size={11} /> Member since {customer.joined}
                </div>
              </div>
            )
          })}
          {!filtered.length && (
            <div className="surface col-span-full grid place-items-center p-10 text-center text-[13px] text-muted-foreground">
              No customers match “{query}”.
            </div>
          )}
        </div>
      </div>

      {adding && (
        <div className="fixed inset-0 z-50 grid place-items-center bg-black/30 p-6 backdrop-blur-sm">
          <div className="surface w-full max-w-sm p-5 shadow-2xl">
            <div className="flex items-center justify-between">
              <h2 className="text-[16px] font-semibold">Add customer</h2>
              <button type="button" onClick={() => setAdding(false)} className="grid size-8 place-items-center rounded-lg hover:bg-muted">
                <X size={16} />
              </button>
            </div>
            <div className="mt-5 space-y-3">
              <label className="block text-[11px] font-semibold">
                Full name
                <input
                  autoFocus
                  value={name}
                  onChange={(event) => setName(event.target.value)}
                  className="mt-1.5 h-9 w-full rounded-lg border border-input bg-background px-3 text-[13px] font-normal outline-none focus:border-primary/50"
                  placeholder="e.g. Jamie Park"
                />
              </label>
              <label className="block text-[11px] font-semibold">
                Email
                <input
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  className="mt-1.5 h-9 w-full rounded-lg border border-input bg-background px-3 text-[13px] font-normal outline-none focus:border-primary/50"
                  placeholder="jamie@example.com"
                />
              </label>
            </div>
            <div className="mt-5 flex justify-end gap-2">
              <button type="button" onClick={() => setAdding(false)} className="h-9 rounded-xl border border-border px-4 text-[12px] font-semibold hover:bg-muted">Cancel</button>
              <button type="button" onClick={submit} className="inline-flex h-9 items-center gap-2 rounded-xl bg-primary px-4 text-[12px] font-semibold text-primary-foreground">
                <Plus size={14} /> Add
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
