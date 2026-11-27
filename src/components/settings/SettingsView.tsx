import { useState } from 'react'
import { ExternalLink, Cpu, Database, HardDrive, MemoryStick, RefreshCw, RotateCcw, ShieldCheck, Store } from 'lucide-react'
import { toast } from '@/components/toast-stack'
import { bytes, uptime } from '@/lib/format'
import type { ProcessInfo, TerminalInfo } from '@/lib/types'

interface SettingsViewProps {
  info: TerminalInfo
  source: 'live' | 'demo'
  processes: ProcessInfo[]
  processSource: 'live' | 'demo'
  dbPath: string
  dark: boolean
  autoPrint: boolean
  onAutoPrintChange: (value: boolean) => void
  onToggleTheme: () => void
  onRefresh: () => void
  onOpenDocs: () => void
  onReset: () => void
}

function Toggle({ checked, onChange, label, description }: {
  checked: boolean
  onChange: (value: boolean) => void
  label: string
  description: string
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      onClick={() => onChange(!checked)}
      className="flex w-full items-center justify-between gap-4 rounded-xl border border-border bg-background p-3 text-left transition-colors hover:bg-muted/50"
    >
      <span>
        <span className="block text-[12px] font-semibold">{label}</span>
        <span className="mt-0.5 block text-[10px] text-muted-foreground">{description}</span>
      </span>
      <span className={`relative h-5 w-9 shrink-0 rounded-full transition-colors ${checked ? 'bg-primary' : 'bg-muted'}`}>
        <span className={`absolute top-0.5 size-4 rounded-full bg-white shadow transition-all ${checked ? 'left-[18px]' : 'left-0.5'}`} />
      </span>
    </button>
  )
}

function Diagnostic({ icon: Icon, label, value, sub, title }: {
  icon: typeof Cpu
  label: string
  value: string
  sub?: string
  title?: string
}) {
  return (
    <div className="flex items-center gap-3 rounded-xl border border-border bg-background p-3">
      <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-accent text-accent-foreground">
        <Icon size={15} />
      </span>
      <span className="min-w-0">
        <span className="eyebrow block">{label}</span>
        <span className="num mt-1 block truncate text-[13px] font-semibold" title={title ?? value}>{value}</span>
        {sub && <span className="mt-0.5 block truncate text-[10px] text-muted-foreground">{sub}</span>}
      </span>
    </div>
  )
}

