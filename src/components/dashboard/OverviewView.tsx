import { ArrowRight, ArrowUpRight, CircleDollarSign, ReceiptText, TrendingUp, Users } from 'lucide-react'
import { ComboChart } from '@/components/combo-chart'
import { DonutChart } from '@/components/donut-chart'
import { MetricBento } from '@/components/metric-bento'
import { NumberRoll } from '@/components/number-roll'
import {
  metricChannels,
  metricFeed,
  metricPeriods,
  orders,
  paymentMix,
  salesDays,
} from '@/lib/data'
import { currency, shortTime } from '@/lib/format'
import type { ViewId } from '@/lib/types'

interface OverviewViewProps {
  onViewChange: (view: ViewId) => void
}

const today = salesDays[salesDays.length - 1]

function StatCard({ label, value, format, icon: Icon, note }: {
  label: string
  value: number
  format?: Intl.NumberFormatOptions
  icon: typeof TrendingUp
  note: string
}) {
  return (
    <div className="surface flex flex-col justify-between p-5">
      <div className="flex items-start justify-between">
        <span className="eyebrow">{label}</span>
        <span className="grid size-8 place-items-center rounded-lg bg-accent text-accent-foreground">
          <Icon size={15} />
        </span>
      </div>
      <div className="num mt-5 text-[28px] font-bold tracking-[-0.045em]">
        <NumberRoll value={value} format={format} from={0} />
      </div>
      <div className="mt-1 text-[11px] text-muted-foreground">{note}</div>
    </div>
  )
}

export function OverviewView({ onViewChange }: OverviewViewProps) {
  const max = Math.max(...salesDays.map((day) => day.value))

  return (
    <div className="scroll-slim min-h-0 flex-1 overflow-y-auto px-6 py-6">
      <div className="mx-auto max-w-[1320px] space-y-5">
        <div className="grid gap-4 xl:grid-cols-[minmax(0,1.65fr)_minmax(0,1fr)]">
          <div className="relative overflow-hidden rounded-[22px] bg-[#141B23] p-6 text-white shadow-[0_24px_60px_-38px_rgba(8,12,20,0.9)]">
            <div className="pointer-events-none absolute -right-20 -top-28 size-72 rounded-full bg-[#C8F169]/20 blur-3xl" />
            <div className="pointer-events-none absolute -bottom-40 left-1/3 size-64 rounded-full bg-indigo-500/20 blur-3xl" />
            <div className="relative flex items-start justify-between">
              <div>
                <div className="text-[11px] font-semibold uppercase tracking-[0.16em] text-white/50">
                  Net sales today
                </div>
                <div className="num mt-2 text-[42px] font-bold leading-none tracking-[-0.05em]">
                  <NumberRoll value={today.value * 8.7} format={{ style: 'currency', currency: 'USD' }} from={0} />
                </div>
                <div className="mt-3 flex items-center gap-2 text-[12px]">
                  <span className="inline-flex items-center gap-1 rounded-full bg-[#C8F169]/15 px-2 py-1 font-semibold text-[#C8F169]">
                    <ArrowUpRight size={12} /> 14.8%
                  </span>
                  <span className="text-white/50">vs. Wednesday last week</span>
                </div>
              </div>
              <button
                type="button"
                onClick={() => onViewChange('register')}
                className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-2 text-[11px] font-semibold text-white transition-colors hover:bg-white/20"
              >
                Open register <ArrowRight size={13} />
              </button>
            </div>

            <div className="relative mt-7 flex h-[86px] items-end gap-1.5" aria-hidden="true">
              {salesDays.map((day, index) => (
                <div key={day.key} className="flex flex-1 flex-col items-center gap-1.5">
                  <div
                    className={`w-full rounded-t-[3px] transition-all duration-700 ${index === salesDays.length - 1 ? 'bg-[#C8F169]' : 'bg-white/18'}`}
                    style={{ height: `${(day.value / max) * 66}px` }}
                  />
                  {index % 4 === 3 && <span className="text-[8px] text-white/30">{day.label}</span>}
                </div>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4 xl:grid-cols-1 xl:grid-rows-3">
            <StatCard
              label="Orders today"
              value={today.value}
              icon={ReceiptText}
              note="18 more than yesterday"
            />
            <StatCard
              label="Avg. basket"
              value={8.7}
              format={{ style: 'currency', currency: 'USD', minimumFractionDigits: 2 }}
              icon={CircleDollarSign}
              note="Steady across all channels"
            />
            <StatCard
              label="Customers served"
              value={128}
              icon={Users}
              note="42% returning regulars"
            />
          </div>
        </div>

        <MetricBento
          eyebrow="Performance"
          heading="A clear read on every window."
          subheading="Switch the reporting period, inspect payment channels and follow the live sale stream."
          periods={metricPeriods}
          channels={metricChannels}
          channelsTitle="Payment mix"
          feedRows={metricFeed}
          feedTitle="Live activity"
        />

        <div className="grid gap-4 xl:grid-cols-[minmax(0,1.7fr)_minmax(0,1fr)]">
          <ComboChart
            title="Orders"
            days={salesDays}
            previous={4186}
            series={['Orders', '7-day average']}
          />
          <DonutChart
            data={paymentMix}
            title="How guests pay"
            description="Share of sales by tender this month"
            centerLabel="Total sales"
            format={{ style: 'currency', currency: 'USD', maximumFractionDigits: 0 }}
          />
        </div>

        <div className="surface overflow-hidden">
          <div className="flex items-center justify-between border-b border-border px-5 py-4">
            <div>
              <div className="eyebrow">Just landed</div>
              <h2 className="mt-1 text-[15px] font-semibold tracking-[-0.02em]">Recent tickets</h2>
            </div>
            <button
              type="button"
              onClick={() => onViewChange('orders')}
              className="inline-flex items-center gap-1 text-[11px] font-semibold text-primary hover:underline"
            >
              All orders <ArrowRight size={12} />
            </button>
          </div>
          <div className="divide-y divide-border">
            {orders.slice(0, 4).map((order) => (
              <div key={order.id} className="flex items-center gap-4 px-5 py-3">
                <div className="grid size-8 shrink-0 place-items-center rounded-lg bg-secondary text-secondary-foreground">
                  <ReceiptText size={14} />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="truncate text-[12px] font-semibold">{order.code}</div>
                  <div className="truncate text-[10px] text-muted-foreground">
                    {order.customer} · {order.items.map((item) => item.name).join(', ')}
                  </div>
                </div>
                <span className="hidden text-[11px] text-muted-foreground sm:block">{shortTime(order.createdAt)}</span>
                <span className="num w-20 text-right text-[12px] font-bold">{currency(order.total)}</span>
                <span
                  className={`w-[72px] text-center text-[10px] font-semibold ${
                    order.status === 'Completed' ? 'text-emerald-600' : order.status === 'Refunded' ? 'text-orange-600' : 'text-muted-foreground'
                  }`}
                >
                  {order.status}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}
