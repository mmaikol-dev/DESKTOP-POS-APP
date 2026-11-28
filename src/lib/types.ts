import type { LucideIcon } from 'lucide-react'

export type ViewId =
  | 'overview'
  | 'register'
  | 'products'
  | 'orders'
  | 'customers'
  | 'insights'
  | 'settings'

export type Category = string

/** A user-managed category and the icon used wherever it appears. */
export interface CategoryRecord {
  name: string
  icon: string
}

export interface Product {
  id: string
  name: string
  sku: string
  category: Category
  price: number
  stock: number
  unit: string
  icon: LucideIcon
  tone: string
  tag?: string
  /** Optional compressed image data URL; overrides the icon tile when present. */
  image?: string
}

export interface CartLine {
  productId: string
  quantity: number
  note?: string
}

export type Tender = 'card' | 'cash' | 'wallet' | 'mpesa'

/** Daraja app values required to send an M-Pesa STK push. */
export interface MpesaCredentials {
  environment: 'sandbox' | 'production'
  consumerKey: string
  consumerSecret: string
  businessShortcode: string
  passkey: string
  callbackUrl: string
}

export interface Customer {
  id: string
  name: string
  email: string
  phone: string
  tier: 'Gold' | 'Silver' | 'Member'
  visits: number
  lifetimeSpend: number
  joined: string
  tone: string
}

export interface OrderItem {
  name: string
  quantity: number
  price: number
}

export interface Order {
  id: string
  code: string
  customer: string
  items: OrderItem[]
  subtotal: number
  discount: number
  tax: number
  total: number
  tender: Tender
  cashTendered?: number
  changeDue?: number
  status: 'Completed' | 'Refunded' | 'Voided'
  createdAt: string
  cashier: string
}

export interface TerminalInfo {
  hostName: string
  osName: string
  kernelVersion: string
  cpuModel: string
  cpuCores: number
  cpuUsage: number
  memoryUsedBytes: number
  memoryTotalBytes: number
  memoryPercent: number
  diskTotalBytes: number
  diskAvailableBytes: number
  diskPercent: number
  uptimeSeconds: number
  processCount: number
  appVersion: string
}

export interface ProcessInfo {
  pid: number
  name: string
  cpuUsage: number
  memoryBytes: number
}