export function SettingsView({
  info,
  source,
  processes,
  processSource,
  dbPath,
  dark,
  autoPrint,
  onAutoPrintChange,
  onToggleTheme,
  onRefresh,
  onOpenDocs,
  onReset,
}: SettingsViewProps) {
  const [store, setStore] = useState({
    name: 'Meridian Market Street',
    address: '218 Valencia St, San Francisco',
    currency: 'USD',
    tax: '8.25',
  })
  const [prefs, setPrefs] = useState({ sounds: true, lowStock: true, receipts: true })

  const setPref = (key: keyof typeof prefs, value: boolean) =>
    setPrefs((current) => ({ ...current, [key]: value }))

  return (
    <div className="scroll-slim min-h-0 flex-1 overflow-y-auto px-6 py-6">
      <div className="mx-auto max-w-[1180px] space-y-5">
        <div className="grid gap-4 lg:grid-cols-2">
          <div className="surface p-5">
            <div className="flex items-center gap-2">
              <Store size={15} className="text-primary" />
              <span className="eyebrow">Store profile</span>
            </div>
            <h2 className="mt-2 text-[17px] font-semibold tracking-[-0.03em]">Market Street</h2>
            <div className="mt-5 space-y-3">
              <label className="block text-[11px] font-semibold">
                Store name
                <input
                  value={store.name}
                  onChange={(event) => setStore({ ...store, name: event.target.value })}
                  className="mt-1.5 h-9 w-full rounded-lg border border-input bg-background px-3 text-[12px] font-normal outline-none focus:border-primary/50"
                />
              </label>
              <label className="block text-[11px] font-semibold">
                Address
                <input
                  value={store.address}
                  onChange={(event) => setStore({ ...store, address: event.target.value })}
                  className="mt-1.5 h-9 w-full rounded-lg border border-input bg-background px-3 text-[12px] font-normal outline-none focus:border-primary/50"
                />
              </label>
              <div className="grid grid-cols-2 gap-3">
                <label className="block text-[11px] font-semibold">
                  Currency
                  <select
                    value={store.currency}
                    onChange={(event) => setStore({ ...store, currency: event.target.value })}
                    className="mt-1.5 h-9 w-full rounded-lg border border-input bg-background px-3 text-[12px] font-normal"
                  >
                    {['USD', 'EUR', 'GBP', 'CAD'].map((item) => <option key={item}>{item}</option>)}
                  </select>
                </label>
                <label className="block text-[11px] font-semibold">
                  Tax rate (%)
                  <input
                    value={store.tax}
                    onChange={(event) => setStore({ ...store, tax: event.target.value })}
                    className="mt-1.5 h-9 w-full rounded-lg border border-input bg-background px-3 text-[12px] font-normal outline-none focus:border-primary/50"
                  />
                </label>
              </div>
            </div>
            <p className="mt-4 text-[10px] text-muted-foreground">
              Profile fields are preview-only; the catalog, customers and orders save locally.
            </p>
          </div>

          <div className="surface p-5">
            <div className="flex items-center justify-between">
              <div>
                <div className="eyebrow">Preferences</div>
                <h2 className="mt-1 text-[15px] font-semibold tracking-[-0.02em]">Register behaviour</h2>
              </div>
              <ShieldCheck size={16} className="text-muted-foreground" />
            </div>
            <div className="mt-4 space-y-2">
              <Toggle
                label="Dark appearance"
                description="Use the ink theme across the app"
                checked={dark}
                onChange={onToggleTheme}
              />
              <Toggle
                label="Payment sounds"
                description="Soft confirmation tone on a completed sale"
                checked={prefs.sounds}
                onChange={(value) => setPref('sounds', value)}
              />
              <Toggle
                label="Auto-print receipts"
                description="Feed a thermal receipt after every completed sale"
                checked={autoPrint}
                onChange={onAutoPrintChange}
              />
              <Toggle
                label="Low-stock alerts"
                description="Warn when an item drops below 15 units"
                checked={prefs.lowStock}
                onChange={(value) => setPref('lowStock', value)}
              />
              <Toggle
                label="Digital receipts"
                description="Offer a receipt by email or text"
                checked={prefs.receipts}
                onChange={(value) => setPref('receipts', value)}
              />
              <p className="pt-1 text-[10px] text-muted-foreground">
                Completed tickets can be reprinted from Orders.
              </p>
            </div>
          </div>
        </div>

        <div className="surface overflow-hidden">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border px-5 py-4">
            <div>
              <div className="eyebrow">Terminal diagnostics</div>
              <h2 className="mt-1 text-[15px] font-semibold tracking-[-0.02em]">Live from the Rust backend</h2>
            </div>
            <div className="flex items-center gap-2">
              <span className={`rounded-full px-2 py-1 text-[10px] font-bold uppercase tracking-wider ${source === 'live' ? 'bg-emerald-500/10 text-emerald-600' : 'bg-amber-500/10 text-amber-600'}`}>
                {source === 'live' ? 'sysinfo connected' : 'demo fallback'}
              </span>
              <button
                type="button"
                onClick={() => {
                  onRefresh()
                  toast('Telemetry refreshed', { type: 'success', duration: 1800 })
                }}
                className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-border px-2.5 text-[11px] font-semibold hover:bg-muted"
              >
                <RefreshCw size={12} /> Refresh
              </button>
              <button
                type="button"
                onClick={onOpenDocs}
                className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-border px-2.5 text-[11px] font-semibold hover:bg-muted"
              >
                <ExternalLink size={12} /> Docs
              </button>
            </div>
          </div>

          <div className="grid gap-3 p-5 sm:grid-cols-2 xl:grid-cols-4">
            <Diagnostic icon={Cpu} label="Processor" value={`${info.cpuUsage.toFixed(1)}%`} sub={`${info.cpuCores} cores · ${info.cpuModel}`} />
            <Diagnostic icon={MemoryStick} label="Memory" value={bytes(info.memoryUsedBytes)} sub={`${info.memoryPercent}% of ${bytes(info.memoryTotalBytes)}`} />
            <Diagnostic icon={HardDrive} label="Disk" value={`${info.diskPercent}%`} sub={`${bytes(info.diskAvailableBytes)} of ${bytes(info.diskTotalBytes)} free`} />
            <Diagnostic icon={RefreshCw} label="Uptime" value={uptime(info.uptimeSeconds)} sub={`${info.processCount} running processes`} />
          </div>

          <div className="grid gap-4 border-t border-border px-5 py-4 md:grid-cols-2">
            <div>
              <div className="eyebrow">Host</div>
              <div className="mt-2 space-y-1 text-[12px]">
                <div className="flex justify-between gap-3"><span className="text-muted-foreground">Name</span><span className="num font-medium">{info.hostName}</span></div>
                <div className="flex justify-between gap-3"><span className="text-muted-foreground">Operating system</span><span className="truncate text-right font-medium">{info.osName}</span></div>
                <div className="flex justify-between gap-3"><span className="text-muted-foreground">Kernel</span><span className="num font-medium">{info.kernelVersion || '—'}</span></div>
                <div className="flex justify-between gap-3"><span className="text-muted-foreground">App version</span><span className="num font-medium">{info.appVersion}</span></div>
              </div>
            </div>
            <div>
              <div className="eyebrow">Busiest processes · {processSource === 'live' ? 'live' : 'demo'}</div>
              <div className="mt-2 space-y-1.5">
                {processes.slice(0, 5).map((process) => (
                  <div key={process.pid} className="flex items-center gap-2 text-[11px]">
                    <span className="num w-12 shrink-0 text-muted-foreground">#{process.pid}</span>
                    <span className="min-w-0 flex-1 truncate font-medium">{process.name}</span>
                    <span className="num text-muted-foreground">{bytes(process.memoryBytes)}</span>
                    <span className="num w-10 text-right font-semibold">{process.cpuUsage.toFixed(1)}%</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>

        <div className="surface space-y-4 p-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <div className="eyebrow">Session data</div>
              <h2 className="mt-1 text-[14px] font-semibold">Stored locally, saved automatically</h2>
            </div>
            <span className="rounded-full bg-primary/10 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-primary">
              {dbPath.startsWith('Browser') ? 'localStorage' : 'SQLite'}
            </span>
          </div>

          <Diagnostic
            icon={Database}
            label="Database location"
            value={dbPath}
            title={dbPath}
            sub={dbPath.startsWith('Browser')
              ? 'Preview mode: changes are cached in this browser.'
              : 'Products, customers and orders persist across restarts.'}
          />

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-4">
            <div>
              <h3 className="text-[12px] font-semibold">Reset to demo state</h3>
              <p className="mt-1 text-[11px] text-muted-foreground">
                Restores the sample catalog, customers and orders, then writes them to local storage.
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                onReset()
                toast('Demo data restored', { type: 'success' })
              }}
              className="inline-flex h-9 items-center gap-2 rounded-xl border border-border px-3 text-[12px] font-semibold hover:bg-muted"
            >
              <RotateCcw size={14} /> Reset session
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
