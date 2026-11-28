import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'
import { CheckCircle2, LoaderCircle, Printer, X } from 'lucide-react'
import { currency } from '@/lib/format'
import type { Order } from '@/lib/types'

export type ReceiptPrinterStage = 'processing' | 'printing' | 'complete'

type ReceiptMode = 'checkout' | 'reprint'
type ReceiptContextValue = { stage: ReceiptPrinterStage; mode: ReceiptMode }

const ReceiptContext = createContext<ReceiptContextValue | null>(null)

function useReceipt(component: string) {
  const context = useContext(ReceiptContext)
  if (!context) throw new Error(`${component} must be used inside ReceiptPrinter.Root`)
  return context
}

const toothCount = 40
const toothDepth = 4
const teeth = Array.from({ length: toothCount * 2 }, (_, index) => {
  const x = 100 - ((index + 1) * 100) / (toothCount * 2)
  const y = index % 2 === 0 ? '100%' : `calc(100% - ${toothDepth}px)`
  return `${x}% ${y}`
}).join(', ')
const receiptClipPath = `polygon(0 0, 100% 0, 100% calc(100% - ${toothDepth}px), ${teeth})`

function Root({ stage, mode = 'checkout', children, className = '' }: {
  stage: ReceiptPrinterStage
  mode?: ReceiptMode
  children: ReactNode
  className?: string
}) {
  return (
    <ReceiptContext.Provider value={{ stage, mode }}>
      <section aria-label="Receipt printer" data-stage={stage} className={`relative isolate flex w-full max-w-sm flex-col items-center ${className}`}>
        {children}
      </section>
    </ReceiptContext.Provider>
  )
}

function Machine({ children }: { children: ReactNode }) {
  return (
    <div className="relative isolate w-full overflow-hidden rounded-3xl border border-ink/80 bg-muted p-3 pb-8 shadow-[0_20px_36px_-20px_rgb(18_25_35_/_45%),inset_0_1px_0_rgb(255_255_255_/_45%)] dark:border-border dark:bg-card">
      {children}
      <div aria-hidden="true" className="absolute inset-x-6 bottom-3 z-40 h-2 rounded border border-ink/80 bg-ink shadow-inner dark:border-border dark:bg-foreground/80" />
    </div>
  )
}

function Header({ code }: { code: string }) {
  return (
    <div className="relative z-10 flex h-11 items-start justify-between">
      <span className="grid size-7 place-items-center rounded-lg bg-primary/10 text-primary">
        <Printer size={14} />
      </span>
      <span className="num mt-1 rounded-full bg-background/70 px-2 py-0.5 text-[10px] font-semibold text-muted-foreground">
        {code}
      </span>
    </div>
  )
}

function Screen({ children }: { children: ReactNode }) {
  return (
    <div className="relative z-10 isolate overflow-hidden rounded-xl border border-ink/80 bg-ink p-4 text-background shadow-inner after:pointer-events-none after:absolute after:inset-0 after:z-20 after:rounded-[inherit] after:shadow-[inset_0_0_24px_4px_rgb(0_0_0_/_32%)] after:content-[''] dark:border-border dark:bg-background dark:text-foreground dark:after:shadow-[inset_0_0_24px_4px_rgb(255_255_255_/_16%)]">
      <div className="relative z-10">{children}</div>
    </div>
  )
}

const statusLabels: Record<ReceiptPrinterStage, Record<ReceiptMode, string>> = {
  processing: { checkout: 'Processing payment', reprint: 'Preparing receipt' },
  printing: { checkout: 'Printing receipt', reprint: 'Printing receipt' },
  complete: { checkout: 'Receipt ready', reprint: 'Receipt ready' },
}

function Status() {
  const { stage, mode } = useReceipt('ReceiptPrinter.Status')
  const complete = stage === 'complete'
  return (
    <div className="flex min-w-0 items-center gap-2" role="status" aria-live="polite">
      <span aria-hidden="true" className="grid size-5 shrink-0 place-items-center">
        {complete ? (
          <CheckCircle2 size={18} className="text-signal" />
        ) : (
          <LoaderCircle size={18} className="animate-spin opacity-70 motion-reduce:animate-none" />
        )}
      </span>
      <span className="truncate text-[11px] font-semibold text-current/80">{statusLabels[stage][mode]}</span>
    </div>
  )
}

