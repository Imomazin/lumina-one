// @vitest-environment jsdom
import {it,expect} from 'vitest'
import {render,fireEvent,screen} from '@testing-library/react'
import SeriesReview from './SeriesReview'

it('includes the threshold itself and respects the selected direction',()=>{
 render(<SeriesReview id="fred" rows={[{date:'2026-02',ref:'4%'},{date:'2026-01',ref:'3%'}]}/>)
 fireEvent.change(screen.getByLabelText('Threshold (%)'),{target:{value:'4'}})
 expect(screen.getByRole('status').textContent).toContain('1 matching period · 2026-02')
 fireEvent.change(screen.getByRole('combobox'),{target:{value:'below'}})
 expect(screen.getByRole('status').textContent).toContain('2 matching periods · 2026-01, 2026-02')
})
