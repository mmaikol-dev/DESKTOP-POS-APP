import { useCallback, useEffect, useMemo, useState } from 'react'
import {
  ChartBar,
  LayoutDashboard,
  Moon,
  Package,
  ReceiptText,
  ScanLine,
  Settings2,
  Store,
  Sun,
  Users,
  Zap,
} from 'lucide-react'
import {
  CommandPalette,
  type CommandItem,
} from '@/components/command-palette'
import { CustomersView } from '@/components/customers/CustomersView'
import { OverviewView } from '@/components/dashboard/OverviewView'
import { InsightsView } from '@/components/insights/InsightsView'
import { Rail } from '@/components/layout/Rail'
import { StatusStrip } from '@/components/layout/StatusStrip'
import { Topbar } from '@/components/layout/Topbar'
import { OrdersView } from '@/components/orders/OrdersView'
import { ProductsView } from '@/components/products/ProductsView'
import { RegisterView } from '@/components/register/RegisterView'
import { SettingsView } from '@/components/settings/SettingsView'
import { sileo, Toaster } from 'sileo'
import { useProcesses, useTelemetry } from '@/hooks/useTelemetry'
import { setDisplayCurrency, useDisplayCurrency } from '@/lib/currency'
import {
  databaseLocation,
  demoSession,
  loadDisplayCurrency,
  loadMpesaCredentials,
  loadSession,
  saveDisplayCurrency,
  saveMpesaCredentials,
  saveSession,
} from '@/lib/persistence'
import { isTauriApp, openLink } from '@/lib/tauri'
import type { CartLine, Customer, MpesaCredentials, Order, Product, ViewId } from '@/lib/types'

