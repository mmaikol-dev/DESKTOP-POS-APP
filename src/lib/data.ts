import {
  Apple,
  Beef,
  BookOpen,
  CakeSlice,
  Car,
  Coffee,
  Cookie,
  Croissant,
  CupSoda,
  Dog,
  Dumbbell,
  Fish,
  Flower2,
  Gift,
  GlassWater,
  Headphones,
  Home,
  IceCreamBowl,
  Leaf,
  Milk,
  Package,
  Palette,
  PawPrint,
  Pizza,
  Salad,
  Sandwich,
  Shirt,
  ShoppingBag,
  Smartphone,
  Soup,
  Sparkles,
  Store,
  Tag,
  UtensilsCrossed,
  Wine,
  Wrench,
  Zap,
} from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import type { ComboDay } from '@/components/combo-chart'
import type { DonutSlice } from '@/components/donut-chart'
import type { MetricChannel, MetricFeedRow, MetricPeriod } from '@/components/metric-bento'
import type { CategoryRecord, Customer, Order, Product } from '@/lib/types'

/** Stable keys for product and category icons so they can be stored as text in SQLite. */
const productIcons: Record<string, LucideIcon> = {
  Apple,
  Beef,
  BookOpen,
  CakeSlice,
  Car,
  Coffee,
  Cookie,
  Croissant,
  CupSoda,
  Dog,
  Dumbbell,
  Fish,
  Flower2,
  Gift,
  GlassWater,
  Headphones,
  Home,
  IceCreamBowl,
  Leaf,
  Milk,
  Package,
  Palette,
  PawPrint,
  Pizza,
  Salad,
  Sandwich,
  Shirt,
  ShoppingBag,
  Smartphone,
  Soup,
  Sparkles,
  Store,
  Tag,
  UtensilsCrossed,
  Wine,
  Wrench,
  Zap,
}

export function productIcon(key: string): LucideIcon {
  return productIcons[key] ?? Package
}

export function productIconKey(icon: LucideIcon): string {
  return Object.entries(productIcons).find(([, value]) => value === icon)?.[0] ?? 'Package'
}

export interface IconChoice {
  key: string
  label: string
  icon: LucideIcon
}

/** Every icon offered when creating a category. */
export const PRODUCT_ICONS: readonly IconChoice[] = Object.entries(productIcons).map(
  ([key, icon]) => ({
    key,
    label: key.replace(/([a-z])([A-Z])/g, '$1 $2'),
    icon,
  }),
)

export function seedCategories(): CategoryRecord[] {
  return [
    { name: 'Coffee', icon: 'Coffee' },
    { name: 'Bakery', icon: 'Croissant' },
    { name: 'Cold bar', icon: 'CupSoda' },
    { name: 'Kitchen', icon: 'Sandwich' },
    { name: 'Retail', icon: 'ShoppingBag' },
  ]
}

