import {it,expect} from 'vitest'
import {totals,yearly,table,type Entry} from './business'
const r:Entry={type:'Receipt',party:'=formula',kind:'business-record-v1',owner:'Test',date:'2026-02-01',state:'Active',probability:40,currency:'GBP',amount:2500,reference:'EX1'}
const rows:Entry[]=[r,{...r,type:'Opportunity'},{...r,type:'Purchase'},{...r,type:'Payment',amount:500},{...r,state:'Void'},{...r,currency:'USD'}]
it('keeps open orders, probability and actuals separate',()=>expect(totals(rows,'GBP')).toEqual({pipeline:1000,payable:2500,net:2000,receivable:0}))
it('keeps missing years distinct from zero',()=>expect(yearly(rows,'GBP',2025,3)).toEqual(['','20.00','']))
it('escapes spreadsheet formula prefixes',()=>expect(table(rows)).toContain("'=formula"))
