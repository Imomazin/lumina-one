export const markets=[['GBR','United Kingdom'],['USA','United States'],['DEU','Germany'],['FRA','France'],['NGA','Nigeria'],['ZAF','South Africa'],['IND','India'],['CHN','China'],['ARE','United Arab Emirates'],['JPN','Japan'],['CAN','Canada'],['SGP','Singapore'],['BRA','Brazil'],['KEN','Kenya'],['SAU','Saudi Arabia'],['AUS','Australia'],['GHA','Ghana'],['NLD','Netherlands'],['KOR','South Korea'],['MEX','Mexico']]
export type Point={year:string;value:number}
export type Series={provider:string;country:string;indicator:string;points:Point[];url:string;retrievedAt:string;/** Provider's last update date where it states one (World Bank). */published?:string|null}
export type FX={base:string;date:string;rates:{currency:string;rate:number;date?:string;providers?:unknown[]}[];url:string;retrievedAt:string}
export type Hazard={id:string;place:string;magnitude:number;time:number;url:string;longitude:number;latitude:number;depth:number}
export type Hazards={events:Hazard[];generated:number|null;total:number;url:string;retrievedAt:string}
export type Entity={lei:string;name:string;country:string;city:string;status:string;registration:string;updated:string;url:string}
export type Entities={entities:Entity[];url:string;retrievedAt:string}
export async function request<T>(params:Record<string,string>,signal?:AbortSignal):Promise<T>{
 const res=await fetch('/api/intelligence?'+new URLSearchParams(params).toString(),{signal})
 if(!res.headers.get('content-type')?.includes('application/json'))throw Error('Data connection not available.')
 const body:unknown=await res.json()
 if(!res.ok)throw Error(typeof body==='object'&&body&&'error' in body&&typeof body.error==='string'?body.error:'Data connection unavailable')
 return body as T
}
export const marketName=(code:string)=>markets.find(x=>x[0]===code)?.[1]||code
export const time=(s:string|number)=>new Date(s).toLocaleString(undefined,{dateStyle:'medium',timeStyle:'short'})
export const fmt=(n:number,d=2)=>new Intl.NumberFormat(undefined,{maximumFractionDigits:d,minimumFractionDigits:d}).format(n)
export function download(name:string,body:string,mime='application/json'){const url=URL.createObjectURL(new Blob([body],{type:mime}));const a=document.createElement('a');a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)}
