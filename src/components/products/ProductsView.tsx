import { useState } from 'react'
import { Download, Minus, Package, Plus, X } from 'lucide-react'
import { DataTable, type DataTableAction, type DataTableColumn } from '@/components/data-table'
import { NumberRoll } from '@/components/number-roll'
import { sileo } from 'sileo'
import { currency } from '@/lib/format'
import type { Category, Product } from '@/lib/types'

interface ProductsViewProps {
  products: Product[]
  onAdd: (product: Product) => void
  onUpdate: (id: string, patch: Partial<Product>) => void
  onDelete: (ids: string[]) => void
}

const columns: DataTableColumn<Product>[] = [
  {
    key: 'name',
    header: 'Product',
    width: 'minmax(0,1.9fr)',
    sortable: true,
    searchable: true,
    card: 'title',
    value: (row) => row.name,
    cell: (row) => {
      const Icon = row.icon
      return (
        <div className="flex min-w-0 items-center gap-2.5">
          <span className={`grid size-9 shrink-0 place-items-center rounded-lg bg-gradient-to-br ${row.tone}`}>
            <Icon size={16} strokeWidth={1.7} />
          </span>
          <span className="min-w-0">
            <span className="block truncate font-medium">{row.name}</span>
            <span className="block truncate text-[10px] text-muted-foreground">{row.sku}</span>
          </span>
        </div>
      )
    },
  },
  { key: 'category', header: 'Category', width: '120px', sortable: true, searchable: true, card: 'subtitle' },
  {
    key: 'price',
    header: 'Price',
    width: '100px',
    align: 'right',
    sortable: true,
    card: 'trailing',
    cell: (row) => (
      <NumberRoll value={row.price} format={{ style: 'currency', currency: 'USD' }} className="font-medium" />
    ),
  },
  {
    key: 'stock',
    header: 'Stock',
    width: '90px',
    align: 'right',
    sortable: true,
    editable: true,
    card: 'trailing',
    value: (row) => row.stock,
  },
  {
    key: 'status',
    header: 'Status',
    width: '110px',
    sortable: true,
    value: (row) => (row.stock <= 15 ? 'Low stock' : 'Healthy'),
    cell: (row) => (
      <span
        className={`inline-flex rounded-full px-2 py-0.5 text-[10px] font-semibold ${
          row.stock <= 15 ? 'bg-orange-500/10 text-orange-600' : 'bg-emerald-500/10 text-emerald-600'
        }`}
      >
        {row.stock <= 15 ? 'Low stock' : 'Healthy'}
      </span>
    ),
  },
]

function exportCsv(rows: Product[]) {
  const header = ['name', 'sku', 'category', 'price', 'stock', 'unit']
  const body = rows
    .map((row) =>
      [row.name, row.sku, row.category, row.price, row.stock, row.unit]
        .map((value) => `"${String(value).replaceAll('"', '""')}"`)
        .join(','),
    )
    .join('\n')
  const blob = new Blob([`${header.join(',')}\n${body}`], { type: 'text/csv' })
  const url = URL.createObjectURL(blob)
  const anchor = document.createElement('a')
  anchor.href = url
  anchor.download = 'meridian-products.csv'
  anchor.click()
  URL.revokeObjectURL(url)
}

