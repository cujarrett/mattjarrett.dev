import { readingMinutes } from './post-shell'

function prose(html: string): HTMLElement {
  const div = document.createElement('div')
  div.innerHTML = html
  return div
}

describe('readingMinutes', () => {
  it('reads 230 words a minute, rounded up', () => {
    const words = Array(300).fill('word').join(' ')
    expect(readingMinutes(prose(`<p>${words}</p>`))).toBe(2)
  })

  it('adds time to look at each chart but skips the words inside it', () => {
    const words = Array(200).fill('word').join(' ')
    const chart = `<app-chart><p>${words}</p></app-chart>`
    expect(readingMinutes(prose(`<p>${words}</p>${chart}${chart}${chart}`))).toBe(2)
    expect(readingMinutes(prose(`<p>${words}</p>`))).toBe(1)
  })
})
