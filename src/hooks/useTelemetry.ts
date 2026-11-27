import { useCallback, useEffect, useRef, useState } from 'react'
import { bytes, uptime } from '@/lib/format'
import { getTerminalInfo, getTopProcesses, isTauriApp, refreshTelemetry } from '@/lib/tauri'
import type { ProcessInfo, TerminalInfo } from '@/lib/types'

const demoInfo: TerminalInfo = {
  hostName: 'meridian-demo',
  osName: 'Browser preview',
  kernelVersion: '—',
  cpuModel: 'Demo terminal',
  cpuCores: 8,
  cpuUsage: 12.4,
  memoryUsedBytes: 6.4 * 1024 ** 3,
  memoryTotalBytes: 16 * 1024 ** 3,
  memoryPercent: 40,
  diskTotalBytes: 512 * 1024 ** 3,
  diskAvailableBytes: 318 * 1024 ** 3,
  diskPercent: 38,
  uptimeSeconds: 8 * 86400 + 4 * 3600,
  processCount: 214,
  appVersion: '0.1.0',
}

const demoProcesses: ProcessInfo[] = [
  { pid: 1024, name: 'meridian-pos', cpuUsage: 3.8, memoryBytes: 214 * 1024 ** 2 },
  { pid: 812, name: 'window-server', cpuUsage: 2.1, memoryBytes: 186 * 1024 ** 2 },
  { pid: 441, name: 'renderer', cpuUsage: 1.9, memoryBytes: 142 * 1024 ** 2 },
  { pid: 229, name: 'print-agent', cpuUsage: 0.8, memoryBytes: 61 * 1024 ** 2 },
  { pid: 118, name: 'sync-daemon', cpuUsage: 0.4, memoryBytes: 38 * 1024 ** 2 },
]

function jitter(info: TerminalInfo): TerminalInfo {
  return {
    ...info,
    cpuUsage: Math.min(96, Math.max(2, info.cpuUsage + (Math.random() - 0.5) * 3.4)),
    memoryUsedBytes: info.memoryUsedBytes + Math.round((Math.random() - 0.5) * 40 * 1024 ** 2),
  }
}

export function useTelemetry(intervalMs = 5000) {
  const [info, setInfo] = useState<TerminalInfo>(demoInfo)
  const [source, setSource] = useState<'live' | 'demo'>(isTauriApp ? 'live' : 'demo')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const mounted = useRef(true)

  const refresh = useCallback(async () => {
    if (isTauriApp) {
      try {
        const next = await getTerminalInfo()
        if (!mounted.current) return
        setInfo(next)
        setSource('live')
        setError(null)
      } catch (cause) {
        if (!mounted.current) return
        setSource('demo')
        setError(cause instanceof Error ? cause.message : 'Rust bridge unavailable')
      }
    } else if (mounted.current) {
      setInfo((current) => jitter(current))
    }
    if (mounted.current) setLoading(false)
  }, [])

  const forceRefresh = useCallback(async () => {
    if (!isTauriApp) {
      await refresh()
      return
    }
    try {
      const next = await refreshTelemetry()
      if (mounted.current) {
        setInfo(next)
        setSource('live')
        setError(null)
      }
    } catch (cause) {
      if (mounted.current) {
        setSource('demo')
        setError(cause instanceof Error ? cause.message : 'Rust bridge unavailable')
      }
    }
  }, [refresh])

  useEffect(() => {
    mounted.current = true
    const kickoff = window.setTimeout(() => void refresh(), 0)
    const timer = window.setInterval(() => void refresh(), intervalMs)
    return () => {
      mounted.current = false
      window.clearTimeout(kickoff)
      window.clearInterval(timer)
    }
  }, [intervalMs, refresh])

  return { info, source, loading, error, refresh: forceRefresh }
}

export function useProcesses() {
  const [processes, setProcesses] = useState<ProcessInfo[]>(demoProcesses)
  const [source, setSource] = useState<'live' | 'demo'>(isTauriApp ? 'live' : 'demo')

  useEffect(() => {
    if (!isTauriApp) return
    let active = true
    const load = () => {
      getTopProcesses(6)
        .then((next) => {
          if (!active) return
          setProcesses(next)
          setSource('live')
        })
        .catch(() => {
          if (active) setSource('demo')
        })
    }
    load()
    const timer = window.setInterval(load, 8000)
    return () => {
      active = false
      window.clearInterval(timer)
    }
  }, [])

  return { processes, source, formatMemory: bytes, formatUptime: uptime }
}
