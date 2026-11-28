import { useState } from 'react'
import { Banknote, CreditCard, Printer, QrCode, ReceiptText, Smartphone } from 'lucide-react'
import { DataTable, type DataTableAction, type DataTableColumn } from '@/components/data-table'
import { ReceiptPrinterPanel } from '@/components/receipt-printer'
import { NumberRoll } from '@/components/number-roll'
import { sileo } from 'sileo'
import { currency, currencyFormat, shortTime } from '@/lib/format'
import type { Order, Tender } from '@/lib/types'

type Filter = 'All' | Order['status']

const tenderIcon: Record<Tender, typeof CreditCard> = {
  card: CreditCard,
  cash: Banknote,
  wallet: QrCode,
  mpesa: Smartphone,
}

const columns: DataTableColumn<Order>[] = [
  { key: 'code', header: 'Ticket', width: '120px', sortable: true, searchable: true, card: 'title' },
  { key: 'customer', header: 'Customer', width: 'minmax(0,1.2fr)', sortable: true, searchable: true, card: 'subtitle' },
  {
    key: 'items',
    header: 'Items',
    width: 'minmax(0,1.6fr)',
    searchable: true,
    value: (row) => row.items.map((item) => item.name).join(', '),
    cell: (row) => (
      <span className="block truncate text-[11px] text-muted-foreground">
        {row.items.map((item) => `${item.quantity}× ${item.name}`).join(' · ')}
      </span>
    ),
  },
  {
    key: 'total',
    header: 'Total',
    width: '100px',
    align: 'right',
    sortable: true,
    value: (row) => row.total,
    card: 'trailing',
    cell: (row) => (
      <NumberRoll value={row.total} format={currencyFormat()} className="font-medium" />
    ),
  },
  {
    key: 'tender',
    header: 'Tender',
    width: '100px',
    sortable: true,
    cell: (row) => {
      const Icon = tenderIcon[row.tender]
      return (
        <span className="inline-flex items-center gap-1.5 capitalize text-[11px]">
          <Icon size={13} className="text-muted-foreground" /> {row.tender}
        </span>
      )
    },
  },
  {
    key: 'status',
    header: 'Status',
    width: '110px',
    sortable: true,
    cell: (row) => (
      <span
        className={`inline-flex rounded-full px-2 py-0.5 text-[10px] font-semibold ${
          row.status === 'Completed'
            ? 'bg-emerald-500/10 text-emerald-600'
            : row.status === 'Refunded'
              ? 'bg-orange-500/10 text-orange-600'
              : 'bg-muted text-muted-foreground'
        }`}
      >
        {row.status}
      </span>
    ),
  },
  {
    key: 'createdAt',
    header: 'When',
    width: '90px',
    sortable: true,
    value: (row) => new Date(row.createdAt).getTime(),
    cell: (row) => <span className="text-[11px] text-muted-foreground">{shortTime(row.createdAt)}</span>,
  },
]

function exportCsv(rows: Order[]) {
  const header = ['ticket', 'customer', 'items', 'subtotal', 'discount', 'tax', 'total', 'tender', 'status']
  const body = rows
    .map((row) =>
      [
        row.code,
        row.customer,
        row.items.map((item) => `${item.quantity}x ${item.name}`).join('; '),
        row.subtotal,
        row.discount,
        row.tax,
        row.total,
        row.tender,
        row.status,
      ]
        .map((value) => `"${String(value).replaceAll('"', '""')}"`)
        .join(','),
    )
    .join('\n')
  const url = URL.createObjectURL(new Blob([`${header.join(',')}\n${body}`], { type: 'text/csv' }))
  const anchor = document.createElement('a')
  anchor.href = url
  anchor.download = 'meridian-orders.csv'
  anchor.click()
  URL.revokeObjectURL(url)
}

interface OrdersViewProps {
  orders: Order[]
  onStatusChange: (ids: string[], status: Order['status']) => void
}

