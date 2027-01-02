import {it,expect,vi,afterEach} from 'vitest'
import handler from '../api/intelligence.js'

afterEach(()=>vi.unstubAllGlobals())
const request = {method:'GET',query:{provider:'worldbank',country:'NGA',indicator:'NY.GDP.MKTP.KD.ZG'}}
function response(){
  return {setHeader:vi.fn(),status:vi.fn().mockReturnThis(),json:vi.fn()}
}
it('recovers from a temporary failure without changing provider, country or indicator',async()=>{
  const fetcher=vi.fn().mockRejectedValueOnce(Error('temporary')).mockResolvedValueOnce({
    ok:true,json:()=>Promise.resolve([{},[{date:'2024',value:0},{date:'2025',value:null}]])
  })
  vi.stubGlobal('fetch',fetcher)
  const res=response()
  await handler(request,res)
  expect(res.status).toHaveBeenCalledWith(200)
  expect(fetcher).toHaveBeenCalledTimes(2)
  expect(res.json).toHaveBeenCalledWith(expect.objectContaining({
    points:[{year:'2024',value:0}],url:'https://api.worldbank.org/v2/country/NGA/indicator/NY.GDP.MKTP.KD.ZG?format=json&per_page=70'
  }))
})
it('does not invent an observation or cache a failed response',async()=>{
  const fetcher=vi.fn().mockResolvedValue({ok:true,json:()=>Promise.resolve([{},[]])})
  vi.stubGlobal('fetch',fetcher)
  const res=response()
  await handler(request,res)
  expect(fetcher).toHaveBeenCalledTimes(2)
  expect(res.status).toHaveBeenCalledWith(502)
  expect(res.setHeader).toHaveBeenCalledWith('Cache-Control','no-store')
})
