import { Plus } from 'lucide-react'
import { currency } from '@/lib/format'
import type { Product } from '@/lib/types'

interface ProductCardProps {
  product: Product
  onAdd: (product: Product) => void
}

export function ProductCard({ product, onAdd }: ProductCardProps) {
  const Icon = product.icon
  const low = product.stock <= 15

  return (
    <button
      type="button"
      onClick={() => onAdd(product)}
      className="group relative flex flex-col overflow-hidden rounded-2xl border border-border bg-card p-3 text-left transition-all duration-200 hover:-translate-y-0.5 hover:border-primary/30 hover:shadow-[0_16px_32px_-24px_rgba(23,31,43,0.45)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
    >
      <div className={`relative grid h-24 place-items-center overflow-hidden rounded-xl bg-gradient-to-br ${product.tone}`}>
        <div className="absolute inset-0 grid-dots opacity-30" />
        <Icon size={34} strokeWidth={1.5} className="relative transition-transform duration-300 group-hover:scale-110" />
        {product.tag && (
          <span className="absolute left-2 top-2 rounded-md bg-white/80 px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wider text-foreground/70 backdrop-blur-sm">
            {product.tag}
          </span>
        )}
        <span className="absolute bottom-2 right-2 grid size-7 translate-y-1.5 scale-90 place-items-center rounded-full bg-primary text-primary-foreground opacity-0 shadow-lg transition-all duration-200 group-hover:translate-y-0 group-hover:scale-100 group-hover:opacity-100">
          <Plus size={15} />
        </span>
      </div>

      <div className="mt-3 flex items-start justify-between gap-2">
        <div className="min-w-0">
          <div className="truncate text-[13px] font-semibold tracking-[-0.01em]">{product.name}</div>
          <div className="mt-0.5 text-[10px] text-muted-foreground">{product.sku}</div>
        </div>
        <div className="num shrink-0 text-[13px] font-bold">{currency(product.price)}</div>
      </div>

      <div className="mt-2 flex items-center justify-between text-[10px]">
        <span className="text-muted-foreground">{product.category}</span>
        <span className={low ? 'font-semibold text-orange-600' : 'text-muted-foreground'}>
          {product.stock} {product.unit}
        </span>
      </div>
    </button>
  )
}
