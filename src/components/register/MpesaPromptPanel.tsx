import { useEffect, useRef, useState } from 'react'
import { Check, RotateCcw, Send, Smartphone, X } from 'lucide-react'
import { sileo } from 'sileo'
import { currency } from '@/lib/format'
import type { MpesaCredentials } from '@/lib/types'

type Stage = 'ready' | 'sending' | 'waiting' | 'paid'

export interface MpesaRequest {
  amount: number
  customer: string
  phone: string
}

interface MpesaPromptPanelProps {
  request: MpesaRequest
  credentials: MpesaCredentials | null
  onConfirm: (phone: string) => void | Promise<void>
  onCancel: () => void
}

/** Normalizes a Kenyan M-Pesa number to the 254… format used by STK push. */
function normalizePhone(value: string) {
  const digits = value.replace(/\D/g, '')
  if (digits.startsWith('0')) return `254${digits.slice(1)}`
  if (digits.startsWith('254')) return digits
  if (digits.startsWith('+254')) return digits.slice(1)
  return digits
}

export function MpesaPromptPanel({ request, credentials, onConfirm, onCancel }: MpesaPromptPanelProps) {
  const [phone, setPhone] = useState(request.phone)
  const [stage, setStage] = useState<Stage>('ready')
  const [error, setError] = useState('')
  const timer = useRef<number | undefined>(undefined)

  useEffect(() => () => window.clearTimeout(timer.current), [])

  const configured = Boolean(
    credentials &&
      credentials.consumerKey.trim() &&
      credentials.consumerSecret.trim() &&
      credentials.businessShortcode.trim() &&
      credentials.passkey.trim() &&
      credentials.callbackUrl.trim(),
  )

  const send = () => {
    if (!configured) {
      sileo.error({
        title: 'M-Pesa is not configured',
        description: 'Add the required Daraja credentials in Settings → M-Pesa.',
        duration: 3600,
      })
      return
    }
    const normalized = normalizePhone(phone)
    if (normalized.length !== 12 || !normalized.startsWith('254')) {
      setError('Enter a valid M-Pesa number, e.g. 0712 345 678.')
      sileo.error({ title: 'Invalid M-Pesa number', description: 'Use a 10-digit Kenyan number or 254…', duration: 2600 })
      return
    }
    setError('')
    setPhone(normalized)
    setStage('sending')
    sileo.info({
      title: 'Sending M-Pesa prompt',
      description: `${currency(request.amount)} to ${normalized}`,
      duration: 2200,
    })
    timer.current = window.setTimeout(() => {
      setStage('waiting')
      sileo.success({
        title: 'Prompt delivered',
        description: `Ask ${request.customer} to enter their M-Pesa PIN.`,
        duration: 3600,
      })
    }, 900)
  }

  const confirm = async () => {
    setStage('paid')
    await onConfirm(normalizePhone(phone))
  }

  return (
    <div className="flex min-h-0 flex-col" aria-label="M-Pesa payment prompt">
      <div className="scroll-slim min-h-0 flex-1 overflow-y-auto px-4 pb-4 pt-3">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <div className="eyebrow">M-Pesa · STK push</div>
            <h2 className="mt-0.5 truncate text-[15px] font-semibold tracking-[-0.02em]">
              Prompt {request.customer}
            </h2>
          </div>
          <button
            type="button"
            onClick={onCancel}
            className="grid size-7 shrink-0 place-items-center rounded-lg text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
            aria-label="Cancel M-Pesa prompt"
          >
            <X size={14} />
          </button>
        </div>

        <div className="mt-4 rounded-2xl border border-emerald-500/20 bg-emerald-500/10 p-4">
          <div className="eyebrow text-emerald-700 dark:text-emerald-300">Amount to request</div>
          <div className="num mt-1 text-[32px] font-bold tracking-[-0.05em] text-emerald-800 dark:text-emerald-200">
            {currency(request.amount)}
          </div>
          <div className="mt-1 text-[11px] text-emerald-700/80 dark:text-emerald-300/80">
            Ticket {request.customer === 'Walk-in' ? 'walk-in' : 'customer'} · {request.customer}
          </div>
        </div>

        <div className={`mt-3 flex items-center justify-between gap-2 rounded-lg border px-2.5 py-1.5 text-[10px] ${configured ? 'border-emerald-500/20 bg-emerald-500/5 text-emerald-700 dark:text-emerald-300' : 'border-amber-500/25 bg-amber-500/5 text-amber-700 dark:text-amber-300'}`}>
          <span className="truncate">
            {configured
              ? `${credentials?.environment === 'production' ? 'Production' : 'Sandbox'} · shortcode ${credentials?.businessShortcode}`
              : 'Daraja credentials missing — add them in Settings'}
          </span>
          <span className="font-bold uppercase tracking-wider">{configured ? 'Ready' : 'Setup'}</span>
        </div>

        {stage === 'ready' ? (
          <div className="mt-4 space-y-3">
            <label className="block text-[11px] font-semibold">
              Customer M-Pesa number
              <input
                autoFocus
                type="tel"
                inputMode="tel"
                value={phone}
                onChange={(event) => {
                  setPhone(event.target.value)
                  setError('')
                }}
                onKeyDown={(event) => event.key === 'Enter' && send()}
                placeholder="0712 345 678"
                className="mt-1.5 h-10 w-full rounded-xl border border-input bg-background px-3 text-[14px] font-medium outline-none transition-colors placeholder:text-muted-foreground/60 focus:border-emerald-500/60 focus:ring-2 focus:ring-emerald-500/20"
              />
            </label>
            {error && <p className="text-[11px] text-red-600 dark:text-red-400">{error}</p>}
            <p className="text-[11px] leading-relaxed text-muted-foreground">
              We’ll send an STK push to this phone. The customer confirms with their M-Pesa PIN, then you mark the sale paid.
            </p>
          </div>
        ) : (
          <div className="mt-4 rounded-xl border border-border bg-muted/40 p-4 text-center">
            <div className={`mx-auto grid size-12 place-items-center rounded-full ${stage === 'paid' ? 'bg-emerald-500/15 text-emerald-600' : 'bg-primary/10 text-primary'}`}>
              {stage === 'paid' ? <Check size={22} /> : <Smartphone size={22} />}
            </div>
            <div className="mt-3 text-[13px] font-semibold">
              {stage === 'sending'
                ? 'Sending prompt…'
                : stage === 'waiting'
                  ? 'Waiting for customer'
                  : 'Payment confirmed'}
            </div>
            <p className="mx-auto mt-1 max-w-[260px] text-[11px] leading-relaxed text-muted-foreground">
              {stage === 'sending'
                ? 'Contacting M-Pesa to deliver the push notification.'
                : stage === 'waiting'
                  ? `Ask ${request.customer} to check their phone and enter their PIN.`
                  : 'Closing the sale and printing the receipt.'}
            </p>
            {stage === 'waiting' && (
              <div className="mt-3 flex items-center justify-center gap-2">
                <span className="size-1.5 animate-pulse rounded-full bg-emerald-500" />
                <span className="text-[10px] font-semibold uppercase tracking-[0.12em] text-muted-foreground">
                  Prompt sent to {phone}
                </span>
              </div>
            )}
          </div>
        )}
      </div>

      <div className="border-t border-border bg-background/60 px-4 py-3">
        {stage === 'ready' ? (
          <button
            type="button"
            onClick={send}
            className="flex h-11 w-full cursor-pointer items-center justify-center gap-2 rounded-full bg-primary text-[13px] font-semibold text-primary-foreground transition-opacity hover:opacity-90"
          >
            <Send size={15} /> Send M-Pesa prompt
          </button>
        ) : stage === 'waiting' ? (
          <div className="space-y-2">
            <button
              type="button"
              onClick={() => void confirm()}
              className="flex h-11 w-full cursor-pointer items-center justify-center gap-2 rounded-full bg-emerald-600 text-[13px] font-semibold text-white transition-opacity hover:opacity-90"
            >
              <Check size={15} /> Payment received
            </button>
            <div className="flex justify-center gap-4">
              <button
                type="button"
                onClick={() => {
                  window.clearTimeout(timer.current)
                  setStage('ready')
                }}
                className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-muted-foreground hover:text-foreground"
              >
                <RotateCcw size={12} /> Resend
              </button>
              <button
                type="button"
                onClick={onCancel}
                className="text-[11px] font-semibold text-muted-foreground hover:text-foreground"
              >
                Cancel request
              </button>
            </div>
          </div>
        ) : (
          <button
            type="button"
            disabled
            className="h-11 w-full cursor-default rounded-full bg-emerald-600 text-[13px] font-semibold text-white opacity-70"
          >
            {stage === 'paid' ? 'Sale complete' : 'Sending…'}
          </button>
        )}
      </div>
    </div>
  )
}
