const test = require('node:test')
const assert = require('node:assert/strict')
const { pathToFileURL } = require('node:url')
const { chromium } = require('playwright-core')

async function open(browser, file, width) {
  const page = await browser.newPage({
    viewport: { width, height: 800 }
  })
  page.setDefaultTimeout(4000)
  const errors = []
  page.on('pageerror', error => errors.push(error.message))
  await page.goto(pathToFileURL(file).href)
  assert.deepEqual(errors, [])
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
  return page
}

test('Process steps stack on small screens', { timeout: 30000 }, async t => {
  const browser = await chromium.launch({ channel: 'chrome' })
  t.after(() => browser.close())

  for (const width of [320, 1280]) {
    const page = await open(browser, 'process.html', width)
    const steps = page.getByRole('listitem')
    assert.equal(await steps.count(), 3)
    const boxes = await steps.evaluateAll(items => items.map(item => item.getBoundingClientRect().toJSON()))
    for (let i = 1; i < boxes.length; i++) {
      const previous = boxes[i - 1]
      const current = boxes[i]
      if (width === 320) assert.ok(current.top >= previous.bottom)
      else {
        assert.equal(current.top, previous.top)
        assert.ok(current.left >= previous.right)
      }
    }
    await page.close()
  }
})