export const products: Product[] = [
  { id: 'p-01', name: 'Flat White', sku: 'COF-001', category: 'Coffee', price: 5.5, stock: 84, unit: 'cups', icon: Coffee, tone: 'from-amber-100 to-orange-50 text-amber-700', tag: 'Bestseller' },
  { id: 'p-02', name: 'Single Origin', sku: 'COF-014', category: 'Coffee', price: 6.25, stock: 46, unit: 'cups', icon: Coffee, tone: 'from-stone-200 to-amber-50 text-stone-700' },
  { id: 'p-03', name: 'Butter Croissant', sku: 'BAK-002', category: 'Bakery', price: 4.75, stock: 18, unit: 'pieces', icon: Croissant, tone: 'from-yellow-100 to-amber-50 text-amber-700', tag: 'Low stock' },
  { id: 'p-04', name: 'Almond Cookie', sku: 'BAK-011', category: 'Bakery', price: 3.25, stock: 63, unit: 'pieces', icon: Cookie, tone: 'from-orange-100 to-rose-50 text-orange-700' },
  { id: 'p-05', name: 'Iced Matcha', sku: 'CLD-004', category: 'Cold bar', price: 7.0, stock: 31, unit: 'cups', icon: CupSoda, tone: 'from-emerald-100 to-teal-50 text-emerald-700', tag: 'New' },
  { id: 'p-06', name: 'Cold Brew', sku: 'CLD-008', category: 'Cold bar', price: 6.5, stock: 52, unit: 'bottles', icon: Milk, tone: 'from-slate-200 to-stone-50 text-slate-700' },
  { id: 'p-07', name: 'Avocado Toast', sku: 'KIT-003', category: 'Kitchen', price: 11.5, stock: 22, unit: 'plates', icon: Sandwich, tone: 'from-lime-100 to-emerald-50 text-emerald-700' },
  { id: 'p-08', name: 'Tomato Soup', sku: 'KIT-006', category: 'Kitchen', price: 8.75, stock: 14, unit: 'bowls', icon: Soup, tone: 'from-red-100 to-orange-50 text-red-700', tag: 'Low stock' },
  { id: 'p-09', name: 'Berry Cake Slice', sku: 'BAK-018', category: 'Bakery', price: 7.25, stock: 9, unit: 'slices', icon: CakeSlice, tone: 'from-pink-100 to-rose-50 text-pink-700' },
  { id: 'p-10', name: 'Granny Smith Apple', sku: 'RET-002', category: 'Retail', price: 2.25, stock: 120, unit: 'each', icon: Apple, tone: 'from-green-100 to-lime-50 text-green-700' },
  { id: 'p-11', name: 'Meridian Tote', sku: 'RET-021', category: 'Retail', price: 18.0, stock: 27, unit: 'each', icon: Shirt, tone: 'from-indigo-100 to-violet-50 text-indigo-700' },
  { id: 'p-12', name: 'Brew Kit Gift Box', sku: 'RET-027', category: 'Retail', price: 34.0, stock: 11, unit: 'boxes', icon: Gift, tone: 'from-violet-100 to-fuchsia-50 text-violet-700', tag: 'Giftable' },
  { id: 'p-13', name: 'Noise-Cancel Buds', sku: 'RET-035', category: 'Retail', price: 89.0, stock: 6, unit: 'boxes', icon: Headphones, tone: 'from-sky-100 to-blue-50 text-sky-700', tag: 'Low stock' },
]

export const customers: Customer[] = [
  { id: 'c-01', name: 'Amara Okafor', email: 'amara@example.com', phone: '+1 415 220 0184', tier: 'Gold', visits: 62, lifetimeSpend: 1842.5, joined: '2025-03-18', tone: 'bg-violet-100 text-violet-700' },
  { id: 'c-02', name: 'Julian Reyes', email: 'julian@example.com', phone: '+1 415 880 2210', tier: 'Silver', visits: 34, lifetimeSpend: 916.25, joined: '2025-09-02', tone: 'bg-sky-100 text-sky-700' },
  { id: 'c-03', name: 'Nora Lindqvist', email: 'nora@example.com', phone: '+1 628 411 0933', tier: 'Gold', visits: 81, lifetimeSpend: 2315.75, joined: '2024-11-12', tone: 'bg-amber-100 text-amber-700' },
  { id: 'c-04', name: 'Theo Bennett', email: 'theo@example.com', phone: '+1 510 772 3018', tier: 'Member', visits: 12, lifetimeSpend: 284.0, joined: '2026-05-21', tone: 'bg-emerald-100 text-emerald-700' },
  { id: 'c-05', name: 'Priya Raman', email: 'priya@example.com', phone: '+1 650 204 8871', tier: 'Silver', visits: 27, lifetimeSpend: 743.4, joined: '2025-12-08', tone: 'bg-rose-100 text-rose-700' },
  { id: 'c-06', name: 'Marcus Chen', email: 'marcus@example.com', phone: '+1 408 336 1120', tier: 'Member', visits: 8, lifetimeSpend: 196.5, joined: '2026-08-30', tone: 'bg-indigo-100 text-indigo-700' },
]