function StockEditor({ product, onUpdate }: { product: Product; onUpdate: (id: string, patch: Partial<Product>) => void }) {
  const [draft, setDraft] = useState(String(product.stock))

  const commit = () => {
    const next = Math.max(0, Math.floor(Number(draft) || 0))
    if (next === product.stock) return
    onUpdate(product.id, { stock: next })
    setDraft(String(next))
    sileo.success({
      title: `${product.name} stock updated`,
      description: `${product.stock} → ${next} units`,
      duration: 1800,
    })
  }

  const step = (delta: number) => setDraft((value) => String(Math.max(0, (Number(value) || 0) + delta)))

  return (
    <div className="col-span-2 border-t border-border/60 pt-3 md:col-span-4">
      <div className="eyebrow">Adjust stock</div>
      <div className="mt-2 flex items-center gap-1.5">
        <button
          type="button"
          aria-label={`Decrease ${product.name} stock`}
          onClick={() => step(-1)}
          className="grid size-7 place-items-center rounded-lg border border-border bg-background text-muted-foreground transition-colors hover:text-foreground hover:bg-muted"
        >
          <Minus size={13} />
        </button>
        <input
          type="number"
          min={0}
          value={draft}
          aria-label={`Stock for ${product.name}`}
          onChange={(event) => setDraft(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === 'Enter') commit()
            if (event.key === 'Escape') setDraft(String(product.stock))
          }}
          className="h-7 w-20 rounded-lg border border-input bg-background px-2 text-center text-[12px] font-semibold outline-none focus:border-primary/50 focus:ring-2 focus:ring-ring/20"
        />
        <button
          type="button"
          aria-label={`Increase ${product.name} stock`}
          onClick={() => step(1)}
          className="grid size-7 place-items-center rounded-lg border border-border bg-background text-muted-foreground transition-colors hover:text-foreground hover:bg-muted"
        >
          <Plus size={13} />
        </button>
        <button
          type="button"
          onClick={commit}
          className="ml-1 h-7 rounded-lg bg-primary px-3 text-[11px] font-semibold text-primary-foreground transition-opacity hover:opacity-90"
        >
          Save stock
        </button>
      </div>
    </div>
  )
}