/** Kept inside the row so the table's memoised detail can own its reprint state. */
function OrderDetail({ order }: { order: Order }) {
  const [reprint, setReprint] = useState(false)
  return (
    <div className="rounded-xl bg-muted/50 p-4 text-[12px]">
      <div className="mb-3 flex items-center gap-2 font-semibold">
        <ReceiptText size={14} /> {order.code}
        <span className="truncate font-normal text-muted-foreground">· {order.cashier} · {order.createdAt.replace('T', ' ').slice(0, 16)}</span>
        <button
          type="button"
          onClick={() => setReprint(true)}
          className="ml-auto inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-border px-2.5 py-1 text-[10px] font-semibold transition-colors hover:bg-muted"
          aria-label={`Reprint receipt ${order.code}`}
        >
          <Printer size={12} /> Reprint
        </button>
      </div>
      <div className="space-y-1.5">
        {order.items.map((item, index) => (
          <div key={`${item.name}-${index}`} className="flex justify-between">
            <span className="text-muted-foreground">{item.quantity} × {item.name}</span>
            <span className="num">{currency(item.price * item.quantity)}</span>
          </div>
        ))}
      </div>
      <div className="mt-3 flex justify-between border-t border-border pt-2 font-semibold">
        <span>Total</span><span className="num">{currency(order.total)}</span>
      </div>
      {reprint && (
        <div className="mx-auto mt-4 max-w-sm overflow-hidden rounded-xl border border-border bg-card">
          <ReceiptPrinterPanel
            key={order.id}
            order={order}
            mode="reprint"
            onClose={() => setReprint(false)}
            className="max-h-[560px]"
          />
        </div>
      )}
    </div>
  )
}

export function OrdersView({ orders, onStatusChange }: OrdersViewProps) {
  const [filter, setFilter] = useState<Filter>('All')
  const rows = filter === 'All' ? orders : orders.filter((order) => order.status === filter)
  const revenue = orders
    .filter((order) => order.status === 'Completed')
    .reduce((sum, order) => sum + order.total, 0)

  const actions: DataTableAction<Order>[] = [
    { id: 'export', label: 'Export CSV', progress: ['Exporting', 'Exported'], run: (chosen) => exportCsv(chosen.length ? chosen : rows) },
    {
      id: 'refund',
      label: 'Refund',
      progress: ['Refunding', 'Refunded'],
      run: (chosen) => {
        const ids = chosen.map((row) => row.id)
        onStatusChange(ids, 'Refunded')
        sileo.success({ title: `${ids.length} ticket${ids.length === 1 ? '' : 's'} refunded` })
      },
    },
    {
      id: 'void',
      label: 'Void',
      tone: 'destructive',
      progress: ['Voiding', 'Voided'],
      run: (chosen) => onStatusChange(chosen.map((row) => row.id), 'Voided'),
    },
  ]

  return (
    <div className="scroll-slim min-h-0 flex-1 overflow-y-auto px-6 py-6">
      <div className="mx-auto max-w-[1320px] space-y-4">
        <div className="grid gap-3 sm:grid-cols-3">
          <div className="surface p-4">
            <div className="eyebrow">Tickets this shift</div>
            <div className="num mt-1 text-[24px] font-bold tracking-[-0.04em]">{orders.length}</div>
          </div>
          <div className="surface p-4">
            <div className="eyebrow">Completed sales</div>
            <div className="num mt-1 text-[24px] font-bold tracking-[-0.04em]">
              {orders.filter((order) => order.status === 'Completed').length}
            </div>
          </div>
          <div className="surface p-4">
            <div className="eyebrow">Gross revenue</div>
            <div className="num mt-1 text-[24px] font-bold tracking-[-0.04em]">{currency(revenue)}</div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {(['All', 'Completed', 'Refunded', 'Voided'] as Filter[]).map((item) => (
            <button
              key={item}
              type="button"
              onClick={() => setFilter(item)}
              className={`rounded-full px-3 py-1.5 text-[11px] font-semibold transition-colors ${
                filter === item
                  ? 'bg-primary text-primary-foreground'
                  : 'bg-muted text-muted-foreground hover:bg-accent hover:text-foreground'
              }`}
            >
              {item}
              <span className="ml-1.5 opacity-60">
                {item === 'All' ? orders.length : orders.filter((order) => order.status === item).length}
              </span>
            </button>
          ))}
        </div>

        <DataTable
          columns={columns}
          rows={rows}
          noun={['ticket', 'tickets']}
          defaultSort={{ key: 'createdAt', dir: 'desc' }}
          selectable
          searchPlaceholder="Search ticket or customer…"
          actions={actions}
          pageSize={8}
          label="Order history"
          renderDetail={(order) => <OrderDetail order={order} />}
        />
      </div>
    </div>
  )
}
