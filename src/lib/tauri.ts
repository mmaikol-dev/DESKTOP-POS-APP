import { invoke } from '@tauri-apps/api/core'
import type { ProcessInfo, TerminalInfo } from '@/lib/types'

export const isTauriApp =
  typeof window !== 'undefined' && '__TAURI_INTERNALS__' in window

/** The single entry point for frontend → Rust communication. */
export function call<T>(command: string, args?: Record<string, unknown>): Promise<T> {
  if (!isTauriApp) {
    return Promise.reject(new Error('Tauri bridge is only available in the desktop shell'))
  }
  return invoke<T>(command, args)
}

export const getTerminalInfo = () => call<TerminalInfo>('terminal_info')
export const refreshTelemetry = () => call<TerminalInfo>('refresh_telemetry')
export const getTopProcesses = (limit = 6) => call<ProcessInfo[]>('top_processes', { limit })
export const openLink = (url: string) => call<void>('open_link', { url })
