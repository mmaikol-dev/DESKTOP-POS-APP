import { useEffect, useMemo, useRef, useState } from 'react'
import {
  Banknote,
  Clock3,
  CreditCard,
  Cpu,
  MemoryStick,
  Minus,
  Plus,
  QrCode,
  Search,
  ShoppingCart,
  Smartphone,
  Sparkles,
  X,
} from 'lucide-react'
import { Combobox, type ComboboxOption } from '@/components/combobox'
import { PayButton } from '@/components/pay-button'
import { ReceiptPrinterPanel } from '@/components/receipt-printer'
import { MpesaPromptPanel, type MpesaRequest } from '@/components/register/MpesaPromptPanel'
import { ProductCard } from '@/components/register/ProductCard'
import { sileo } from 'sileo'
import { bytes, currency, uptime } from '@/lib/format'
import type { CartLine, Category, Customer, MpesaCredentials, Order, Product, Tender, TerminalInfo } from '@/lib/types'

const TAX_RATE = 0.0825
const CATEGORIES: ('All' | Category)[] = ['All', 'Coffee', 'Bakery', 'Cold bar', 'Kitchen', 'Retail']

const tenders: { id: Tender; label: string; icon: typeof CreditCard }[] = [
  { id: 'card', label: 'Card', icon: CreditCard },
  { id: 'cash', label: 'Cash', icon: Banknote },
  { id: 'wallet', label: 'Wallet', icon: QrCode },
  { id: 'mpesa', label: 'M-Pesa', icon: Smartphone },
]

interface RegisterViewProps {
  products: Product[]
  customers: Customer[]
  nextCode: string
  telemetry: TerminalInfo
  source: 'live' | 'demo'
  autoPrint: boolean
  mpesaCredentials: MpesaCredentials | null
  onComplete: (order: Order, lines: CartLine[]) => void
}

