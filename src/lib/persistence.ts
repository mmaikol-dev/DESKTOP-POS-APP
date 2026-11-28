import {
  customers as seedCustomers,
  orders as seedOrders,
  productIcon,
  productIconKey,
  products as seedProducts,
  seedCategories,
} from '@/lib/data'
import { normalizeCurrency } from '@/lib/currency'
import { call, isTauriApp } from '@/lib/tauri'
import type { Category, CategoryRecord, Customer, MpesaCredentials, Order, Product } from '@/lib/types'

export interface SessionState {
  products: Product[]
  categories: CategoryRecord[]
  customers: Customer[]
  orders: Order[]
}

type StoredProduct = Omit<Product, 'icon' | 'category'> & { icon: string; category: string }
type StoredCustomer = Omit<Customer, 'tier'> & { tier: string }
type StoredOrder = Omit<Order, 'tender' | 'status'> & { tender: string; status: string }

interface StoredState {
  products: StoredProduct[]
  categories?: CategoryRecord[]
  customers: StoredCustomer[]
  orders: StoredOrder[]
}

const STORAGE_KEY = 'meridian-pos.session.v1'
const MPESA_STORAGE_KEY = 'meridian-pos.mpesa.v1'
const CURRENCY_STORAGE_KEY = 'meridian-pos.currency.v1'

export function demoSession(): SessionState {
  return {
    products: seedProducts.map((product) => ({ ...product })),
    categories: seedCategories(),
    customers: seedCustomers.map((customer) => ({ ...customer })),
    orders: seedOrders.map((order) => ({ ...order })),
  }
}

function toStored(state: SessionState): StoredState {
  return {
    products: state.products.map((product) => ({
      ...product,
      category: product.category,
      icon: productIconKey(product.icon),
    })),
    categories: state.categories.map((category) => ({ ...category })),
    customers: state.customers.map((customer) => ({ ...customer })),
    orders: state.orders.map((order) => ({ ...order })),
  }
}

function fromStored(stored: StoredState): SessionState {
  return {
    products: stored.products.map((product) => ({
      ...product,
      category: product.category as Category,
      icon: productIcon(product.icon),
    })),
    categories: stored.categories?.length ? stored.categories : seedCategories(),
    customers: stored.customers.map((customer) => ({
      ...customer,
      tier: customer.tier as Customer['tier'],
    })),
    orders: stored.orders.map((order) => ({
      ...order,
      tender: order.tender as Order['tender'],
      status: order.status as Order['status'],
    })),
  }
}

function looksLikeState(value: unknown): value is StoredState {
  if (!value || typeof value !== 'object') return false
  const state = value as Partial<StoredState>
  return (
    Array.isArray(state.products) &&
    Array.isArray(state.customers) &&
    Array.isArray(state.orders)
  )
}

export async function loadSession(): Promise<SessionState> {
  if (isTauriApp) {
    try {
      const stored = await call<StoredState>('load_state')
      if (looksLikeState(stored) && stored.products.length + stored.customers.length + stored.orders.length > 0) {
        return fromStored(stored)
      }
      const seeded = demoSession()
      await saveSession(seeded)
      return seeded
    } catch (error) {
      console.error('Could not read the Meridian database; using demo data', error)
      return demoSession()
    }
  }

  try {
    const raw = window.localStorage.getItem(STORAGE_KEY)
    if (raw) {
      const parsed: unknown = JSON.parse(raw)
      if (looksLikeState(parsed)) return fromStored(parsed)
    }
  } catch (error) {
    console.error('Could not read the cached preview session', error)
  }

  const seeded = demoSession()
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(toStored(seeded)))
  } catch {
    // Private browsing can deny storage; the in-memory session still works.
  }
  return seeded
}

export async function saveSession(state: SessionState): Promise<void> {
  const stored = toStored(state)
  if (isTauriApp) {
    await call<void>('save_state', { state: stored })
    return
  }
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(stored))
}

export async function loadMpesaCredentials(): Promise<MpesaCredentials | null> {
  if (isTauriApp) {
    try {
      return await call<MpesaCredentials | null>('load_mpesa_credentials')
    } catch (error) {
      console.error('Could not read the saved M-Pesa credentials', error)
      return null
    }
  }

  try {
    const raw = window.localStorage.getItem(MPESA_STORAGE_KEY)
    if (!raw) return null
    const parsed: unknown = JSON.parse(raw)
    if (!parsed || typeof parsed !== 'object') return null
    const value = parsed as Partial<MpesaCredentials>
    if (
      (value.environment === 'sandbox' || value.environment === 'production') &&
      typeof value.consumerKey === 'string' &&
      typeof value.consumerSecret === 'string' &&
      typeof value.businessShortcode === 'string' &&
      typeof value.passkey === 'string' &&
      typeof value.callbackUrl === 'string'
    ) {
      return value as MpesaCredentials
    }
  } catch (error) {
    console.error('Could not read cached M-Pesa credentials', error)
  }
  return null
}

export async function saveMpesaCredentials(credentials: MpesaCredentials): Promise<void> {
  if (isTauriApp) {
    await call<void>('save_mpesa_credentials', { credentials })
    return
  }
  window.localStorage.setItem(MPESA_STORAGE_KEY, JSON.stringify(credentials))
}

export async function loadDisplayCurrency(): Promise<string> {
  if (isTauriApp) {
    try {
      const value = await call<string | null>('load_display_currency')
      return normalizeCurrency(value)
    } catch (error) {
      console.error('Could not read the saved display currency', error)
      return normalizeCurrency(null)
    }
  }

  try {
    return normalizeCurrency(window.localStorage.getItem(CURRENCY_STORAGE_KEY))
  } catch (error) {
    console.error('Could not read the cached display currency', error)
    return normalizeCurrency(null)
  }
}

export async function saveDisplayCurrency(currency: string): Promise<void> {
  const code = normalizeCurrency(currency)
  if (isTauriApp) {
    await call<void>('save_display_currency', { currency: code })
    return
  }
  window.localStorage.setItem(CURRENCY_STORAGE_KEY, code)
}

export async function databaseLocation(): Promise<string> {
  if (!isTauriApp) return 'Browser localStorage (preview mode)'
  try {
    return await call<string>('database_location')
  } catch {
    return 'Database path unavailable'
  }
}
