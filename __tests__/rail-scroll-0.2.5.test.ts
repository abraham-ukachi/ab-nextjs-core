/* 
* @license MIT
* ~~~~~~~~~~~~
* ab-nextjs-core
* ~~~~~~~~~~~~ 
* Copyright (c) 2026 Abraham Ukachi. The abElements Project.
*
* Permission is hereby granted, free of charge, to any person obtaining a copy
* of this software and associated documentation files (the 'Software'), to deal
* in the Software without restriction, including without limitation the rights
* to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
* copies of the Software, and to permit persons to whom the Software is
* furnished to do so, subject to the following conditions: 
*  
* The above copyright notice and this permission notice shall be included in all 
* copies or substantial portions of the Software. 
*
* THE SOFTWARE IS PROVIDED 'AS IS', WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
* IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
* FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
* AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER 
* LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM, 
* OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
* SOFTWARE.
*
* @project: ab-nextjs-core
* @name: Collapsed rail does not scroll or reserve a gutter (0.2.5)
* @file: __tests__/rail-scroll-0.2.5.test.ts
* @type: Vitest
* @authors: Abraham Ukachi <abrahamukachi@gmail.com>
*/

/*
* !!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!
* MOTTO: We'll always do more 😜!!!
* !!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!
*/

// 🧪 vitest
import { describe, expect, it } from 'vitest'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'

// 📁 CSS without comments
const read = (f: string) => readFileSync(join(__dirname, '..', f), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '') // 🧹
// 📐 every rule (selector + body) with the @media block that holds it, in source order
type Rule = { media: string; selector: string; body: string; order: number }
const rules = (css: string): Rule[] => {
  const out: Rule[] = []
  const walk = (text: string, media: string) => {
    let i = 0
    while (i < text.length) {
      const open = text.indexOf('{', i)
      if (open < 0) break
      const head = text.slice(i, open).trim()
      let d = 1, j = open + 1
      for (; j < text.length && d > 0; j++) { if (text[j] === '{') d++; else if (text[j] === '}') d-- }
      const inner = text.slice(open + 1, j - 1)
      if (head.startsWith('@media')) walk(inner, head)
      else out.push({ media, selector: head.replace(/\s+/g, ' '), body: inner.replace(/\s+/g, ' ').trim(), order: out.length })
      i = j
    }
  }
  walk(css, '')
  return out
}
const FILES = ['ab-app-layout/styles.module.css', 'server/ab-app-layout/styles.module.css'] // 🖥️ client + server twins
const RAIL = '.abAppLayout[data-variant="panes"] .abAppLayout__contentWrapper > [data-ab-part="rail"]'

describe('🧷 collapsed rail scrolling (0.2.5)', () => {
  for (const f of FILES) {
    describe(f, () => {
      const all = rules(read(f))
      const railRules = all.filter((r) => r.selector === RAIL && /overflow|scrollbar-gutter/.test(r.body))

      it('stops the collapsed rail scrolling as a whole and drops the stable gutter from 768px', () => {
        const tablet = railRules.filter((r) => r.media === '@media (min-width: 768px)')
        expect(tablet).toHaveLength(1)
        expect(tablet[0].body).toMatch(/overflow:\s*hidden;/)
        expect(tablet[0].body).toMatch(/scrollbar-gutter:\s*auto;/)
        // 🖥️ ≥ 1920px gives the sidebar / rail overflow: hidden auto again; the rail-only rule right after it clips the rail
        const wide = railRules.filter((r) => r.media === '@media (min-width: 1920px)')
        expect(wide).toHaveLength(1)
        expect(wide[0].body).toMatch(/overflow:\s*hidden;/)
      })

      it('comes after every rule that gives the sidebar / rail overflow or a gutter, including ≥ 1920px', () => {
        const earlier = all.filter((r) => r.selector.includes('[data-ab-part="rail"]') && r.selector !== RAIL && /(^|[^-])overflow(-y)?\s*:|scrollbar-gutter/.test(r.body))
        expect(earlier.length).toBeGreaterThanOrEqual(2) // 📜 the tablet rule and the ≥ 1920px rule
        for (const r of earlier) expect(railRules[railRules.length - 1].order).toBeGreaterThan(r.order)
      })

      it('keeps the open sidebar scrolling with a stable gutter', () => {
        const shared = all.filter((r) => r.selector.includes(':is([data-ab-part="sidebar"], [data-ab-part="rail"])') && /scrollbar-gutter:\s*stable/.test(r.body))
        expect(shared.length).toBe(1)
        expect(shared[0].body).toMatch(/overflow:\s*hidden auto;/)
        // 🚫 no rule targets the open sidebar alone to change its overflow or gutter
        const openOnly = all.filter((r) => r.selector.includes('[data-ab-part="sidebar"]') && !r.selector.includes('[data-ab-part="rail"]') && /overflow|scrollbar-gutter/.test(r.body))
        expect(openOnly).toEqual([])
      })
    })
  }
})