export function RegisterView({
  products,
  customers,
  nextCode,
  telemetry,
  source,
  autoPrint,
  mpesaCredentials,
  onComplete,
}: RegisterViewProps) {
  const [query, setQuery] = useState('')
  const [category, setCategory] = useState<'All' | Category>('All')
  const [cart, setCart] = useState<CartLine[]>([])
  const [customer, setCustomer] = useState<ComboboxOption | null>(null)
  const [tender, setTender] = useState<Tender>('card')
  const [cashReceived, setCashReceived] = useState('')
  const [discount, setDiscount] = useState(0)
  const [payKey, setPayKey] = useState(0)
  const [receiptAmount, setReceiptAmount] = useState(0)
  const [receiptOrder, setReceiptOrder] = useState<Order | null>(null)
  const [mpesaRequest, setMpesaRequest] = useState<MpesaRequest | null>(null)
  const mpesaPhoneRef = useRef('')
  const searchRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'F2') {
        event.preventDefault()
        searchRef.current?.focus()
        searchRef.current?.select()
      }
      if (
        event.key === 'Escape' &&
        document.activeElement === searchRef.current &&
        query.length > 0
      ) {
        setQuery('')
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [query])

  const dismissReceipt = () => {
    setReceiptOrder(null)
    setPayKey((key) => key + 1)
    setReceiptAmount(0)
  }

  const visibleProducts = useMemo(() => {
    const term = query.trim().toLowerCase()
    return products.filter((product) => {
      const matchesCategory = category === 'All' || product.category === category
      const matchesTerm =
        !term ||
        product.name.toLowerCase().includes(term) ||
        product.sku.toLowerCase().includes(term) ||
        product.category.toLowerCase().includes(term)
      return matchesCategory && matchesTerm
    })
  }, [products, query, category])

  const lines = useMemo(
    () =>
      cart.flatMap((line) => {
        const product = products.find((item) => item.id === line.productId)
        return product ? [{ ...line, product }] : []
      }),
    [cart, products],
  )

  const subtotal = lines.reduce((sum, line) => sum + line.product.price * line.quantity, 0)
  const discountAmount = subtotal * (discount / 100)
  const tax = (subtotal - discountAmount) * TAX_RATE
  const total = subtotal - discountAmount + tax
  const itemCount = cart.reduce((sum, line) => sum + line.quantity, 0)
  const cashAmount = Number(cashReceived) || 0
  const changeDue = Math.max(0, cashAmount - total)
  const cashShort = Math.max(0, total - cashAmount)

  const customerOptions: ComboboxOption[] = customers.map((item) => ({
    value: item.id,
    label: item.name,
    description: `${item.tier} · ${currency(item.lifetimeSpend)} lifetime`,
    initials: item.name
      .split(' ')
      .map((part) => part[0])
      .slice(0, 2)
      .join(''),
    keywords: [item.email, item.phone, item.tier],
  }))

  const addProduct = (product: Product) => {
    const existing = cart.find((line) => line.productId === product.id)
    const currentQty = existing?.quantity ?? 0
    if (currentQty >= product.stock) {
      sileo.warning({
        title: `${product.name} is at its last ${product.stock}`,
        description: 'Check stock before adding another.',
        duration: 2600,
      })
      return
    }
    setCart((current) =>
      existing
        ? current.map((line) =>
            line.productId === product.id ? { ...line, quantity: line.quantity + 1 } : line,
          )
        : [...current, { productId: product.id, quantity: 1 }],
    )
  }

  const setQuantity = (productId: string, quantity: number) => {
    if (quantity <= 0) {
      setCart((current) => current.filter((line) => line.productId !== productId))
      return
    }
    const product = products.find((item) => item.id === productId)
    if (product && quantity > product.stock) return
    setCart((current) =>
      current.map((line) => (line.productId === productId ? { ...line, quantity } : line)),
    )
  }

  const method =
    tender === 'card'
      ? { brand: 'Visa', last4: '4242' }
      : tender === 'wallet'
        ? { brand: 'Wallet', last4: '7781' }
        : tender === 'mpesa'
          ? { brand: 'M-Pesa' }
          : { brand: 'Cash drawer' }

  const openMpesaPrompt = () => {
    if (!cart.length) return
    const matchedCustomer = customers.find((item) => item.id === customer?.value)
    mpesaPhoneRef.current = ''
    setMpesaRequest({
      amount: total,
      customer: customer?.label ?? 'Walk-in',
      phone: matchedCustomer?.phone ?? '',
    })
  }

  const completeSale = async () => {
    await new Promise((resolve) => window.setTimeout(resolve, 900))
    const order: Order = {
      id: `o-${nextCode}`,
      code: nextCode,
      customer: customer?.label ?? 'Walk-in',
      items: lines.map((line) => ({
        name: line.product.name,
        quantity: line.quantity,
        price: line.product.price,
      })),
      subtotal,
      discount: discountAmount,
      tax,
      total,
      tender,
      ...(tender === 'cash' ? { cashTendered: cashAmount, changeDue } : {}),
      status: 'Completed',
      createdAt: new Date().toISOString(),
      cashier: 'Alex Morgan',
    }

    onComplete(order, cart)
    if (autoPrint) {
      setReceiptOrder(order)
      setReceiptAmount(total)
    } else {
      setPayKey((key) => key + 1)
      setReceiptAmount(0)
    }
    setCart([])
    setDiscount(0)
    setCashReceived('')
    setCustomer(null)
    sileo.success({
      title: `${nextCode} · sale complete`,
      description: `${currency(total)} · ${tender === 'card' ? 'Visa •• 4242' : tender === 'cash' ? `Cash · ${currency(cashAmount)}${changeDue > 0 ? ` · ${currency(changeDue)} change` : ''}` : tender === 'mpesa' ? `M-Pesa •• ${mpesaPhoneRef.current.slice(-4)}` : 'Wallet'} · ${itemCount} items`,
      duration: 4200,
    })
    window.setTimeout(() => {
      setPayKey((key) => key + 1)
      setReceiptAmount(0)
    }, 3000)
    return { reference: nextCode }
  }

  return (
    <>
      <div className="flex min-h-0 flex-1 gap-4 p-4">
      {/* Catalog */}
      <section className="surface flex min-w-0 flex-1 flex-col overflow-hidden">
        <div className="border-b border-border px-5 pb-3 pt-4">
          <div className="flex items-start justify-between gap-4">
            <div>
              <div className="eyebrow">Sell</div>
              <h2 className="mt-1 text-[17px] font-semibold tracking-[-0.03em]">Product catalog</h2>
            </div>
            <div className="rounded-full border border-border bg-background px-2.5 py-1 text-[10px] font-semibold text-muted-foreground">
              {visibleProducts.length} items
            </div>
          </div>

          <div className="relative mt-4">
            <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
            <input
              ref={searchRef}
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search by name or SKU…"
              className="h-9 w-full rounded-xl border border-input bg-background pl-9 pr-16 text-[13px] outline-none transition-colors placeholder:text-muted-foreground/70 focus:border-primary/50 focus:ring-2 focus:ring-ring/20"
            />
            <kbd className="absolute right-3 top-1/2 -translate-y-1/2 rounded border border-border bg-muted px-1.5 py-0.5 text-[9px] font-semibold text-muted-foreground">
              F2
            </kbd>
          </div>

          <div className="scroll-slim -mx-1 mt-3 flex gap-1.5 overflow-x-auto px-1 pb-1">
            {CATEGORIES.map((item) => (
              <button
                key={item}
                type="button"
                onClick={() => setCategory(item)}
                className={`shrink-0 rounded-full px-3 py-1.5 text-[11px] font-semibold transition-colors ${
                  category === item
                    ? 'bg-primary text-primary-foreground'
                    : 'bg-muted text-muted-foreground hover:bg-accent hover:text-foreground'
                }`}
              >
                {item}
              </button>
            ))}
          </div>
        </div>

        <div className="scroll-slim min-h-0 flex-1 overflow-y-auto p-4">
          {visibleProducts.length ? (
            <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-4">
              {visibleProducts.map((product) => (
                <ProductCard key={product.id} product={product} onAdd={addProduct} />
              ))}
            </div>
          ) : (
            <div className="grid h-full place-items-center text-center">
              <div>
                <Search size={26} className="mx-auto text-muted-foreground/60" />
                <div className="mt-3 text-sm font-medium">No products match “{query}”</div>
                <button
                  type="button"
                  onClick={() => {
                    setQuery('')
                    setCategory('All')
                  }}
                  className="mt-1 text-xs text-primary hover:underline"
                >
                  Clear filters
                </button>
              </div>
            </div>
          )}
        </div>
      </section>

      {/* Cart, the M-Pesa prompt, or the printed receipt */}
      {receiptOrder ? (
        <section className="surface flex w-[386px] shrink-0 flex-col overflow-hidden">
          <ReceiptPrinterPanel
            key={receiptOrder.id}
            order={receiptOrder}
            onClose={dismissReceipt}
            onNewSale={dismissReceipt}
          />
        </section>
      ) : mpesaRequest ? (
        <section className="surface flex w-[386px] shrink-0 flex-col overflow-hidden">
          <MpesaPromptPanel
            key={`${nextCode}-${mpesaRequest.amount}`}
            request={mpesaRequest}
            credentials={mpesaCredentials}
            onCancel={() => setMpesaRequest(null)}
            onConfirm={async (phone) => {
              mpesaPhoneRef.current = phone
              setMpesaRequest(null)
              await completeSale()
            }}
          />
        </section>
      ) : (
        <section className="surface flex w-[386px] shrink-0 flex-col overflow-hidden">
          <div className="flex items-center justify-between border-b border-border px-4 py-3.5">
          <div>
            <div className="eyebrow">Ticket {nextCode}</div>
            <h2 className="mt-0.5 flex items-center gap-2 text-[15px] font-semibold tracking-[-0.02em]">
              Current sale
              <span className="rounded-full bg-secondary px-2 py-0.5 text-[10px] font-semibold text-secondary-foreground">
                {itemCount} {itemCount === 1 ? 'item' : 'items'}
              </span>
            </h2>
          </div>
          <button
            type="button"
            onClick={() => setCart([])}
            disabled={!cart.length}
            className="rounded-lg px-2 py-1 text-[11px] font-semibold text-muted-foreground transition-colors hover:bg-muted hover:text-foreground disabled:opacity-40"
          >
            Clear
          </button>
        </div>

        <div className="border-b border-border px-4 py-3">
          <div className="mb-1.5 text-[10px] font-semibold uppercase tracking-[0.12em] text-muted-foreground">
            Customer
          </div>
          <Combobox
            label="Attach a customer to this sale"
            placeholder="Walk-in customer"
            options={customerOptions}
            value={customer}
            onValueChange={setCustomer}
            variant="pill"
            clearable
            width={320}
            className="w-full"
          />
        </div>

        <div className="scroll-slim min-h-0 flex-1 overflow-y-auto px-4">
          {lines.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center text-center">
              <div className="grid size-14 place-items-center rounded-2xl bg-muted text-muted-foreground">
                <ShoppingCart size={24} strokeWidth={1.5} />
              </div>
              <div className="mt-3 text-[13px] font-semibold">Your ticket is empty</div>
              <p className="mt-1 max-w-[190px] text-[11px] leading-relaxed text-muted-foreground">
                Tap any product on the left to add it to this sale.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-border">
              {lines.map((line) => {
                const Icon = line.product.icon
                return (
                  <div key={line.productId} className="flex items-center gap-3 py-3">
                    <div className={`grid size-10 shrink-0 place-items-center rounded-xl bg-gradient-to-br ${line.product.tone}`}>
                      <Icon size={17} strokeWidth={1.7} />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="truncate text-[12px] font-semibold">{line.product.name}</div>
                      <div className="num mt-0.5 text-[11px] text-muted-foreground">
                        {currency(line.product.price)} each
                      </div>
                    </div>
                    <div className="flex items-center rounded-lg border border-border bg-background">
                      <button
                        type="button"
                        onClick={() => setQuantity(line.productId, line.quantity - 1)}
                        className="grid size-7 place-items-center text-muted-foreground hover:text-foreground"
                        aria-label={`Remove one ${line.product.name}`}
                      >
                        <Minus size={12} />
                      </button>
                      <span className="num w-6 text-center text-[12px] font-bold">{line.quantity}</span>
                      <button
                        type="button"
                        onClick={() => setQuantity(line.productId, line.quantity + 1)}
                        className="grid size-7 place-items-center text-muted-foreground hover:text-foreground"
                        aria-label={`Add one ${line.product.name}`}
                      >
                        <Plus size={12} />
                      </button>
                    </div>
                    <div className="num w-14 text-right text-[12px] font-bold">
                      {currency(line.product.price * line.quantity)}
                    </div>
                    <button
                      type="button"
                      onClick={() => setQuantity(line.productId, 0)}
                      className="text-muted-foreground/60 hover:text-destructive"
                      aria-label={`Remove ${line.product.name} from sale`}
                    >
                      <X size={13} />
                    </button>
                  </div>
                )
              })}
            </div>
          )}
        </div>

        <div className="border-t border-border bg-background/60 px-4 pb-4 pt-3">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-semibold uppercase tracking-[0.12em] text-muted-foreground">
              Discount
            </span>
            <div className="flex gap-1">
              {[0, 5, 10].map((value) => (
                <button
                  key={value}
                  type="button"
                  onClick={() => setDiscount(value)}
                  className={`rounded-md px-2 py-1 text-[10px] font-bold transition-colors ${
                    discount === value
                      ? 'bg-primary text-primary-foreground'
                      : 'bg-muted text-muted-foreground hover:bg-accent'
                  }`}
                >
                  {value === 0 ? 'None' : `${value}%`}
                </button>
              ))}
            </div>
          </div>

          <dl className="mt-3 space-y-1.5 text-[12px]">
            <div className="flex justify-between">
              <dt className="text-muted-foreground">Subtotal</dt>
              <dd className="num font-medium">{currency(subtotal)}</dd>
            </div>
            {discount > 0 && (
              <div className="flex justify-between text-emerald-600">
                <dt>Discount ({discount}%)</dt>
                <dd className="num font-medium">-{currency(discountAmount)}</dd>
              </div>
            )}
            <div className="flex justify-between">
              <dt className="text-muted-foreground">Tax (8.25%)</dt>
              <dd className="num font-medium">{currency(tax)}</dd>
            </div>
          </dl>

          <div className="mt-3 flex items-end justify-between border-t border-dashed border-border pt-3">
            <span className="text-[12px] font-semibold">Total due</span>
            <span className="num text-[25px] font-bold tracking-[-0.045em]">
              {currency(cart.length ? total : receiptAmount)}
            </span>
          </div>

          <div className="mt-3 grid grid-cols-4 gap-1.5">
            {tenders.map((item) => {
              const Icon = item.icon
              const active = tender === item.id
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setTender(item.id)
                    if (item.id === 'cash' && !cashReceived) setCashReceived(total ? total.toFixed(2) : '')
                  }}
                  className={`flex items-center justify-center gap-1.5 rounded-lg border py-2 text-[11px] font-semibold transition-colors ${
                    active
                      ? 'border-primary/30 bg-primary/10 text-primary'
                      : 'border-border bg-background text-muted-foreground hover:bg-muted'
                  }`}
                >
                  <Icon size={13} />
                  {item.label}
                </button>
              )
            })}
          </div>

          {tender === 'cash' && (
            <div className="mt-3 rounded-xl border border-border bg-muted/30 p-2.5">
              <div className="flex items-center justify-between">
                <label htmlFor="cash-received" className="text-[10px] font-semibold uppercase tracking-[0.12em] text-muted-foreground">
                  Cash received
                </label>
                <div className="flex gap-1">
                  <button
                    type="button"
                    onClick={() => setCashReceived(total.toFixed(2))}
                    className="rounded-md bg-background px-1.5 py-0.5 text-[10px] font-semibold text-muted-foreground hover:text-foreground"
                  >
                    Exact
                  </button>
                  {[5, 10, 20].map((amount) => (
                    <button
                      key={amount}
                      type="button"
                      onClick={() => setCashReceived((total + amount).toFixed(2))}
                      className="rounded-md bg-background px-1.5 py-0.5 text-[10px] font-semibold text-muted-foreground hover:text-foreground"
                    >
                      +${amount}
                    </button>
                  ))}
                </div>
              </div>
              <div className="relative mt-1.5">
                <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[13px] font-semibold text-muted-foreground">$</span>
                <input
                  id="cash-received"
                  type="number"
                  min={0}
                  step="0.01"
                  value={cashReceived}
                  onChange={(event) => setCashReceived(event.target.value)}
                  placeholder={total ? total.toFixed(2) : '0.00'}
                  className="h-9 w-full rounded-lg border border-input bg-background pl-7 pr-3 text-[14px] font-semibold outline-none transition-colors placeholder:text-muted-foreground/50 focus:border-primary/50 focus:ring-2 focus:ring-ring/20"
                />
              </div>
              <div className={`mt-2 flex items-center justify-between text-[11px] font-semibold ${cashShort > 0 ? 'text-red-600 dark:text-red-400' : 'text-emerald-600 dark:text-emerald-400'}`}>
                <span>{cashShort > 0 ? 'Still needed' : 'Change due'}</span>
                <span className="num">{currency(cashShort > 0 ? cashShort : changeDue)}</span>
              </div>
            </div>
          )}

          <div className="mt-3">
            {tender === 'mpesa' ? (
              <div>
                <button
                  type="button"
                  onClick={openMpesaPrompt}
                  disabled={!cart.length}
                  className="flex h-12 w-full cursor-pointer items-center justify-center gap-2 rounded-full bg-primary text-[14px] font-semibold text-primary-foreground transition-opacity hover:opacity-90 disabled:cursor-default disabled:opacity-50"
                >
                  <Smartphone size={16} /> {cart.length ? `Prompt ${currency(total)}` : 'Prompt customer'}
                </button>
                <p className="mt-2 text-center text-[10px] text-muted-foreground">
                  Sends an M-Pesa STK push to the customer’s phone.
                </p>
              </div>
            ) : (
              <PayButton
                key={payKey}
                amount={cart.length ? total : receiptAmount}
                method={method}
                onPay={completeSale}
                disabled={!cart.length || (tender === 'cash' && cashShort > 0)}
                labels={{
                  pay: `Charge ${cart.length ? currency(total) : ''}`,
                  paid: 'Sale complete',
                  retry: 'Try again',
                  failed: 'Payment could not be completed',
                }}
              />
            )}
          </div>
        </div>
        </section>
      )}

      {/* Terminal rail */}
      <aside className="hidden w-[248px] shrink-0 flex-col gap-4 2xl:flex">
        <div className="surface overflow-hidden">
          <div className="flex items-center justify-between border-b border-border px-4 py-3">
            <span className="eyebrow">Register pulse</span>
            <span className={`size-1.5 rounded-full ${source === 'live' ? 'bg-emerald-500 meridian-breathe' : 'bg-amber-400'}`} />
          </div>
          <div className="space-y-4 p-4">
            <div>
              <div className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                <Cpu size={12} /> Processor
              </div>
              <div className="num mt-1 text-[24px] font-bold tracking-[-0.04em]">{telemetry.cpuUsage.toFixed(1)}%</div>
              <div className="mt-1 h-1 overflow-hidden rounded-full bg-muted">
                <div className="h-full rounded-full bg-chart-1 transition-all duration-700" style={{ width: `${telemetry.cpuUsage}%` }} />
              </div>
              <div className="mt-1.5 truncate text-[10px] text-muted-foreground">{telemetry.cpuModel}</div>
            </div>
            <div className="border-t border-border pt-3">
              <div className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                <MemoryStick size={12} /> Memory
              </div>
              <div className="num mt-1 text-[20px] font-bold tracking-[-0.03em]">{bytes(telemetry.memoryUsedBytes)}</div>
              <div className="mt-1 h-1 overflow-hidden rounded-full bg-muted">
                <div className="h-full rounded-full bg-chart-2 transition-all duration-700" style={{ width: `${telemetry.memoryPercent}%` }} />
              </div>
              <div className="mt-1.5 text-[10px] text-muted-foreground">of {bytes(telemetry.memoryTotalBytes)} total</div>
            </div>
            <div className="flex items-center gap-2 border-t border-border pt-3 text-[11px] text-muted-foreground">
              <Clock3 size={13} />
              Terminal up {uptime(telemetry.uptimeSeconds)}
            </div>
          </div>
        </div>

        <div className="surface p-4">
          <div className="flex items-center gap-1.5">
            <Sparkles size={13} className="text-primary" />
            <span className="eyebrow">Speed keys</span>
          </div>
          <div className="mt-3 space-y-2 text-[11px]">
            <div className="flex items-center justify-between">
              <span className="text-muted-foreground">Find a product</span>
              <kbd className="rounded border border-border bg-muted px-1.5 py-0.5 font-mono text-[9px]">F2</kbd>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-muted-foreground">Commands</span>
              <kbd className="rounded border border-border bg-muted px-1.5 py-0.5 font-mono text-[9px]">⌘ K</kbd>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-muted-foreground">Clear search</span>
              <kbd className="rounded border border-border bg-muted px-1.5 py-0.5 font-mono text-[9px]">Esc</kbd>
            </div>
          </div>
          <div className="mt-4 rounded-xl bg-signal-soft p-3 text-[10px] leading-relaxed text-foreground/70">
            Tip: category chips and product tiles are fully keyboard navigable.
          </div>
        </div>
      </aside>
    </div>
    </>
  )
}