function Output({ children }: { children: ReactNode }) {
  const { stage } = useReceipt('ReceiptPrinter.Output')
  const visible = stage !== 'processing'
  const stepping = stage === 'printing'
  return (
    <div
      className={`relative z-50 -mt-4 w-[calc(80%+3rem)] max-w-full px-6 ${
        stage === 'complete' ? 'h-auto overflow-visible' : 'h-[22rem] overflow-hidden'
      }`}
    >
      {visible && <div aria-hidden="true" className="pointer-events-none absolute inset-x-6 -top-1 z-20 h-2 bg-foreground/55 blur-[6px]" />}
      <div
        data-visible={visible}
        data-stepping={stepping}
        aria-hidden={stage !== 'complete'}
        className="receipt-feed relative isolate before:pointer-events-none before:absolute before:inset-x-3 before:top-3 before:bottom-4 before:z-0 before:rounded-sm before:shadow-[0_8px_24px_rgb(18_25_35_/_20%)] before:content-['']"
      >
        {children}
      </div>
    </div>
  )
}

function Paper({ children }: { children: ReactNode }) {
  return (
    <article
      className="receipt-paper relative z-10 min-h-80 bg-card px-6 pb-8 pt-7 font-mono text-foreground"
      style={{ clipPath: receiptClipPath }}
    >
      {children}
    </article>
  )
}

const ReceiptPrinter = { Header, Machine, Output, Paper, Root, Screen, Status }

function tenderLabel(tender: Order['tender']) {
  if (tender === 'card') return 'Visa •••• 4242'
  if (tender === 'wallet') return 'Wallet •••• 7781'
  if (tender === 'mpesa') return 'M-Pesa STK push'
  return 'Cash drawer'
}

function formatDate(value: string) {
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return value.toUpperCase()
  return date
    .toLocaleString(undefined, {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    })
    .toUpperCase()
}

export interface ReceiptPrinterPanelProps {
  order: Order
  mode?: ReceiptMode
  onClose: () => void
  onNewSale?: () => void
  className?: string
}

