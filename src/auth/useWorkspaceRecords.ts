import { useCallback, useEffect, useRef, useState } from 'react'
import { supabase } from './AuthContext'
import { useOrganisation } from './OrganisationContext'

export interface WorkspaceRecord { id: string; revision?: number }
export interface WorkspaceAdapter<T extends WorkspaceRecord> {
  table: 'lumina_dossiers' | 'lumina_actions' | 'lumina_scenarios'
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
  const {accountId, organisationId, scope, canWrite, ready: orgReady} = useOrganisation()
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
        const query = supabase.from(adapter.table).select('*')
        const { data, error } = await (organisationId ? query.eq('organisation_id',organisationId) : query.eq('owner_id',accountId).is('organisation_id',null)).order('created_at').returns<Record<string,unknown>[]>()
        if (error) throw error
        const decoded:T[]=[];let invalid=0
        for(const row of data??[]){try{decoded.push(adapter.decode(row))}catch{invalid++}}
        records=decoded
        if(invalid&&token===request.current&&currentScope.current===scope)setError(invalid+' malformed records were excluded. Contact the workspace administrator.')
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
  }, [accountId, organisationId, scope, adapter])

  useEffect(() => {
    if(orgReady) void refresh()
    const tokenRef=request;return ()=>{tokenRef.current++}
  }, [refresh,orgReady])

  const records = snapshot.scope === scope ? snapshot.records : []
  const ready = orgReady && readyScope === scope
  const loading = loadingScope === scope || snapshot.scope !== scope && !error

  const save = async (record: T): Promise<boolean> => {
    if (!ready || !canWrite || busyRef.current) return false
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
          const query = supabase.from(adapter.table).update({ ...values, revision: revision + 1 }).eq('id',record.id).eq('revision',revision)
          const { data, error } = await (organisationId ? query.eq('organisation_id',organisationId) : query.eq('owner_id',accountId).is('organisation_id',null)).select('*').maybeSingle<Record<string,unknown>>()
          if (error) throw error
          if (!data) throw new Error('This record was updated elsewhere. Refresh before editing.')
          stored = adapter.decode(data)
        } else {
          const { data, error } = await supabase.from(adapter.table)
            .insert({ ...values, id: record.id, owner_id: accountId, organisation_id:organisationId }).select('*').single<Record<string,unknown>>()
          if (error) throw error
          stored = adapter.decode(data)
        }
      } else {
        // Read guest storage at save time: the rendered list can be stale when several saves run in sequence
        const current = readLocal(adapter)
        const next = current.some(item => item.id === record.id)
          ? current.map(item => item.id === record.id ? record : item) : [...current, record]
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
  return { records, ready, loading, busy, error, setError, save, refresh, accountId, cloud: Boolean(accountId), organisationId, canWrite }
}