export default function App() {
  const [view, setView] = useState<ViewId>('register')
  const [dark, setDark] = useState(false)
  const [autoPrint, setAutoPrint] = useState(true)
  const [products, setProducts] = useState<Product[]>(() => demoSession().products)
  const [customerList, setCustomerList] = useState<Customer[]>(() => demoSession().customers)
  const [orderList, setOrderList] = useState<Order[]>(() => demoSession().orders)
  const [hydrated, setHydrated] = useState(false)
  const [dbPath, setDbPath] = useState('Loading…')
  const [mpesaCredentials, setMpesaCredentials] = useState<MpesaCredentials | null>(null)
  const currency = useDisplayCurrency()

  const telemetry = useTelemetry()
  const processes = useProcesses()

  useEffect(() => {
    document.documentElement.classList.toggle('dark', dark)
  }, [dark])

  useEffect(() => {
    let active = true
    void (async () => {
      const [session, path, credentials, savedCurrency] = await Promise.all([
        loadSession(),
        databaseLocation(),
        loadMpesaCredentials(),
        loadDisplayCurrency(),
      ])
      if (!active) return
      setProducts(session.products)
      setCustomerList(session.customers)
      setOrderList(session.orders)
      setDbPath(path)
      setMpesaCredentials(credentials)
      setDisplayCurrency(savedCurrency)
      setHydrated(true)
    })()
    return () => {
      active = false
    }
  }, [])

  useEffect(() => {
    if (!hydrated) return
    const timer = window.setTimeout(() => {
      void saveSession({ products, customers: customerList, orders: orderList }).catch((error: unknown) => {
        console.error('Could not save the Meridian session', error)
        const detail = error instanceof Error && error.message
          ? error.message
          : 'Local persistence is unavailable in this session.'
        sileo.error({
          title: 'Could not save changes',
          description: detail,
        })
      })
    }, 250)
    return () => window.clearTimeout(timer)
  }, [hydrated, products, customerList, orderList])

  const nextCode = useMemo(() => {
    const highest = orderList.reduce((max, order) => {
      const match = /^MRD-(\d+)$/.exec(order.code)
      return match ? Math.max(max, Number(match[1])) : max
    }, 2048)
    return `MRD-${highest + 1}`
  }, [orderList])

  const handleComplete = useCallback((order: Order, lines: CartLine[]) => {
    setOrderList((current) => [order, ...current])
    setProducts((current) =>
      current.map((product) => {
        const used = lines.find((line) => line.productId === product.id)
        return used ? { ...product, stock: Math.max(0, product.stock - used.quantity) } : product
      }),
    )
  }, [])

  const handleSaveMpesa = useCallback(async (credentials: MpesaCredentials) => {
    await saveMpesaCredentials(credentials)
    setMpesaCredentials(credentials)
  }, [])

  const handleCurrencyChange = useCallback(async (code: string) => {
    await saveDisplayCurrency(code)
    setDisplayCurrency(code)
  }, [])

  const handleOpenDocs = useCallback(async () => {
    const url = 'https://tauri.app/start/'
    if (!isTauriApp) {
      window.open(url, '_blank', 'noopener,noreferrer')
      return
    }
    try {
      await openLink(url)
    } catch (error) {
      sileo.error({
        title: 'Could not open the browser',
        description: error instanceof Error ? error.message : 'Unknown error',
      })
    }
  }, [])

  const handleReset = useCallback(() => {
    const demo = demoSession()
    setProducts(demo.products)
    setCustomerList(demo.customers)
    setOrderList(demo.orders)
  }, [])

  const commands: CommandItem[] = useMemo(
    () => [
      { id: 'go-register', group: 'Go to', label: 'Register', icon: <ScanLine size={14} />, shortcut: ['G', 'R'], onSelect: () => setView('register') },
      { id: 'go-overview', group: 'Go to', label: 'Overview', icon: <LayoutDashboard size={14} />, shortcut: ['G', 'O'], onSelect: () => setView('overview') },
      { id: 'go-products', group: 'Go to', label: 'Products', icon: <Package size={14} />, shortcut: ['G', 'P'], onSelect: () => setView('products') },
      { id: 'go-orders', group: 'Go to', label: 'Orders', icon: <ReceiptText size={14} />, shortcut: ['G', 'D'], onSelect: () => setView('orders') },
      { id: 'go-customers', group: 'Go to', label: 'Customers', icon: <Users size={14} />, shortcut: ['G', 'C'], onSelect: () => setView('customers') },
      { id: 'go-insights', group: 'Go to', label: 'Insights', icon: <ChartBar size={14} />, shortcut: ['G', 'I'], onSelect: () => setView('insights') },
      { id: 'go-settings', group: 'Go to', label: 'Settings', icon: <Settings2 size={14} />, onSelect: () => setView('settings') },
      {
        id: 'new-sale',
        group: 'Actions',
        label: 'Start a new sale',
        icon: <Zap size={14} />,
        shortcut: ['N'],
        onSelect: () => {
          setView('register')
          sileo.info({ title: 'Fresh ticket ready', duration: 1600 })
        },
      },
      {
        id: 'refresh-telemetry',
        group: 'Actions',
        label: 'Refresh terminal telemetry',
        icon: <Zap size={14} />,
        onSelect: async () => {
          await telemetry.refresh()
          sileo.success({ title: 'Terminal telemetry refreshed', duration: 1800 })
        },
      },
      {
        id: 'appearance',
        group: 'Actions',
        label: 'Change appearance…',
        icon: dark ? <Moon size={14} /> : <Sun size={14} />,
        items: [
          { id: 'light', label: 'Light', icon: <Sun size={14} />, onSelect: () => setDark(false) },
          { id: 'dark', label: 'Dark', icon: <Moon size={14} />, onSelect: () => setDark(true) },
        ],
      },
      {
        id: 'docs',
        group: 'Help',
        label: 'Open Tauri documentation',
        icon: <Store size={14} />,
        onSelect: handleOpenDocs,
      },
    ],
    [dark, handleOpenDocs, telemetry],
  )

  return (
    <div className="app-frame">
      <Rail view={view} onChange={setView} />

      <div className="flex min-w-0 flex-1 flex-col">
        <Topbar
          view={view}
          dark={dark}
          onToggleTheme={() => setDark((value) => !value)}
          online={telemetry.source === 'live'}
          palette={<CommandPalette items={commands} placeholder="Jump to a screen or run a command…" />}
        />

        <main className="flex min-h-0 flex-1 flex-col overflow-hidden">
          {view === 'register' && (
            <RegisterView
              products={products}
              customers={customerList}
              nextCode={nextCode}
              telemetry={telemetry.info}
              source={telemetry.source}
              autoPrint={autoPrint}
              mpesaCredentials={mpesaCredentials}
              onComplete={handleComplete}
            />
          )}
          {view === 'overview' && <OverviewView onViewChange={setView} />}
          {view === 'products' && (
            <ProductsView
              products={products}
              onAdd={(product) => setProducts((current) => [product, ...current])}
              onUpdate={(id, patch) =>
                setProducts((current) =>
                  current.map((product) => (product.id === id ? { ...product, ...patch } : product)),
                )
              }
              onDelete={(ids) => setProducts((current) => current.filter((product) => !ids.includes(product.id)))}
            />
          )}
          {view === 'orders' && (
            <OrdersView
              orders={orderList}
              onStatusChange={(ids, status) =>
                setOrderList((current) =>
                  current.map((order) => (ids.includes(order.id) ? { ...order, status } : order)),
                )
              }
            />
          )}
          {view === 'customers' && (
            <CustomersView
              customers={customerList}
              onAdd={(customer) => setCustomerList((current) => [customer, ...current])}
            />
          )}
          {view === 'insights' && <InsightsView />}
          {view === 'settings' && (
            <SettingsView
              info={telemetry.info}
              source={telemetry.source}
              processes={processes.processes}
              processSource={processes.source}
              dbPath={dbPath}
              dark={dark}
              currency={currency}
              onCurrencyChange={handleCurrencyChange}
              autoPrint={autoPrint}
              onAutoPrintChange={setAutoPrint}
              onToggleTheme={() => setDark((value) => !value)}
              onRefresh={() => void telemetry.refresh()}
              onOpenDocs={() => void handleOpenDocs()}
              onReset={handleReset}
              mpesaCredentials={mpesaCredentials}
              onSaveMpesa={handleSaveMpesa}
            />
          )}
        </main>

        <StatusStrip
          info={telemetry.info}
          source={telemetry.source}
          onRefresh={() => void telemetry.refresh()}
          onOpenSettings={() => setView('settings')}
        />
      </div>

      <Toaster
        position="top-center"
        offset={20}
        theme={dark ? 'dark' : 'light'}
        options={{ roundness: 16 }}
      />
    </div>
  )
}
