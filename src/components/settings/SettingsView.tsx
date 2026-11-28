import { useState, type FormEvent } from 'react'
import { ExternalLink, Cpu, Database, Eye, EyeOff, HardDrive, MemoryStick, RefreshCw, RotateCcw, Save, ShieldCheck, Smartphone, Store } from 'lucide-react'
import { sileo } from 'sileo'
import { Combobox, type ComboboxOption } from '@/components/combobox'
import { CURRENCIES } from '@/lib/currency'
import { bytes, currencySymbol, uptime } from '@/lib/format'
import type { MpesaCredentials, ProcessInfo, TerminalInfo } from '@/lib/types'

interface SettingsViewProps {
  info: TerminalInfo
  source: 'live' | 'demo'
  processes: ProcessInfo[]
  processSource: 'live' | 'demo'
  dbPath: string
  dark: boolean
  currency: string
  onCurrencyChange: (code: string) => Promise<void>
  autoPrint: boolean
  onAutoPrintChange: (value: boolean) => void
  onToggleTheme: () => void
  onRefresh: () => void
  onOpenDocs: () => void
  onReset: () => void
  mpesaCredentials: MpesaCredentials | null
  onSaveMpesa: (credentials: MpesaCredentials) => Promise<void>
}

const currencyOptions: ComboboxOption[] = CURRENCIES.map((item) => ({
  value: item.code,
  label: `${item.code} — ${item.name}`,
  description: item.name,
  keywords: [item.code],
}))

