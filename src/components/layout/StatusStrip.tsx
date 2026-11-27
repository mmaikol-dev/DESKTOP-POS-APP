import { Activity, Clock3, Cpu, HardDrive, MemoryStick, RefreshCw } from 'lucide-react'
import { bytes, uptime } from '@/lib/format'
import type { TerminalInfo } from '@/lib/types'

interface StatusStripProps {
  info: TerminalInfo
  source: 'live' | 'demo'
  onRefresh: () => void
  onOpenSettings: () => void
}

function Meter({ icon: Icon, label, value, detail }: {
  icon: typeof Cpu
  label: string
  value: number
  detail: string
}) {
  const hot = value > 80
  return (
    <div className="flex items-center gap-2">
      <Icon size={12} className="text-muted-foreground" />
      <span className="text-[10px] font-semibold uppercase tracking-[0.09em] text-muted-foreground">
        {label}
      </span>
      <div className="h-1 w-14 overflow-hidden rounded-full bg-muted">
        <div
          className={`h-full rounded-full transition-[width] duration-700 ${hot ? 'bg-orange-500' : 'bg-emerald-500'}`}
          style={{ width: `${Math.min(100, Math.max(3, value))}%` }}
        />
      </div>
      <span className="num text-[11px] font-medium">{detail}</span>
    </div>
  )
}

export function StatusStrip({ info, source, onRefresh, onOpenSettings }: StatusStripProps) {
  return (
    <footer className="flex h-9 shrink-0 items-center gap-5 border-t border-border bg-card px-5">
      <button
        type="button"
        onClick={onOpenSettings}
        className="flex items-center gap-2 rounded-md px-1 py-0.5 text-[11px] font-semibold transition-colors hover:text-primary"
      >
        <Activity size={12} className="text-primary" />
        <span className="tracking-[-0.01em]">Meridian Terminal</span>
        <span className={`size-1.5 rounded-full ${source === 'live' ? 'bg-emerald-500 meridian-breathe' : 'bg-amber-400'}`} />
      </button>

      <span className="hidden h-3.5 w-px bg-border md:block" />

      <div className="hidden items-center gap-5 md:flex">
        <Meter icon={Cpu} label="CPU" value={info.cpuUsage} detail={`${info.cpuUsage.toFixed(1)}%`} />
        <Meter
          icon={MemoryStick}
          label="MEM"
          value={info.memoryPercent}
          detail={`${bytes(info.memoryUsedBytes)}/${bytes(info.memoryTotalBytes)}`}
        />
        <Meter
          icon={HardDrive}
          label="DISK"
          value={info.diskPercent}
          detail={`${bytes(info.diskAvailableBytes)} free`}
        />
      </div>

      <div className="ml-auto flex items-center gap-4">
        <span className="hidden items-center gap-1.5 text-[11px] text-muted-foreground lg:flex">
          <Clock3 size={12} />
          uptime {uptime(info.uptimeSeconds)} · {info.processCount} processes
        </span>
        <span className="rounded-full border border-border bg-background px-2 py-0.5 text-[9px] font-bold uppercase tracking-[0.12em] text-muted-foreground">
          {source === 'live' ? 'Rust · sysinfo' : 'Demo mode'}
        </span>
        <button
          type="button"
          onClick={onRefresh}
          title="Refresh terminal telemetry"
          className="grid size-6 place-items-center rounded-md text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
        >
          <RefreshCw size={12} />
        </button>
      </div>
    </footer>
  )
}