/** Inline thermal receipt powered by the adapted dqnamo receipt printer. */
export function ReceiptPrinterPanel({
  order,
  mode = 'checkout',
  onClose,
  onNewSale,
  className = '',
}: ReceiptPrinterPanelProps) {
  const [stage, setStage] = useState<ReceiptPrinterStage>('processing')

  useEffect(() => {
    const printing = window.setTimeout(() => setStage('printing'), 500)
    const complete = window.setTimeout(() => setStage('complete'), 2250)
    return () => {
      window.clearTimeout(printing)
      window.clearTimeout(complete)
    }
  }, [order])

  return (
    <div className={`flex min-h-0 flex-col ${className}`} aria-label="Receipt preview">
      <div className="scroll-slim min-h-0 flex-1 overflow-y-auto px-4 pb-3 pt-3">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <div className="eyebrow">{mode === 'reprint' ? 'Receipt reprint' : 'Checkout complete'}</div>
            <h2 className="mt-0.5 truncate text-[15px] font-semibold tracking-[-0.02em]">
              {order.code} · {order.customer}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="grid size-7 shrink-0 place-items-center rounded-lg text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
            aria-label="Close receipt"
          >
            <X size={14} />
          </button>
        </div>

        <ReceiptPrinter.Root stage={stage} mode={mode} className="mx-auto mt-3 w-full">
          <ReceiptPrinter.Machine>
            <ReceiptPrinter.Header code={order.code} />
            <ReceiptPrinter.Screen>
              <div className="space-y-4">
                <div className="flex items-start justify-between gap-4">
                  <div className="min-w-0">
                    <p className="truncate text-[13px] font-semibold">{order.customer}</p>
                    <p className="mt-0.5 truncate text-[10px] opacity-70">
                      {order.items.reduce((sum, item) => sum + item.quantity, 0)} items · {tenderLabel(order.tender)}
                    </p>
                  </div>
                  <div className="shrink-0 text-right">
                    <p className="text-[10px] opacity-70">Total</p>
                    <p className="num mt-0.5 text-[16px] font-bold leading-none">{currency(order.total)}</p>
                  </div>
                </div>
                <ReceiptPrinter.Status />
              </div>
            </ReceiptPrinter.Screen>
          </ReceiptPrinter.Machine>

          <ReceiptPrinter.Output>
            <ReceiptPrinter.Paper>
              <div className="text-center">
                <div className="mx-auto grid size-9 place-items-center rounded-xl bg-primary text-primary-foreground">
                  <Printer size={16} />
                </div>
                <p className="mt-2 text-[10px] font-bold uppercase tracking-[0.18em]">Meridian POS</p>
                <p className="mt-0.5 text-[8px] opacity-55">Market Street · San Francisco</p>
              </div>

              <div className="my-4 border-t border-dashed border-current/25" />

              <div className="space-y-2 text-[10px] leading-4">
                {order.items.map((item, index) => (
                  <div key={`${item.name}-${index}`} className="flex items-start justify-between gap-4">
                    <span className="min-w-0">
                      <span className="block truncate font-semibold">{item.quantity} × {item.name}</span>
                      <span className="block opacity-55">{currency(item.price)} each</span>
                    </span>
                    <span className="num shrink-0 font-semibold">{currency(item.price * item.quantity)}</span>
                  </div>
                ))}
              </div>

              <div className="my-4 border-t border-dashed border-current/20" />

              <dl className="space-y-1.5 text-[10px]">
                <div className="flex justify-between gap-4"><dt className="opacity-55">Subtotal</dt><dd className="num">{currency(order.subtotal)}</dd></div>
                {order.discount > 0 && (
                  <div className="flex justify-between gap-4"><dt className="opacity-55">Discount</dt><dd className="num">-{currency(order.discount)}</dd></div>
                )}
                <div className="flex justify-between gap-4"><dt className="opacity-55">Tax</dt><dd className="num">{currency(order.tax)}</dd></div>
                <div className="flex items-end justify-between gap-4 pt-2 font-bold">
                  <dt className="text-[10px] uppercase tracking-[0.08em]">Total paid</dt>
                  <dd className="num text-[15px] tracking-[-0.04em]">{currency(order.total)}</dd>
                </div>
                {order.tender === 'cash' && order.cashTendered != null && (
                  <>
                    <div className="flex justify-between gap-4"><dt className="opacity-55">Cash received</dt><dd className="num">{currency(order.cashTendered)}</dd></div>
                    {(order.changeDue ?? 0) > 0 && (
                      <div className="flex justify-between gap-4 text-emerald-700 dark:text-emerald-300"><dt>Change due</dt><dd className="num font-bold">{currency(order.changeDue ?? 0)}</dd></div>
                    )}
                  </>
                )}
              </dl>

              <div className="my-4 border-t border-dashed border-current/20" />

              <div className="grid grid-cols-[1fr_auto] gap-x-4 gap-y-1 text-[8px] leading-3">
                <span className="opacity-55">Order</span><span className="num">{order.code}</span>
                <span className="opacity-55">Paid with</span><span>{tenderLabel(order.tender)}</span>
                <span className="opacity-55">Date</span><span className="num">{formatDate(order.createdAt)}</span>
                <span className="opacity-55">Cashier</span><span>{order.cashier}</span>
              </div>

              <div className="mt-5 text-center">
                <div className="receipt-barcode mx-auto h-7 w-32" />
                <p className="mt-1 text-[7px] tracking-[0.18em]">{order.code}</p>
              </div>
              <p className="mt-4 text-center text-[8px] opacity-55">Thank you, {order.customer}.</p>
            </ReceiptPrinter.Paper>
          </ReceiptPrinter.Output>
        </ReceiptPrinter.Root>

      </div>

      <div className="flex shrink-0 justify-end gap-2 border-t border-border bg-background/60 px-4 py-3">
        <button
          type="button"
          onClick={onClose}
          className={
            onNewSale
              ? 'h-9 rounded-xl border border-border px-4 text-[12px] font-semibold transition-colors hover:bg-muted'
              : 'h-9 rounded-xl bg-primary px-4 text-[12px] font-semibold text-primary-foreground transition-opacity hover:opacity-90'
          }
        >
          Close
        </button>
        {onNewSale && (
          <button
            type="button"
            onClick={onNewSale}
            disabled={stage !== 'complete'}
            className="h-9 rounded-xl bg-primary px-4 text-[12px] font-semibold text-primary-foreground transition-opacity hover:opacity-90 disabled:opacity-40"
          >
            Next sale
          </button>
        )}
      </div>
    </div>
  )
}
