import {Buffer} from 'node:buffer'
const markets = new Set(['GBR','USA','DEU','FRA','NGA','ZAF','IND','CHN','ARE','JPN','CAN','SGP','BRA','KEN','SAU','AUS','GHA','NLD','KOR','MEX'])
const indicators = new Set(['NY.GDP.MKTP.KD.ZG','FP.CPI.TOTL.ZG','SL.UEM.TOTL.ZS','NE.TRD.GNFS.ZS','BX.KLT.DINV.WD.GD.ZS','PV.EST','RQ.EST','RL.EST'])
const bases = new Set(['GBP','EUR','USD','JPY','CHF','CAD','AUD','NGN','AED','GHS','ZAR','INR','SGD','CNY','SAR','KES'])
const imf = new Set(['NGDP_RPCH','PCPIPCH','LUR'])
async function get(url, timeout=12000) { const r = await fetch(url, { headers: {Accept:'application/json'}, signal:AbortSignal.timeout(timeout) }); if(!r.ok) throw Error('Upstream HTTP '+r.status); return r.json() }
export default async function handler(req,res){
  res.setHeader('Content-Type','application/json; charset=utf-8')
  res.setHeader('X-Content-Type-Options','nosniff')
  if(req.method!=='GET')return res.status(405).json({error:'GET only'})
  const q=req.query || {}; const provider=String(q.provider||'')
  const retrievedAt=new Date().toISOString()
  try {
    if(provider==='tenders'||provider==='contracts'){
      const from=new Date(Date.now()-7*86400000).toISOString().slice(0,10)+'T00:00:00'
      const url=provider==='tenders'?'https://www.find-tender.service.gov.uk/api/1.0/ocdsReleasePackages?stages=tender&limit=50&updatedFrom='+from:'https://www.contractsfinder.service.gov.uk/Published/Notices/OCDS/Search?stages=tender&size=50&publishedFrom='+from
      const response=await fetch(url,{headers:{Accept:'application/json'},signal:AbortSignal.timeout(16000)})
      if(!response.ok)throw Error('UK notices HTTP '+response.status)
      const d=await response.json()
      const releases=d.releases||d.releasePackage?.releases||[]
      const entries=releases.filter(r=>r.tender?.title&&r.id&&(provider==='contracts'||r.tag?.includes('tender')||r.tender.status==='active')).slice(0,60).map(r=>{
        const t=r.tender,deadline=t.tenderPeriod?.endDate||null
        return {title:t.title,date:r.date?.slice(0,10),ref:r.id,buyer:r.buyer?.name||r.parties?.find(x=>x.roles?.includes('buyer'))?.name||'',deadline,status:t.status,amount:t.value?.amount??null,currency:t.value?.currency||'',ocid:r.ocid,notice:t.documents?.find(x=>/^https:\/\/www\.(find-tender|contractsfinder)\.service\.gov\.uk\//.test(x.url))?.url||(provider==='tenders'&&/^\d{6}-\d{4}$/.test(r.id)?'https://www.find-tender.service.gov.uk/Notice/'+r.id:'')}
      })
      if(!entries.length)throw Error('No tender records returned in '+releases.length+' releases')
      res.setHeader('Cache-Control','public, s-maxage=900')
      return res.status(200).json({provider,url,retrievedAt,entries})
    }
    if(provider==='events'){
      const index='https://data.gdeltproject.org/gdeltv2/lastupdate.txt'
      const listing=await fetch(index,{signal:AbortSignal.timeout(9000)})
      if(!listing.ok)throw Error('Publisher HTTP '+listing.status)
      let file=(await listing.text()).match(/gdeltv2\/(\d{14}\.export\.CSV\.zip)/)?.[1]
      if(!file)throw Error('No GDELT event release')
      const latest=Date.UTC(+file.slice(0,4),+file.slice(4,6)-1,+file.slice(6,8),+file.slice(8,10),+file.slice(10,12))
      let url='https://data.gdeltproject.org/gdeltv2/'+file
      const signal=AbortSignal.timeout(18000)
      let archive=await fetch(url,{signal})
      for(const lag of [15,30,45]){
        if(archive.status!==404)break
        file=new Date(latest-lag*60000).toISOString().slice(0,19).replace(/\D/g,'')+'.export.CSV.zip'
        url='https://data.gdeltproject.org/gdeltv2/'+file
        archive=await fetch(url,{signal})
      }
      if(!archive.ok||Number(archive.headers.get('content-length'))>5000000)throw Error('Archive HTTP '+archive.status+' · '+file)
      const buf=Buffer.from(await archive.arrayBuffer())
      if(buf.length>5000000||buf.readUInt32LE(0)!==0x04034b50||buf.readUInt16LE(8)!==8)throw Error('Unsupported release format')
      const {inflateRawSync}=await import('node:zlib')
      const bytes=inflateRawSync(buf.subarray(30+buf.readUInt16LE(26)+buf.readUInt16LE(28)),{maxOutputLength:24000000})
      const counts=new Map()
      for(const row of bytes.toString('utf8').split('\n')){
        const fields=row.split('\t'),country=fields[53],group=fields[29]
        if(fields.length<61||!/^[A-Z]{2}$/.test(country)||!['1','2','3','4'].includes(group))continue
        const n=counts.get(country)||[0,0,0,0];n[Number(group)-1]++;counts.set(country,n)
      }
      const entries=[...counts].map(([country,n])=>({title:'Location code '+country,date:file.slice(0,8)+' '+file.slice(8,10)+':'+file.slice(10,12)+' UTC',ref:'Cooperation '+(n[0]+n[1])+' · conflict '+(n[2]+n[3]),total:n.reduce((a,b)=>a+b,0)})).sort((a,b)=>b.total-a.total).slice(0,30)
      if(!entries.length)throw Error('No coded events returned')
      res.setHeader('Cache-Control','public, s-maxage=900')
      return res.status(200).json({provider,url,retrievedAt,entries,release:file.slice(0,14)})
    }
    if(provider==='ecb'){
      const url='https://www.ecb.europa.eu/stats/eurofxref/eurofxref-daily.xml'
      const response=await fetch(url,{signal:AbortSignal.timeout(12000)})
      if(!response.ok)throw Error('ECB HTTP '+response.status)
      const xml=await response.text(),date=xml.match(/time=['"](\d{4}-\d{2}-\d{2})['"]/)?.[1]
      const entries=Array.from(xml.matchAll(/currency=['"]([A-Z]{3})['"]\s+rate=['"]([\d.]+)['"]/g),m=>({title:'EUR / '+m[1],date,ref:m[2]})).filter(x=>Number(x.ref)>0)
      if(!date||!entries.length)throw Error('No ECB observations')
      res.setHeader('Cache-Control','public, s-maxage=3600')
      return res.status(200).json({provider,url,retrievedAt,entries})
    }
    if(['bls','datacite','fred','oecd','ons','openalex','semantic','gdelt'].includes(provider)){
      const term=String(q.name||'').trim()
      const research=['datacite','openalex','semantic','gdelt'].includes(provider)
      if(research&&(term.length<3||term.length>80||!/[a-zA-Z]/.test(term)))return res.status(400).json({error:'Enter a public search term of 3 to 80 characters.'})
      const query=encodeURIComponent(term)
      const url={
       bls:'https://api.bls.gov/publicAPI/v1/timeseries/data/LNS14000000',
       datacite:'https://api.datacite.org/dois?query='+query+'&page%5Bsize%5D=12',
       ons:'https://www.ons.gov.uk/economy/inflationandpriceindices/timeseries/d7g7/mm23/data',
       fred:'https://fred.stlouisfed.org/graph/fredgraph.csv?id=UNRATE',
       oecd:'https://sdmx.oecd.org/public/rest/data/OECD.SDD.TPS,DSD_LFS@DF_IALFS_UNE_M,1.0/GBR..._Z.Y._T.Y_GE15..M?startPeriod=2024-01&format=csvfile',
       openalex:'https://api.openalex.org/works?search='+query+'&per_page=12&select=id,title,publication_year,doi',
       semantic:'https://api.semanticscholar.org/graph/v1/paper/search/bulk?query='+query+'&fields=title,year,url',
       gdelt:'https://api.gdeltproject.org/api/v2/doc/doc?query='+query+'&mode=artlist&maxrecords=15&format=json&timespan=7d'
      }[provider]
      const csv=['fred','oecd'].includes(provider)
      const resp=await fetch(url,{headers:{Accept:provider==='oecd'?'application/vnd.sdmx.data+csv;version=2.0.0':csv?'*/*':'application/json','User-Agent':'Lumina ONE (https://lumina.ambidexters.com)'},signal:AbortSignal.timeout(16000)})
      if(!resp.ok)return res.status(502).json({error:'Publisher HTTP '+resp.status+(resp.status===429?' · rate limited':resp.status===403?' · access denied':' · source unavailable')})
      let entries=[]
      if(csv){
       const lines=(await resp.text()).trim().split(/\r?\n/).map(l=>l.split(/,(?=(?:[^"]*"[^"]*")*[^"]*$)/).map(x=>x.replaceAll('"','')))
       const cols=lines.shift()
       const t=provider==='fred'?0:cols.indexOf('TIME_PERIOD'),v=cols.indexOf(provider==='fred'?'UNRATE':'OBS_VALUE')
       entries=lines.filter(r=>/^\d{4}-\d{2}/.test(r[t])&&r[v]?.trim()&&Number.isFinite(Number(r[v]))).map(r=>({title:provider==='fred'?'US unemployment rate':'UK unemployment rate, age 15+',date:r[t],ref:r[v]+'%'})).sort((a,b)=>b.date.localeCompare(a.date)).slice(0,24)
      }else{
       const d=await resp.json()
       if(provider==='bls')entries=(d.Results?.series?.[0]?.data||[]).filter(x=>/^M(0[1-9]|1[0-2])$/.test(x.period)&&Number.isFinite(Number(x.value))).slice(0,24).map(x=>({title:'US unemployment rate',date:x.year+'-'+x.period.slice(1),ref:x.value+'%'}))
       if(provider==='datacite')entries=(d.data||[]).map(x=>({title:x.attributes?.titles?.[0]?.title,date:x.attributes?.publicationYear,ref:'https://doi.org/'+x.id}))
       if(provider==='ons')entries=(d.months||[]).filter(x=>x.date&&String(x.value).trim()&&Number.isFinite(Number(x.value))).slice(-24).reverse().map(x=>({title:'UK CPI annual change',date:x.date,ref:x.value+'%'}))
       if(provider==='openalex')entries=(d.results||[]).map(x=>({title:x.title,date:x.publication_year,ref:x.doi||x.id}))
       if(provider==='semantic')entries=(d.data||[]).slice(0,12).map(x=>({title:x.title,date:x.year,ref:x.url}))
       if(provider==='gdelt')entries=(d.articles||[]).map(x=>({title:x.title,date:x.seendate,ref:x.url}))
      }
      entries=entries.filter(x=>x.title&&x.ref)
      if(!entries.length)return res.status(404).json({error:'No matching records from this publisher.'})
      res.setHeader('Cache-Control','public, s-maxage=3600')
      return res.status(200).json({provider,url,retrievedAt,entries})
    }
    if(['crossref','edgar','epmc'].includes(provider)){
      const term=String(q.name||'').trim()
      if(term.length<2||term.length>80||provider==='edgar'&&!/^[0-9]{2,10}$/.test(term))return res.status(400).json({error:'Enter a public search term or a valid numeric CIK.'})
      const url=provider==='edgar'?'https://data.sec.gov/submissions/CIK'+term.padStart(10,'0')+'.json':provider==='epmc'?'https://www.ebi.ac.uk/europepmc/webservices/rest/search?format=json&pageSize=12&query='+encodeURIComponent(term):'https://api.crossref.org/works?rows=12&query.bibliographic='+encodeURIComponent(term)
      const response=await fetch(url,{signal:AbortSignal.timeout(13000),headers:{Accept:'application/json','User-Agent':'Lumina ONE Ambidexters (info@ambidexters.com)'}})
      if(!response.ok)throw Error('Publisher HTTP '+response.status)
      const d=await response.json()
      const recent=d.filings?.recent
      const entries=provider==='edgar'?recent?.accessionNumber?.slice(0,20).map((ref,i)=>({title:d.name+' · '+recent.form[i],date:recent.filingDate[i],ref})):provider==='crossref'?d.message?.items?.filter(x=>x.title?.[0]&&x.DOI).map(x=>({title:x.title[0],date:x.published?.['date-parts']?.[0]?.join('-')||'',ref:x.DOI})):d.resultList?.result?.filter(x=>x.title&&x.id).map(x=>({title:x.title,date:x.pubYear||'',ref:x.doi||x.source+' '+x.id}))
      if(!entries?.length) return res.status(404).json({error:'No matching records. Check your search or identifier.'})
      res.setHeader('Cache-Control','public, s-maxage=3600')
      return res.status(200).json({provider,url,retrievedAt,entries,term})
    }
    if(provider==='worldbank'||provider==='imf') {
      const country=String(q.country||''), indicator=String(q.indicator||'')
      if(!markets.has(country)||!(provider==='worldbank'?indicators:imf).has(indicator))return res.status(400).json({error:'Unsupported country or indicator'})
      let url=provider==='worldbank'?'https://api.worldbank.org/v2/country/'+country+'/indicator/'+indicator+'?format=json&per_page=35':'https://www.imf.org/external/datamapper/api/v1/'+indicator+'/'+country
      let d
      if(provider==='worldbank'){
        try {
          d=await get(url,6000)
          if(!Array.isArray(d?.[1])||!d[1].some(row=>Number.isFinite(row?.value)))throw Error('Missing observations')
        } catch {
          // Keep the same country, series and publisher. Request a longer history on retry.
          url=url.replace('per_page=35','per_page=70')
          d=await get(url,6000)
        }
      } else d=await get(url)
      const rows=provider==='worldbank'&&Array.isArray(d[1])?d[1].map(x=>({year:String(x.date),value:x.value})):provider==='imf'&&d.values?.[indicator]?.[country]?Object.entries(d.values[indicator][country]).map(([year,value])=>({year,value})):[]
      const points=rows.filter(x=>/^[0-9]{4}$/.test(x.year)&&typeof x.value==='number'&&Number.isFinite(x.value)).sort((a,b)=>a.year.localeCompare(b.year)).slice(-35)
      if(!points.length)throw Error('No observations returned')
      res.setHeader('Cache-Control','public, s-maxage=86400, stale-while-revalidate=3600')
      return res.status(200).json({provider,country,indicator,points,url,retrievedAt,published:provider==='worldbank'&&typeof d[0]?.lastupdated==='string'?d[0].lastupdated:null})
    }
    if(provider==='fx') {
      const base=String(q.base||'GBP')
      if(!bases.has(base))return res.status(400).json({error:'Unsupported currency'})
      const url='https://api.frankfurter.dev/v2/rates?base='+base+'&quotes=GBP,EUR,USD,JPY,CHF,CAD,AUD,NGN,AED,GHS,ZAR,INR,SGD,CNY,SAR,KES,BRL,EGP,NOK,SEK,MXN&expand=providers'
      const d=await get(url)
      if(!Array.isArray(d))throw Error('Unexpected exchange rate response')
      const rates=d.filter(r=>r.base===base&&/^[A-Z]{3}$/.test(r.quote)&&typeof r.rate==='number'&&Number.isFinite(r.rate)&&r.rate>0).map(r=>({currency:r.quote,rate:r.rate,date:r.date,providers:r.providers||[]}))
      if(!rates.length)throw Error('No rates returned')
      const dates=rates.map(r=>r.date).filter(Boolean).sort()
      const date=dates[dates.length-1]
      res.setHeader('Cache-Control','public, s-maxage=3600, stale-while-revalidate=600')
      return res.status(200).json({provider,base,date,rates,url,retrievedAt})
    }
    if(provider==='hazards'){
      const url='https://earthquake.usgs.gov/earthquakes/feed/v1.0/summary/4.5_week.geojson';const d=await get(url)
      if(!Array.isArray(d.features))throw Error('Unexpected hazard response')
      const events=d.features.filter(x=>x.geometry?.coordinates?.length>=2&&typeof x.properties?.mag==='number').map(x=>({id:x.id,place:x.properties.place||'Location not named',magnitude:x.properties.mag,time:x.properties.time,url:x.properties.url,longitude:x.geometry.coordinates[0],latitude:x.geometry.coordinates[1],depth:x.geometry.coordinates[2]})).sort((a,b)=>b.time-a.time).slice(0,200)
      res.setHeader('Cache-Control','public, s-maxage=300, stale-while-revalidate=300')
      return res.status(200).json({provider,events,generated:d.metadata?.generated||null,total:d.metadata?.count??events.length,url,retrievedAt})
    }
    if(provider==='entities'){
      const name=String(q.name||'').trim()
      if(name.length<3||name.length>80)return res.status(400).json({error:'Search for a legal entity using 3–80 characters'})
      const url='https://api.gleif.org/api/v1/lei-records?'+new URLSearchParams({'filter[entity.legalName]':name,'page[size]':'12'})
      const d=await get(url)
      if(!Array.isArray(d.data))throw Error('Unexpected legal entity response')
      const entities=d.data.map(x=>({lei:x.id,name:x.attributes?.entity?.legalName?.name||x.id,country:x.attributes?.entity?.legalAddress?.country||'',city:x.attributes?.entity?.legalAddress?.city||'',status:x.attributes?.entity?.status||'',registration:x.attributes?.registration?.status||'',updated:x.attributes?.registration?.lastUpdateDate||'',url:'https://search.gleif.org/#/record/'+encodeURIComponent(x.id)}))
      res.setHeader('Cache-Control','public, s-maxage=3600, stale-while-revalidate=600')
      return res.status(200).json({provider,entities,url,retrievedAt})
    }
    if(provider==='eurostat'){
      const geo=String(q.geo||'DE');if(!['DE','FR','IT','ES','NL','IE','PL','EU27_2020'].includes(geo))return res.status(400).json({error:'Unsupported Eurostat market'})
      const url='https://ec.europa.eu/eurostat/api/dissemination/statistics/1.0/data/une_rt_m?lang=en&freq=M&s_adj=SA&age=TOTAL&unit=PC_ACT&sex=T&geo='+geo+'&lastTimePeriod=24'
      const d=await get(url);const ix=d.id?.indexOf('time');const index=d.dimension?.time?.category?.index
      if(ix<0||!Array.isArray(d.size)||!index||d.size.some((n,i)=>i!==ix&&n!==1))throw Error('Unexpected Eurostat dimensions: '+JSON.stringify({id:d.id,size:d.size,label:d.label,warning:d.warning,error:d.error}).slice(0,500))
      const points=Object.entries(index).map(([period,pos])=>({period,value:d.value?.[String(pos)],status:d.status?.[String(pos)]||''})).filter(p=>typeof p.value==='number'&&Number.isFinite(p.value)).sort((a,b)=>a.period.localeCompare(b.period))
      if(!points.length)throw Error('No observations returned')
      res.setHeader('Cache-Control','public, s-maxage=21600, stale-while-revalidate=1800')
      return res.status(200).json({provider,geo,indicator:'Seasonally adjusted unemployment, total age category (% active population)',points,url,retrievedAt,updated:d.updated||null})
    }
    if(provider==='cisa'){
      const primary='https://www.cisa.gov/sites/default/files/feeds/known_exploited_vulnerabilities.json'
      const mirror='https://raw.githubusercontent.com/cisagov/kev-data/develop/known_exploited_vulnerabilities.json'
      let url=primary,d;try{d=await get(primary)}catch{url=mirror;d=await get(mirror)}
      if(!Array.isArray(d.vulnerabilities))throw Error('Unexpected CISA catalogue response')
      const entries=d.vulnerabilities.filter(v=>/^CVE-\d{4}-\d+$/.test(v.cveID)&&typeof v.dateAdded==='string').sort((a,b)=>b.dateAdded.localeCompare(a.dateAdded)).slice(0,50).map(v=>({cve:v.cveID,vendor:v.vendorProject,product:v.product,dateAdded:v.dateAdded,dueDate:v.dueDate,requiredAction:v.requiredAction,ransomware:v.knownRansomwareCampaignUse}))
      if(!entries.length)throw Error('No catalogue entries returned')
      res.setHeader('Cache-Control','public, s-maxage=3600, stale-while-revalidate=600')
      return res.status(200).json({provider,entries,total:d.count,version:d.catalogVersion,updated:d.dateReleased,url,retrievedAt})
    }
    return res.status(400).json({error:'Unsupported provider'})
  } catch(e) {res.setHeader('Cache-Control','no-store');return res.status(502).json({error:'The source did not return usable data. Try again later.',provider,detail:e instanceof Error?e.message:'Source unavailable'})}
}
