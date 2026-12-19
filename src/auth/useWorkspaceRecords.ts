import { useCallback, useEffect, useRef, useState } from 'react'
import { supabase, useAuth } from './AuthContext'

export interface WorkspaceRecord { id: string; revision?: number }
export interface WorkspaceAdapter<T extends WorkspaceRecord> {
  table: 'lumina_dossiers' | 'lumina_actions'
  localKey: string
  decode: (row: Record<string, unknown>) => T
  encode: (record: T) => Record<string, unknown>
  validate: (value: unknown) => value is T
}

function readLocal<T extends WorkspaceRecord>(adapter: WorkspaceAdapter<T>): T[] {
  try {
    const records: unknown = JSON.parse(localStorage.getItem(adapter.localKey) || '[]')
    return Array.isArray(records) ? records.filter(adapter.validate) : []
  } catch { return [] }
}

export function useWorkspaceRecords<T extends WorkspaceRecord>(adapter: WorkspaceAdapter<T>) {
  const { user, session } = useAuth()
  const accountId = user && session && user.id !== 'demo-user' ? user.id : null
  const scope = accountId || 'demo'
  const [snapshot, setSnapshot] = useState<{ scope: string; records: T[] }>({ scope: '', records: [] })
  const [loadingScope, setLoadingScope] = useState(scope)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [readyScope, setReadyScope] = useState('')
  const busyRef = useRef(false)
  const request = useRef(0)
  const currentScope = useRef(scope)
  currentScope.current = scope

  const refresh = useCallback(async () => {
    const token = ++request.current
    setLoadingScope(scope)
    setReadyScope('')
    setError('')
    try {
      let records: T[]
      if (accountId) {
        const { data, error } = await supabase.from(adapter.table).select('*').eq('owner_id', accountId).order('created_at')
        if (error) throw error
        records = (data ?? []).map(row => adapter.decode(row))
      } else records = readLocal(adapter)
      if (token === request.current && currentScope.current === scope) {
        setSnapshot({ scope, records })
        setReadyScope(scope)
      }
    } catch {
      if (token === request.current && currentScope.current === scope) setError('Could not load records. Please retry.')
    } finally {
      if (token === request.current && currentScope.current === scope) setLoadingScope('')
    }
  }, [accountId, scope, adapter])

  useEffect(() => {
    void refresh()
    return () => { request.current++ }
  }, [refresh])

  const records = snapshot.scope === scope ? snapshot.records : []
  const ready = readyScope === scope
  const loading = loadingScope === scope || snapshot.scope !== scope && !error

  const save = async (record: T): Promise<boolean> => {
    if (!ready || busyRef.current) return false
    busyRef.current = true
    setBusy(true)
    setError('')
    try {
      let stored = record
      if (accountId) {
        const values = adapter.encode(record)
        const previous = records.find(item => item.id === record.id)
        if (previous) {
          const revision = previous.revision
          if (!revision) throw new Error('Missing database revision.')
          const { data, error } = await supabase.from(adapter.table)
            .update({ ...values, revision: revision + 1 })
            .eq('id', record.id).eq('owner_id', accountId).eq('revision', revision).select('*').maybeSingle()
          if (error) throw error
          if (!data) throw new Error('This record was updated elsewhere. Refresh before editing.')
          stored = adapter.decode(data)
        } else {
          const { data, error } = await supabase.from(adapter.table)
            .insert({ ...values, id: record.id, owner_id: accountId }).select('*').single()
          if (error) throw error
          stored = adapter.decode(data)
        }
      } else {
        const next = records.some(item => item.id === record.id)
          ? records.map(item => item.id === record.id ? record : item) : [...records, record]
        localStorage.setItem(adapter.localKey, JSON.stringify(next))
      }
      if (currentScope.current !== scope) return false
      setSnapshot(previous => ({
        scope,
        records: previous.records.some(item => item.id === stored.id)
          ? previous.records.map(item => item.id === stored.id ? stored : item)
          : [...previous.records, stored],
      }))
      return true
    } catch (e) {
      if (currentScope.current === scope) setError(e instanceof Error ? e.message : 'Unable to save. Please retry.')
      return false
    } finally {
      busyRef.current = false
      setBusy(false)
    }
  }
  return { records, ready, loading, busy, error, setError, save, refresh, accountId, cloud: Boolean(accountId) }
}
