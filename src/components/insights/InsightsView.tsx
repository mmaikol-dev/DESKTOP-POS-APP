import { ArrowUpRight, Lightbulb, Sparkles, TrendingUp } from 'lucide-react'
import { ActivityHeatmap } from '@/components/activity-heatmap'
import { PillarChart, type PillarRange } from '@/components/pillar-chart'
import { heatmapDays, hourlyTraffic, salesDays, topProducts } from '@/lib/data'
import { currency, number } from '@/lib/format'

const weekdays = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']
const hours = ['8a', '9a', '10a', '11a', '12p', '1p', '2p', '3p', '4p', '5p', '6p', '7p']

const pillarRanges: PillarRange[] = [
  {
    id: 'week',
    label: 'W',
    name: 'Week',
    total: salesDays.slice(-7).reduce((sum, day) => sum + day.value, 0),
    change: 12.4,
    bars: salesDays.slice(-7).map((day) => ({
      label: new Intl.DateTimeFormat('en-US', { weekday: 'short' }).format(new Date(`${day.key}T12:00:00`)),
      value: day.value,
    })),
  },
  {
    id: 'month',
    label: 'M',
    name: 'Month',
    total: salesDays.reduce((sum, day) => sum + day.value, 0),
    change: 9.8,
    bars: Array.from({ length: 4 }, (_, index) => ({
      label: `W${index + 1}`,
      value: salesDays.slice(index * 4, index * 4 + 4).reduce((sum, day) => sum + day.value, 0),
    })),
  },
  {
    id: 'year',
    label: 'Y',
    name: 'Year',
    total: 142860,
    change: 21.7,
    bars: Array.from({ length: 12 }, (_, index) => ({
      label: new Intl.DateTimeFormat('en-US', { month: 'short' }).format(new Date(2026, index, 1)),
      value: Math.round(8200 + Math.sin(index / 2.1) * 2100 + index * 190),
    })),
  },
]

export function InsightsView() {
  const peak = hourlyTraffic[1].indexOf(Math.max(...hourlyTraffic[1]))

  return (
    <div className="scroll-slim min-h-0 flex-1 overflow-y-auto px-6 py-6">
      <div className="mx-auto max-w-[1320px] space-y-5">
        <div className="grid gap-4 xl:grid-cols-[minmax(0,1.1fr)_minmax(0,0.9fr)]">
          <PillarChart
            title="Order velocity"
            unit=" orders"
            ranges={pillarRanges}
            tone="cobalt"
            accent="#C8F169"
          />

          <div className="surface flex flex-col p-5">
            <div className="flex items-start justify-between">
              <div>
                <div className="eyebrow">Revenue leaders</div>
                <h2 className="mt-1 text-[15px] font-semibold tracking-[-0.02em]">Top products</h2>
              </div>
              <span className="grid size-8 place-items-center rounded-lg bg-accent text-accent-foreground">
                <TrendingUp size={15} />
              </span>
            </div>
            <div className="mt-6 flex-1 space-y-4">
              {topProducts.map((product, index) => (
                <div key={product.name}>
                  <div className="flex items-baseline justify-between gap-3">
                    <span className="truncate text-[12px] font-medium">
                      <span className="mr-2 text-muted-foreground">{String(index + 1).padStart(2, '0')}</span>
                      {product.name}
                    </span>
                    <span className="num shrink-0 text-[12px] font-bold">{currency(product.revenue, 0)}</span>
                  </div>
                  <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-muted">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-chart-2 to-chart-1 transition-[width] duration-700"
                      style={{ width: `${product.share}%` }}
                    />
                  </div>
                  <div className="mt-1 text-[10px] text-muted-foreground">{product.units} units sold</div>
                </div>
              ))}
            </div>
          </div>
        </div>

        <ActivityHeatmap
          title="Order rhythm"
          description="A half-year of daily order volume at Market Street"
          data={heatmapDays}
          weeks={26}
          weekStart={1}
          unit={{ one: 'order', other: 'orders' }}
          color="var(--chart-1)"
        />

        <div className="grid gap-4 xl:grid-cols-[minmax(0,1.3fr)_minmax(0,0.7fr)]">
          <div className="surface p-5">
            <div className="flex items-start justify-between">
              <div>
                <div className="eyebrow">Daypart analysis</div>
                <h2 className="mt-1 text-[15px] font-semibold tracking-[-0.02em]">When the store is busiest</h2>
              </div>
              <span className="text-[10px] text-muted-foreground">relative order volume</span>
            </div>

            <div className="mt-5 overflow-x-auto">
              <div className="min-w-[520px]">
                <div className="mb-1 grid grid-cols-[28px_repeat(12,1fr)] gap-1">
                  <span />
                  {hours.map((hour) => (
                    <span key={hour} className="text-center text-[9px] text-muted-foreground">{hour}</span>
                  ))}
                </div>
                <div className="space-y-1">
                  {hourlyTraffic.map((row, day) => (
                    <div key={weekdays[day]} className="grid grid-cols-[28px_repeat(12,1fr)] items-center gap-1">
                      <span className="text-[10px] font-medium text-muted-foreground">{weekdays[day]}</span>
                      {row.map((value, hour) => (
                        <div
                          key={hour}
                          title={`${weekdays[day]} ${hours[hour]} · ${value}%`}
                          className="h-6 rounded-[5px] transition-transform hover:scale-110"
                          style={{
                            backgroundColor: `color-mix(in oklab, var(--chart-1) ${Math.round(value * 0.85)}%, var(--muted))`,
                          }}
                        />
                      ))}
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <div className="mt-4 flex items-center justify-between text-[10px] text-muted-foreground">
              <span>Quiet</span>
              <div className="flex items-center gap-1">
                {[12, 30, 50, 70, 90].map((value) => (
                  <span
                    key={value}
                    className="size-3 rounded-[3px]"
                    style={{ backgroundColor: `color-mix(in oklab, var(--chart-1) ${value}%, var(--muted))` }}
                  />
                ))}
              </div>
              <span>Peak</span>
            </div>
          </div>

          <div className="surface relative overflow-hidden p-5">
            <div className="pointer-events-none absolute -right-12 -top-12 size-40 rounded-full bg-chart-1/15 blur-2xl" />
            <div className="flex items-center gap-2">
              <span className="grid size-8 place-items-center rounded-lg bg-signal-soft text-foreground">
                <Lightbulb size={15} />
              </span>
              <span className="eyebrow">Opportunity</span>
            </div>
            <h2 className="mt-5 text-[22px] font-semibold leading-tight tracking-[-0.04em]">
              Add a second barista on Tuesday afternoons.
            </h2>
            <p className="mt-3 text-[12px] leading-relaxed text-muted-foreground">
              Tuesday at {hours[peak]} runs at {hourlyTraffic[1][peak]}% of peak capacity — about 34% above
              the weekly average. A second station could cut queue time by an estimated 4 minutes.
            </p>
            <div className="mt-5 flex items-center gap-1.5 text-[11px] font-semibold text-primary">
              <Sparkles size={12} /> Based on {number(heatmapDays.length)} days of sales
              <ArrowUpRight size={12} />
            </div>
            <div className="mt-5 grid grid-cols-2 gap-3 border-t border-border pt-4">
              <div>
                <div className="eyebrow">Peak day</div>
                <div className="num mt-1 text-[18px] font-bold">Tuesday</div>
              </div>
              <div>
                <div className="eyebrow">Peak hour</div>
                <div className="num mt-1 text-[18px] font-bold">{hours[peak]}</div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