function currencyOption(code: string): ComboboxOption {
  return currencyOptions.find((option) => option.value === code) ?? currencyOptions[0]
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

const emptyMpesa: MpesaCredentials = {
  environment: 'sandbox',
  consumerKey: '',
  consumerSecret: '',
  businessShortcode: '',
  passkey: '',
  callbackUrl: '',
}

const mpesaFields: readonly {
  key: Exclude<keyof MpesaCredentials, 'environment'>
  label: string
  placeholder: string
  secret?: boolean
  hint?: string
}[] = [
  { key: 'consumerKey', label: 'Consumer key', placeholder: 'Daraja consumer key', hint: 'From your Daraja app credentials' },
  { key: 'consumerSecret', label: 'Consumer secret', placeholder: 'Daraja consumer secret', secret: true },
  { key: 'businessShortcode', label: 'Business shortcode', placeholder: '174379', hint: 'Paybill or till number' },
  { key: 'passkey', label: 'M-Pesa passkey', placeholder: 'STK push passkey', secret: true, hint: 'Generated for your shortcode' },
  { key: 'callbackUrl', label: 'STK callback URL', placeholder: 'https://example.com/mpesa/callback', hint: 'Public HTTPS URL Safaricom posts the result to' },
]

function MpesaSettingsCard({ credentials, onSave }: {
  credentials: MpesaCredentials | null
  onSave: (value: MpesaCredentials) => Promise<void>
}) {
  const [form, setForm] = useState<MpesaCredentials>(() => credentials ?? emptyMpesa)
  const [reveal, setReveal] = useState(false)
  const [saving, setSaving] = useState(false)

  function setField<K extends keyof MpesaCredentials>(key: K, value: MpesaCredentials[K]) {
    setForm((current) => ({ ...current, [key]: value }))
  }

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const next: MpesaCredentials = {
      environment: form.environment,
      consumerKey: form.consumerKey.trim(),
      consumerSecret: form.consumerSecret.trim(),
      businessShortcode: form.businessShortcode.trim(),
      passkey: form.passkey.trim(),
      callbackUrl: form.callbackUrl.trim(),
    }
    const missing = (Object.keys(next) as (keyof MpesaCredentials)[]).filter((key) => !next[key].trim())
    if (missing.length) {
      sileo.error({
        title: 'Complete every M-Pesa field',
        description: `${missing.length} required ${missing.length === 1 ? 'field is' : 'fields are'} empty.`,
        duration: 3200,
      })
      return
    }
    if (!/^\d+$/.test(next.businessShortcode)) {
      sileo.error({ title: 'Invalid business shortcode', description: 'Use digits only, e.g. 174379.', duration: 3200 })
      return
    }
    try {
      const url = new URL(next.callbackUrl)
      if (url.protocol !== 'https:' && url.protocol !== 'http:') throw new Error('bad protocol')
    } catch {
      sileo.error({ title: 'Invalid callback URL', description: 'Enter a full https:// callback URL.', duration: 3200 })
      return
    }

    setSaving(true)
    try {
      await onSave(next)
      sileo.success({
        title: 'M-Pesa credentials saved',
        description: `${next.environment === 'sandbox' ? 'Sandbox' : 'Production'} · shortcode ${next.businessShortcode}`,
        duration: 3200,
      })
    } catch (error) {
      sileo.error({
        title: 'Could not save M-Pesa credentials',
        description: error instanceof Error ? error.message : 'Local storage is unavailable.',
      })
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="surface p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-center gap-2">
          <Smartphone size={15} className="text-emerald-600 dark:text-emerald-400" />
          <div>
            <div className="eyebrow">M-Pesa · Daraja</div>
            <h2 className="mt-1 text-[15px] font-semibold tracking-[-0.02em]">API credentials</h2>
          </div>
        </div>
        <span className={`rounded-full px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider ${credentials ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400' : 'bg-amber-500/10 text-amber-600'}`}>
          {credentials ? 'Configured' : 'Not configured'}
        </span>
      </div>

      <p className="mt-3 text-[11px] leading-relaxed text-muted-foreground">
        Copy these from your Safaricom Daraja app. Every field is required for the Register M-Pesa prompt;
        values stay in this terminal’s local database.
      </p>

      <form onSubmit={(event) => void submit(event)} className="mt-4 grid gap-3 md:grid-cols-2">
        <label className="block text-[11px] font-semibold">
          Environment <span className="text-red-500">*</span>
          <select
            required
            value={form.environment}
            onChange={(event) => setField('environment', event.target.value as MpesaCredentials['environment'])}
            className="mt-1.5 h-9 w-full rounded-lg border border-input bg-background px-3 text-[12px] font-normal outline-none focus:border-primary/50"
          >
            <option value="sandbox">Sandbox</option>
            <option value="production">Production</option>
          </select>
        </label>

        {mpesaFields.map((field) => (
          <label key={field.key} className="block text-[11px] font-semibold">
            {field.label} <span className="text-red-500">*</span>
            <span className="relative block">
              <input
                required
                type={field.secret && !reveal ? 'password' : field.key === 'callbackUrl' ? 'url' : 'text'}
                inputMode={field.key === 'businessShortcode' ? 'numeric' : undefined}
                autoComplete="off"
                value={form[field.key]}
                onChange={(event) => setField(field.key, event.target.value)}
                placeholder={field.placeholder}
                className={`mt-1.5 h-9 w-full rounded-lg border border-input bg-background px-3 text-[12px] font-normal outline-none focus:border-primary/50 ${field.secret ? 'pr-9 font-mono' : ''}`}
              />
              {field.secret && (
                <button
                  type="button"
                  onClick={() => setReveal((value) => !value)}
                  aria-label={reveal ? 'Hide secrets' : 'Reveal secrets'}
                  className="absolute right-2 top-1/2 grid size-6 -translate-y-1/2 place-items-center rounded-md text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
                  style={{ marginTop: 3 }}
                >
                  {reveal ? <EyeOff size={13} /> : <Eye size={13} />}
                </button>
              )}
            </span>
            {field.hint && <span className="mt-1 block text-[10px] font-normal text-muted-foreground">{field.hint}</span>}
          </label>
        ))}

        <div className="flex items-end justify-between gap-3 md:col-span-2">
          <p className="text-[10px] text-muted-foreground">
            Required: consumer key, consumer secret, business shortcode, passkey and callback URL.
          </p>
          <button
            type="submit"
            disabled={saving}
            className="inline-flex h-9 shrink-0 items-center gap-2 rounded-xl bg-primary px-3 text-[12px] font-semibold text-primary-foreground transition-opacity hover:opacity-90 disabled:opacity-60"
          >
            <Save size={13} /> {saving ? 'Saving…' : 'Save credentials'}
          </button>
        </div>
      </form>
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
  currency,
  onCurrencyChange,
  autoPrint,
  onAutoPrintChange,
  onToggleTheme,
  onRefresh,
  onOpenDocs,
  onReset,
  mpesaCredentials,
  onSaveMpesa,
}: SettingsViewProps) {
  const [store, setStore] = useState({
    name: 'Meridian Market Street',
    address: '218 Valencia St, San Francisco',
    tax: '8.25',
  })
  const [prefs, setPrefs] = useState({ sounds: true, lowStock: true, receipts: true })

  const handleCurrency = async (option: ComboboxOption | null) => {
    if (!option) return
    try {
      await onCurrencyChange(option.value)
      sileo.success({
        title: `Display currency: ${option.value}`,
        description: `Prices and receipts now use ${currencySymbol()} and ${option.value}.`,
        duration: 1800,
      })
    } catch (error) {
      sileo.error({
        title: 'Could not save currency',
        description: error instanceof Error ? error.message : 'Local storage is unavailable.',
      })
    }
  }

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
                <div>
                  <div className="mb-1.5 text-[11px] font-semibold">Currency</div>
                  <Combobox
                    label="Display currency"
                    placeholder="Search all currencies"
                    options={currencyOptions}
                    value={currencyOption(currency)}
                    onValueChange={(option) => void handleCurrency(option)}
                    variant="field"
                    width={360}
                    className="w-full"
                  />
                  <p className="mt-1 text-[10px] leading-snug text-muted-foreground">
                    {CURRENCIES.length} ISO currencies · prices and receipts use {currencySymbol()}
                  </p>
                </div>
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
              Currency, catalog, customers and orders save locally; the other profile fields are preview-only.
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

        <MpesaSettingsCard
          key={JSON.stringify(mpesaCredentials)}
          credentials={mpesaCredentials}
          onSave={onSaveMpesa}
        />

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
                  sileo.success({ title: 'Telemetry refreshed', duration: 1800 })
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
                sileo.success({ title: 'Demo data restored' })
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