export const orders: Order[] = [
  { id: 'o-01', code: 'MRD-2048', customer: 'Amara Okafor', items: [{ name: 'Flat White', quantity: 2, price: 5.5 }, { name: 'Butter Croissant', quantity: 1, price: 4.75 }], subtotal: 15.75, discount: 0, tax: 1.3, total: 17.05, tender: 'card', status: 'Completed', createdAt: '2026-11-26T14:22:00', cashier: 'Alex Morgan' },
  { id: 'o-02', code: 'MRD-2047', customer: 'Walk-in', items: [{ name: 'Iced Matcha', quantity: 1, price: 7 }, { name: 'Almond Cookie', quantity: 2, price: 3.25 }], subtotal: 13.5, discount: 0.5, tax: 1.08, total: 14.08, tender: 'wallet', status: 'Completed', createdAt: '2026-11-26T14:08:00', cashier: 'Alex Morgan' },
  { id: 'o-03', code: 'MRD-2046', customer: 'Julian Reyes', items: [{ name: 'Avocado Toast', quantity: 1, price: 11.5 }, { name: 'Cold Brew', quantity: 1, price: 6.5 }], subtotal: 18, discount: 0, tax: 1.49, total: 19.49, tender: 'card', status: 'Completed', createdAt: '2026-11-26T13:51:00', cashier: 'Sam Rivera' },
  { id: 'o-04', code: 'MRD-2045', customer: 'Nora Lindqvist', items: [{ name: 'Brew Kit Gift Box', quantity: 2, price: 34 }], subtotal: 68, discount: 6.8, tax: 5.05, total: 66.25, tender: 'card', status: 'Completed', createdAt: '2026-11-26T13:34:00', cashier: 'Alex Morgan' },
  { id: 'o-05', code: 'MRD-2044', customer: 'Walk-in', items: [{ name: 'Tomato Soup', quantity: 2, price: 8.75 }], subtotal: 17.5, discount: 0, tax: 1.45, total: 18.95, tender: 'cash', status: 'Completed', createdAt: '2026-11-26T13:12:00', cashier: 'Sam Rivera' },
  { id: 'o-06', code: 'MRD-2043', customer: 'Theo Bennett', items: [{ name: 'Single Origin', quantity: 1, price: 6.25 }, { name: 'Berry Cake Slice', quantity: 1, price: 7.25 }], subtotal: 13.5, discount: 0, tax: 1.12, total: 14.62, tender: 'wallet', status: 'Completed', createdAt: '2026-11-26T12:47:00', cashier: 'Alex Morgan' },
  { id: 'o-07', code: 'MRD-2042', customer: 'Priya Raman', items: [{ name: 'Granny Smith Apple', quantity: 3, price: 2.25 }, { name: 'Flat White', quantity: 1, price: 5.5 }], subtotal: 12.25, discount: 0, tax: 1.01, total: 13.26, tender: 'card', status: 'Completed', createdAt: '2026-11-26T12:19:00', cashier: 'Sam Rivera' },
  { id: 'o-08', code: 'MRD-2041', customer: 'Marcus Chen', items: [{ name: 'Noise-Cancel Buds', quantity: 1, price: 89 }], subtotal: 89, discount: 0, tax: 7.36, total: 96.36, tender: 'card', status: 'Refunded', createdAt: '2026-11-26T11:56:00', cashier: 'Alex Morgan' },
  { id: 'o-09', code: 'MRD-2040', customer: 'Walk-in', items: [{ name: 'Meridian Tote', quantity: 1, price: 18 }], subtotal: 18, discount: 0, tax: 1.49, total: 19.49, tender: 'cash', status: 'Voided', createdAt: '2026-11-26T11:31:00', cashier: 'Sam Rivera' },
]

const salesSeeds = [214, 268, 241, 296, 318, 274, 352, 388, 341, 409, 372, 438, 462, 497]

export const salesDays: ComboDay[] = salesSeeds.map((value, index) => {
  const date = new Date(2026, 10, 26)
  date.setDate(date.getDate() - (salesSeeds.length - 1 - index))
  return {
    key: date.toISOString().slice(0, 10),
    label: new Intl.DateTimeFormat('en-US', { day: 'numeric', month: 'short' }).format(date),
    title: new Intl.DateTimeFormat('en-US', { weekday: 'long', day: 'numeric', month: 'long' }).format(date),
    value,
  }
})