export function ProductsView({ products, onAdd, onUpdate, onDelete }: ProductsViewProps) {
  const [adding, setAdding] = useState(false)
  const [form, setForm] = useState({ name: '', sku: '', category: 'Coffee' as Category, price: '5.00', stock: '25' })

  const actions: DataTableAction<Product>[] = [
    {
      id: 'export',
      label: 'Export CSV',
      progress: ['Exporting', 'Exported'],
      run: (rows) => exportCsv(rows.length ? rows : products),
    },
    {
      id: 'delete',
      label: 'Remove',
      tone: 'destructive',
      removes: true,
      progress: ['Removing', 'Removed'],
      run: (rows) => onDelete(rows.map((row) => row.id)),
    },
  ]

  const submit = () => {
    if (!form.name.trim() || !form.sku.trim()) return
    const product: Product = {
      id: `p-${Date.now()}`,
      name: form.name.trim(),
      sku: form.sku.trim().toUpperCase(),
      category: form.category,
      price: Number(form.price) || 0,
      stock: Number(form.stock) || 0,
      unit: 'each',
      icon: Package,
      tone: 'from-indigo-100 to-violet-50 text-indigo-700',
      tag: 'New',
    }
    onAdd(product)
    setAdding(false)
    setForm({ name: '', sku: '', category: 'Coffee', price: '5.00', stock: '25' })
    sileo.success({
      title: `${product.name} added`,
      description: `Saved locally · ${currency(product.price)} · ${product.category}`,
    })
  }

  return (
    <div className="scroll-slim min-h-0 flex-1 overflow-y-auto px-6 py-6">
      <div className="mx-auto max-w-[1320px] space-y-4">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <div className="eyebrow">Catalog · {products.length} products</div>
            <p className="mt-1 text-[12px] text-muted-foreground">
              Sort, search and adjust stock. Double-click a stock cell, or open a row to use the stepper. Changes save to the local database.
            </p>
          </div>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => exportCsv(products)}
              className="inline-flex h-9 items-center gap-2 rounded-xl border border-border bg-card px-3 text-[12px] font-semibold transition-colors hover:bg-muted"
            >
              <Download size={14} /> Export all
            </button>
            <button
              type="button"
              onClick={() => setAdding(true)}
              className="inline-flex h-9 items-center gap-2 rounded-xl bg-primary px-3 text-[12px] font-semibold text-primary-foreground transition-opacity hover:opacity-90"
            >
              <Plus size={14} /> New product
            </button>
          </div>
        </div>

        <DataTable
          columns={columns}
          rows={products}
          noun={['product', 'products']}
          defaultSort={{ key: 'name', dir: 'asc' }}
          selectable
          searchPlaceholder="Search products or SKUs…"
          actions={actions}
          pageSize={25}
          label="Product catalog"
          onEdit={(row, key, value) => {
            if (key !== 'stock') return
            const next = Math.max(0, Math.floor(Number(value) || 0))
            if (next === row.stock) return
            onUpdate(row.id, { stock: next })
            sileo.success({
              title: `${row.name} stock updated`,
              description: `${row.stock} → ${next} units`,
              duration: 1800,
            })
          }}
          renderDetail={(row) => (
            <div className="grid grid-cols-2 gap-4 rounded-xl bg-muted/50 p-4 text-[12px] md:grid-cols-4">
              <div><div className="eyebrow">SKU</div><div className="mt-1 font-mono">{row.sku}</div></div>
              <div><div className="eyebrow">Category</div><div className="mt-1">{row.category}</div></div>
              <div><div className="eyebrow">Unit</div><div className="mt-1">{row.unit}</div></div>
              <div><div className="eyebrow">Price</div><div className="mt-1 num">{currency(row.price)}</div></div>
              <StockEditor key={`${row.id}-${row.stock}`} product={row} onUpdate={onUpdate} />
            </div>
          )}
        />
      </div>

      {adding && (
        <div className="fixed inset-0 z-50 grid place-items-center bg-black/30 p-6 backdrop-blur-sm">
          <div className="surface w-full max-w-md p-5 shadow-2xl">
            <div className="flex items-center justify-between">
              <div>
                <div className="eyebrow">New item</div>
                <h2 className="mt-1 text-[17px] font-semibold tracking-[-0.02em]">Add a product</h2>
              </div>
              <button
                type="button"
                onClick={() => setAdding(false)}
                className="grid size-8 place-items-center rounded-lg text-muted-foreground hover:bg-muted"
              >
                <X size={16} />
              </button>
            </div>

            <div className="mt-5 space-y-3">
              <label className="block text-[11px] font-semibold">
                Name
                <input
                  autoFocus
                  value={form.name}
                  onChange={(event) => setForm({ ...form, name: event.target.value })}
                  placeholder="e.g. Honey Lavender Latte"
                  className="mt-1.5 h-9 w-full rounded-lg border border-input bg-background px-3 text-[13px] font-normal outline-none focus:border-primary/50 focus:ring-2 focus:ring-ring/20"
                />
              </label>
              <div className="grid grid-cols-2 gap-3">
                <label className="block text-[11px] font-semibold">
                  SKU
                  <input
                    value={form.sku}
                    onChange={(event) => setForm({ ...form, sku: event.target.value })}
                    placeholder="COF-099"
                    className="mt-1.5 h-9 w-full rounded-lg border border-input bg-background px-3 text-[13px] font-normal outline-none focus:border-primary/50 focus:ring-2 focus:ring-ring/20"
                  />
                </label>
                <label className="block text-[11px] font-semibold">
                  Category
                  <select
                    value={form.category}
                    onChange={(event) => setForm({ ...form, category: event.target.value as Category })}
                    className="mt-1.5 h-9 w-full rounded-lg border border-input bg-background px-3 text-[13px] font-normal outline-none focus:border-primary/50"
                  >
                    {['Coffee', 'Bakery', 'Cold bar', 'Kitchen', 'Retail'].map((item) => (
                      <option key={item}>{item}</option>
                    ))}
                  </select>
                </label>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <label className="block text-[11px] font-semibold">
                  Price
                  <input
                    type="number"
                    step="0.25"
                    value={form.price}
                    onChange={(event) => setForm({ ...form, price: event.target.value })}
                    className="mt-1.5 h-9 w-full rounded-lg border border-input bg-background px-3 text-[13px] font-normal outline-none focus:border-primary/50"
                  />
                </label>
                <label className="block text-[11px] font-semibold">
                  Initial stock
                  <input
                    type="number"
                    value={form.stock}
                    onChange={(event) => setForm({ ...form, stock: event.target.value })}
                    className="mt-1.5 h-9 w-full rounded-lg border border-input bg-background px-3 text-[13px] font-normal outline-none focus:border-primary/50"
                  />
                </label>
              </div>
            </div>

            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setAdding(false)}
                className="h-9 rounded-xl border border-border px-4 text-[12px] font-semibold hover:bg-muted"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={submit}
                className="h-9 rounded-xl bg-primary px-4 text-[12px] font-semibold text-primary-foreground hover:opacity-90"
              >
                Add product
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
