import { type Page, expect, test } from '@playwright/test'

const STORAGE_KEY = 'toeic-magic:v1'

/** 今の問題の選択肢（4つ） */
function choices(page: Page) {
  return page.getByRole('region', { name: '問題' }).locator('~ div button')
}

async function expectNoHorizontalScroll(page: Page) {
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth > window.innerWidth,
  )
  expect(overflow).toBe(false)
}

test('ホームからバトルを最後まで進めて、結果と学習記録が残る', async ({
  page,
}) => {
  await page.goto('/')
  await expect(
    page.getByRole('heading', { name: '英語と魔法の物語' }),
  ).toBeVisible()
  await expect(page.getByRole('button', { name: '復習（0問）' })).toBeDisabled()

  await page.getByRole('button', { name: 'バトル開始' }).click()
  await expect(page.getByRole('button', { name: /ステージ2/ })).toBeDisabled()
  await page.getByRole('button', { name: /ステージ1/ }).click()
  await expect(page.getByRole('meter', { name: '敵のHP' })).toHaveAttribute(
    'aria-valuenow',
    '5',
  )
  await expectNoHorizontalScroll(page)

  // 正解はわからないので、毎回いちばん上の選択肢を選ぶ。最大10問で必ず決着する
  let wrong = 0
  for (let i = 0; i < 10; i++) {
    await expect(choices(page)).toHaveCount(4)
    await choices(page).first().click()
    const status = page.getByRole('status')
    await expect(status).toBeVisible()
    if ((await status.textContent())?.includes('不正解')) wrong++
    const next = page.getByRole('button', { name: /次へ|結果を見る/ })
    const label = await next.textContent()
    await next.click()
    if (label === '結果を見る') break
  }

  await expect(
    page.getByRole('heading', { name: /勝利！|敗北…|引き分け/ }),
  ).toBeVisible()
  await expect(page.getByText('正答率')).toBeVisible()
  await page.getByRole('button', { name: 'ホームへ' }).click()

  // 間違えた問題の数だけ、復習に出てくる
  await expect(
    page.getByRole('button', { name: `復習（${wrong}問）` }),
  ).toBeVisible()

  // 再読み込みしても学習記録が残る
  await page.reload()
  await page.getByRole('button', { name: '学習記録' }).click()
  await expect(page.getByText(`${wrong}問`, { exact: true })).toBeVisible()
  await expectNoHorizontalScroll(page)
})

test('間違えた問題が復習に出て、正解すると一覧から外れる', async ({ page }) => {
  // w-0001（postpone → 延期する）を1回間違えた記録を入れておく
  await page.addInitScript((key) => {
    if (sessionStorage.getItem('seeded')) return
    sessionStorage.setItem('seeded', '1')
    localStorage.setItem(
      key,
      JSON.stringify({
        version: 1,
        answers: [
          { questionId: 'w-0001', correct: false, at: '2026-12-30T00:00:00Z' },
        ],
        wrongIds: ['w-0001'],
      }),
    )
  }, STORAGE_KEY)
  await page.goto('/')

  await page.getByRole('button', { name: '復習（1問）' }).click()
  await expect(page.getByText('復習モード ・ 1 / 1 問目')).toBeVisible()
  await expect(page.getByText('postpone')).toBeVisible()

  await page.getByRole('button', { name: '延期する' }).click()
  await expect(page.getByRole('status')).toContainText('正解')
  await page.getByRole('button', { name: '結果を見る' }).click()
  await expect(page.getByRole('heading', { name: '勝利！' })).toBeVisible()

  await page.getByRole('button', { name: 'ホームへ' }).click()
  await expect(page.getByRole('button', { name: '復習（0問）' })).toBeDisabled()
})

test('学習記録は、確認したあとに消せる', async ({ page }) => {
  await page.addInitScript((key) => {
    if (sessionStorage.getItem('seeded')) return
    sessionStorage.setItem('seeded', '1')
    localStorage.setItem(
      key,
      JSON.stringify({
        version: 1,
        answers: [
          { questionId: 'g-0001', correct: true, at: '2026-12-30T00:00:00Z' },
        ],
        wrongIds: [],
      }),
    )
  }, STORAGE_KEY)
  await page.goto('/')
  await page.getByRole('button', { name: '学習記録' }).click()
  const grammar = page.getByRole('region', { name: '文法' })
  await expect(grammar.getByText('100%')).toBeVisible()

  await page.getByRole('button', { name: '記録を消す' }).click()
  await page.getByRole('button', { name: '消す', exact: true }).click()
  await expect(grammar.getByText('—')).toBeVisible()

  await page.reload()
  await page.getByRole('button', { name: '学習記録' }).click()
  await expect(
    page.getByRole('region', { name: '文法' }).getByText('—'),
  ).toBeVisible()
})