export const metricPeriods: MetricPeriod[] = [
  { id: '7d', label: '7 days', headlineValue: 2846, headlineLabel: 'Net sales', headlinePrefix: '$', changeLabel: '+12.4% vs previous 7 days', secondaryStats: [{ label: 'Orders', value: 328 }, { label: 'Avg. basket', value: 8.68, decimals: 2, suffix: '' }], channelShares: [58, 26, 11, 5] },
  { id: '30d', label: '30 days', headlineValue: 11842, headlineLabel: 'Net sales', headlinePrefix: '$', changeLabel: '+9.8% vs previous 30 days', secondaryStats: [{ label: 'Orders', value: 1402 }, { label: 'Avg. basket', value: 8.45, decimals: 2 }], channelShares: [61, 23, 10, 6] },
  { id: '90d', label: '90 days', headlineValue: 34920, headlineLabel: 'Net sales', headlinePrefix: '$', changeLabel: '+16.2% vs previous 90 days', secondaryStats: [{ label: 'Orders', value: 4108 }, { label: 'Avg. basket', value: 8.5, decimals: 2 }], channelShares: [56, 27, 12, 5] },
  { id: '12m', label: '12 months', headlineValue: 142860, headlineLabel: 'Net sales', headlinePrefix: '$', changeLabel: '+21.7% vs previous year', secondaryStats: [{ label: 'Orders', value: 16842 }, { label: 'Avg. basket', value: 8.48, decimals: 2 }], channelShares: [59, 24, 11, 6] },
]

export const metricChannels: [MetricChannel, MetricChannel, MetricChannel, MetricChannel] = [
  { id: 'card', name: 'Card', delta: '+7.2%' },
  { id: 'cash', name: 'Cash', delta: '+2.8%' },
  { id: 'wallet', name: 'Wallet', delta: '+18.5%' },
  { id: 'other', name: 'Other', delta: '-1.4%' },
]

export const metricFeed: MetricFeedRow[] = [
  { id: 'f-01', category: 'Sale', title: 'MRD-2048 · Amara Okafor', meta: 'Card · 14:22', value: '$17.05' },
  { id: 'f-02', category: 'Sale', title: 'MRD-2047 · Walk-in', meta: 'Wallet · 14:08', value: '$14.08' },
  { id: 'f-03', category: 'Stock', title: 'Butter Croissant · 18 left', meta: 'Bakery · low stock', value: '18' },
  { id: 'f-04', category: 'Sale', title: 'MRD-2046 · Julian Reyes', meta: 'Card · 13:51', value: '$19.49' },
  { id: 'f-05', category: 'Refund', title: 'MRD-2041 · Noise-Cancel Buds', meta: 'Card · 11:56', value: '-$89.00' },
]

export const paymentMix: DonutSlice[] = [
  { id: 'card', label: 'Card', value: 8420, color: 'var(--chart-1)' },
  { id: 'cash', label: 'Cash', value: 3960, color: 'var(--chart-2)' },
  { id: 'wallet', label: 'Wallet', value: 2140, color: 'var(--chart-3)' },
  { id: 'other', label: 'Gift cards', value: 620, color: 'var(--chart-4)' },
]

export const hourlyTraffic = Array.from({ length: 7 }, (_, day) =>
  Array.from({ length: 12 }, (_, hour) => {
    const morning = Math.max(0, 9 - Math.abs(hour - 2)) * 9
    const lunch = Math.max(0, 16 - Math.abs(hour - 5)) * 12
    return Math.min(100, 14 + morning + lunch + ((day * 13 + hour * 7) % 17) + (day === 5 ? 14 : 0))
  }),
)

export const heatmapDays = Array.from({ length: 182 }, (_, index) => {
  const date = new Date(2026, 10, 26)
  date.setDate(date.getDate() - (181 - index))
  const weekend = date.getDay() === 0 || date.getDay() === 6
  const wave = Math.sin(index / 11) * 42 + Math.cos(index / 29) * 28
  return {
    date: date.toISOString().slice(0, 10),
    value: Math.max(90, Math.round(280 + wave + (weekend ? 86 : 0) + ((index * 37) % 61))),
  }
})

export const topProducts = [
  { name: 'Flat White', revenue: 1284, units: 233, share: 82 },
  { name: 'Butter Croissant', revenue: 912, units: 192, share: 64 },
  { name: 'Avocado Toast', revenue: 764, units: 66, share: 52 },
  { name: 'Iced Matcha', revenue: 588, units: 84, share: 39 },
  { name: 'Cold Brew', revenue: 416, units: 64, share: 28 },
]
