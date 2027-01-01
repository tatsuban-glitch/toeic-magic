import {
  cleanup,
  fireEvent,
  render,
  screen,
  within,
} from '@testing-library/react'
import { beforeEach, describe, expect, it } from 'vitest'
import App from './App'
import { STAGES } from './domain/stages.ts'
import { STORAGE_KEY } from './storage/record.ts'
import { makeGrammar, makeWord, seededRandom } from './test/factories.ts'

const range = (n: number) => Array.from({ length: n }, (_, i) => i + 1)
// テスト用の問題は、正解の選択肢が「正解」または「right」で始まる。
// 500点レベルは単語1〜8・文法1〜4。ほかのレベルは番号を100ずつずらす（600点は101〜）
const LEVELS = [500, 600, 700, 800]
const questions = LEVELS.flatMap((level, i) => [
  ...range(8).map((n) => makeWord(i * 100 + n, level)),
  ...range(4).map((n) => makeGrammar(i * 100 + n, level)),
])

/** いま出ている問題の番号（word123 → 123、Sentence 123 → 123） */
function currentQuestionNo(): number {
  const text = screen.getByRole('region', { name: '問題' }).textContent ?? ''
  return Number(/(?:word|Sentence )(\d+)/.exec(text)?.[1])
}

function renderApp() {
  render(<App questions={questions} random={seededRandom(1)} />)
}

/** 画面を閉じて開き直す（ブラウザの再読み込みの代わり） */
function cleanupAndRender() {
  cleanup()
  renderApp()
}

function choiceButtons() {
  return screen
    .getAllByRole('button')
    .filter((b) => !['次へ', '結果を見る'].includes(b.textContent ?? ''))
}

function answerCorrectly() {
  const button = choiceButtons().find((b) =>
    /^(正解|right)/.test(b.textContent ?? ''),
  )
  fireEvent.click(button!)
}

function answerWrongly() {
  const button = choiceButtons().find((b) =>
    /^(誤り|wrong)/.test(b.textContent ?? ''),
  )
  fireEvent.click(button!)
}

/** ホームから「バトル開始」→ ステージ1 を選ぶ */
function startStage1() {
  fireEvent.click(screen.getByRole('button', { name: 'バトル開始' }))
  fireEvent.click(screen.getByRole('button', { name: /ステージ1/ }))
}

function proceed() {
  fireEvent.click(screen.getByRole('button', { name: /次へ|結果を見る/ }))
}

describe('App', () => {
  beforeEach(() => {
    localStorage.clear()
  })

  it('ホームにタイトルとバトル開始ボタンを表示する', () => {
    renderApp()
    expect(
      screen.getByRole('heading', { name: '英語と魔法の物語' }),
    ).toBeInTheDocument()
    expect(
      screen.getByRole('button', { name: 'バトル開始' }),
    ).toBeInTheDocument()
  })

  it('バトルを始めると、HPと1問目の4択を表示する', () => {
    renderApp()
    startStage1()
    expect(screen.getByRole('meter', { name: '敵のHP' })).toHaveAttribute(
      'aria-valuenow',
      '5',
    )
    expect(screen.getByRole('meter', { name: '自分のHP' })).toHaveAttribute(
      'aria-valuenow',
      '4',
    )
    expect(screen.getByText('1 / 10 問目')).toBeInTheDocument()
    expect(choiceButtons()).toHaveLength(4)
  })

  it('正解すると解説が出て、敵のHPが減る', () => {
    renderApp()
    startStage1()
    answerCorrectly()
    expect(screen.getByRole('status')).toHaveTextContent('正解')
    expect(screen.getByText(/正しい答え/)).toBeInTheDocument()
    expect(screen.getByRole('meter', { name: '敵のHP' })).toHaveAttribute(
      'aria-valuenow',
      '4',
    )
    proceed()
    expect(screen.getByText('2 / 10 問目')).toBeInTheDocument()
  })

  it('不正解だと自分のHPが減る', () => {
    renderApp()
    startStage1()
    answerWrongly()
    expect(screen.getByRole('status')).toHaveTextContent('不正解')
    expect(screen.getByRole('meter', { name: '自分のHP' })).toHaveAttribute(
      'aria-valuenow',
      '3',
    )
  })

  it('続けて正解するとコンボで攻撃が強くなり、ステージ1は4問で勝利する。もう一度を選べる', () => {
    renderApp()
    startStage1()
    answerCorrectly()
    proceed()
    answerCorrectly()
    expect(screen.getByText('2コンボ')).toBeInTheDocument()
    proceed()
    answerCorrectly()
    expect(screen.getByRole('status')).toHaveTextContent(
      '正解！ 3コンボで2ダメージ',
    )
    expect(screen.getByText('3コンボ！ 攻撃力アップ')).toBeInTheDocument()
    proceed()
    // ステージ1の敵はHP5。ダメージ 1, 1, 2, 2 で4問目に倒す
    answerCorrectly()
    proceed()
    expect(screen.getByRole('heading', { name: '勝利！' })).toBeInTheDocument()
    expect(screen.getByText('4 / 4')).toBeInTheDocument()
    expect(screen.getByText('100%')).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: 'もう一度' }))
    expect(screen.getByText('1 / 10 問目')).toBeInTheDocument()
  })

  it('4問まちがえると敗北の結果画面になり、ホームへ戻れる', () => {
    renderApp()
    startStage1()
    for (let i = 0; i < 4; i++) {
      answerWrongly()
      proceed()
    }
    expect(screen.getByRole('heading', { name: '敗北…' })).toBeInTheDocument()
    expect(screen.getByText('0%')).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: 'ホームへ' }))
    expect(
      screen.getByRole('button', { name: 'バトル開始' }),
    ).toBeInTheDocument()
  })

  it('回答を学習記録に保存し、記録画面で単語・文法別に表示する', () => {
    renderApp()
    startStage1()
    answerCorrectly()
    proceed()
    answerWrongly()
    proceed()

    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '{}')
    expect(saved.answers).toHaveLength(2)
    expect(Object.keys(saved.reviews)).toHaveLength(1)

    // ブラウザを開き直しても残っている
    cleanupAndRender()
    fireEvent.click(screen.getByRole('button', { name: '学習記録' }))
    expect(
      screen.getByRole('heading', { name: '学習記録' }),
    ).toBeInTheDocument()
    const answered = ['単語', '文法']
      .map((label) => screen.getByRole('region', { name: label }))
      .map((region) =>
        Number(within(region).getAllByRole('definition')[0].textContent),
      )
    expect(answered[0] + answered[1]).toBe(2)
    expect(screen.getByText('1問')).toBeInTheDocument()
  })

  it('記録を消すと、確認のあとに空になる', () => {
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({
        version: 1,
        answers: [
          { questionId: 'w-0001', correct: false, at: '2026-12-20T00:00:00Z' },
        ],
        wrongIds: ['w-0001'],
      }),
    )
    renderApp()
    fireEvent.click(screen.getByRole('button', { name: '学習記録' }))
    const word = screen.getByRole('region', { name: '単語' })
    expect(within(word).getByText('0%')).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: '記録を消す' }))
    fireEvent.click(screen.getByRole('button', { name: 'やめる' }))
    expect(screen.getByText('1問')).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: '記録を消す' }))
    const dialog = screen.getByRole('alertdialog', { name: '記録の削除の確認' })
    fireEvent.click(within(dialog).getByRole('button', { name: '消す' }))
    expect(screen.getByText('0問')).toBeInTheDocument()
    expect(within(word).getAllByText('—')).toHaveLength(1)
    expect(localStorage.getItem(STORAGE_KEY)).toBeNull()
    expect(screen.getByRole('button', { name: '記録を消す' })).toBeDisabled()

    fireEvent.click(screen.getByRole('button', { name: 'ホームへ' }))
    expect(
      screen.getByRole('button', { name: 'バトル開始' }),
    ).toBeInTheDocument()
  })

  it('間違えた問題がないとき、復習ボタンは押せず理由を表示する', () => {
    renderApp()
    expect(screen.getByRole('button', { name: '復習（0問）' })).toBeDisabled()
    expect(screen.getByText(/間違えた問題がまだないので/)).toBeInTheDocument()
  })

  it('復習では今日が復習日の問題が出て、正解すると次の復習日がのびる', () => {
    renderApp()
    startStage1()
    for (let i = 0; i < 4; i++) {
      answerWrongly()
      proceed()
    }
    const reviews = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '{}')
      .reviews as Record<string, { box: number }>
    expect(Object.values(reviews).map((r) => r.box)).toEqual([0, 0, 0, 0])
    fireEvent.click(screen.getByRole('button', { name: 'ホームへ' }))

    fireEvent.click(screen.getByRole('button', { name: '復習（4問）' }))
    expect(screen.getByText('復習モード ・ 1 / 4 問目')).toBeInTheDocument()
    expect(screen.getByText(/✓ 前に間違えた問題/)).toBeInTheDocument()
    // 4問しかないので、敵のHPも4になる
    expect(screen.getByRole('meter', { name: '敵のHP' })).toHaveAttribute(
      'aria-valuenow',
      '4',
    )
    // 4問なので敵のHPも4。復習ではコンボで強くならないので、4問すべて解き直す
    for (let i = 0; i < 4; i++) {
      answerCorrectly()
      proceed()
    }
    expect(screen.getByRole('heading', { name: '勝利！' })).toBeInTheDocument()
    const after = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '{}')
      .reviews as Record<string, { box: number }>
    // 段階1：1日後にもう一度
    expect(Object.values(after).map((r) => r.box)).toEqual([1, 1, 1, 1])

    // 今日の復習はもうないので、もう一度を押すとホームへ戻り、次の復習日が出る
    fireEvent.click(screen.getByRole('button', { name: 'もう一度' }))
    expect(screen.getByRole('button', { name: '復習（0問）' })).toBeDisabled()
    expect(screen.getByText(/次の復習は .*（4問）/)).toBeInTheDocument()
  })

  it('復習で一部だけ正解すると、まちがえた問題は今日の復習に残る', () => {
    renderApp()
    startStage1()
    for (let i = 0; i < 4; i++) {
      answerWrongly()
      proceed()
    }
    fireEvent.click(screen.getByRole('button', { name: 'ホームへ' }))
    fireEvent.click(screen.getByRole('button', { name: '復習（4問）' }))
    answerCorrectly()
    proceed()
    answerWrongly()
    proceed()
    const reviews = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '{}')
      .reviews as Record<string, { box: number }>
    expect(Object.values(reviews).filter((r) => r.box === 0)).toHaveLength(3)
  })

  it('バトルでは敵の姿と名前を表示する', () => {
    renderApp()
    startStage1()
    expect(
      screen.getByRole('img', { name: '霧のスライム' }),
    ).toBeInTheDocument()
  })

  it('効果音は初期はオフで、切り替えるとブラウザに保存される', () => {
    renderApp()
    const toggle = screen.getByRole('button', { name: '効果音：オフ' })
    expect(toggle).toHaveAttribute('aria-pressed', 'false')
    fireEvent.click(toggle)
    expect(
      screen.getByRole('button', { name: '効果音：オン' }),
    ).toHaveAttribute('aria-pressed', 'true')
    expect(localStorage.getItem('toeic-magic:sound')).toBe('on')

    // 音がオンでも、音を鳴らせない環境（テスト環境）で止まらない
    startStage1()
    answerCorrectly()
    expect(screen.getByRole('status')).toHaveTextContent('正解')
  })

  it('ステージ1を倒すと次のステージが解放され、結果画面から進める', () => {
    renderApp()
    fireEvent.click(screen.getByRole('button', { name: 'バトル開始' }))
    expect(screen.getByRole('button', { name: /ステージ2/ })).toBeDisabled()
    fireEvent.click(screen.getByRole('button', { name: /ステージ1/ }))
    for (let i = 0; i < 4; i++) {
      answerCorrectly()
      proceed()
    }
    expect(
      JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '{}').clearedStage,
    ).toBe(1)

    fireEvent.click(
      screen.getByRole('button', { name: '次のステージへ（森のゴブリン）' }),
    )
    expect(
      screen.getByRole('img', { name: '森のゴブリン' }),
    ).toBeInTheDocument()
    expect(screen.getByRole('meter', { name: '敵のHP' })).toHaveAttribute(
      'aria-valuenow',
      '6',
    )
  })

  it('ステージごとに、その難易度の問題だけが出る（1面は500点…ボスは700点と800点）', () => {
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({
        version: 1,
        answers: [],
        wrongIds: [],
        clearedStage: 4,
      }),
    )
    renderApp()
    STAGES.forEach((stage) => {
      const allowed = stage.levels.map((level) => LEVELS.indexOf(level))
      fireEvent.click(screen.getByRole('button', { name: 'バトル開始' }))
      fireEvent.click(
        screen.getByRole('button', { name: new RegExp(`ステージ${stage.id}`) }),
      )
      // 負けるまで間違え続け、出た問題の番号がそのレベルの範囲か確かめる
      while (!screen.queryByRole('button', { name: 'ホームへ' })) {
        const no = currentQuestionNo()
        expect(allowed).toContain(Math.floor(no / 100))
        answerWrongly()
        proceed()
      }
      fireEvent.click(screen.getByRole('button', { name: 'ホームへ' }))
    })
  })

  it('ボスを倒すと全ステージクリアになる', () => {
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({
        version: 1,
        answers: [],
        wrongIds: [],
        clearedStage: 4,
      }),
    )
    renderApp()
    fireEvent.click(screen.getByRole('button', { name: 'バトル開始' }))
    fireEvent.click(screen.getByRole('button', { name: /ステージ5/ }))
    // HP9：ダメージ 1, 1, 2, 2, 2, 2 で6問目に倒す
    for (let i = 0; i < 6; i++) {
      answerCorrectly()
      proceed()
    }
    expect(
      screen.getByText('全ステージクリア！ すべての敵を倒した'),
    ).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /次のステージへ/ })).toBeNull()
  })

  it('負けたときは次のステージに進めない', () => {
    renderApp()
    startStage1()
    for (let i = 0; i < 4; i++) {
      answerWrongly()
      proceed()
    }
    expect(screen.queryByRole('button', { name: /次のステージへ/ })).toBeNull()
    fireEvent.click(screen.getByRole('button', { name: 'ホームへ' }))
    fireEvent.click(screen.getByRole('button', { name: 'バトル開始' }))
    expect(screen.getByRole('button', { name: /ステージ2/ })).toBeDisabled()
  })

  it('正解した問題が魔法書に集まる', () => {
    renderApp()
    fireEvent.click(screen.getByRole('button', { name: '魔法書' }))
    expect(screen.getByText('0 / 48')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'ホームへ' }))

    startStage1()
    answerCorrectly()
    proceed()
    answerWrongly()
    proceed()
    // 記録は1問正解・1問不正解。ホームへ戻るため、負けるまで間違える
    for (let i = 0; i < 3; i++) {
      answerWrongly()
      proceed()
    }
    fireEvent.click(screen.getByRole('button', { name: 'ホームへ' }))
    fireEvent.click(screen.getByRole('button', { name: '魔法書' }))
    expect(screen.getByText('1 / 48')).toBeInTheDocument()
  })

  it('ログインボーナス・経験値・星が記録され、ホームとステージ選択に出る', () => {
    render(
      <App
        questions={questions}
        random={seededRandom(1)}
        today={() => '2026-12-30'}
      />,
    )
    expect(screen.getByRole('status')).toHaveTextContent(
      'ログインボーナス：連続1日目 +20 EXP',
    )
    expect(screen.getByText('Lv.1')).toBeInTheDocument()
    expect(screen.getByRole('meter', { name: '経験値' })).toHaveAttribute(
      'aria-valuenow',
      '20',
    )

    startStage1()
    for (let i = 0; i < 4; i++) {
      answerCorrectly()
      proceed()
    }
    // 正解4問×10 ＋ 勝利30
    expect(screen.getByLabelText('星3つ')).toBeInTheDocument()
    expect(screen.getByText(/\+70 EXP・魔石\+30/)).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: 'ホームへ' }))
    const list = screen.getByRole('list', { name: '今日のミッション' })
    expect(
      within(list).getByText('ステージで1回勝つ').parentElement,
    ).toHaveTextContent('1 / 1')
    fireEvent.click(screen.getByRole('button', { name: 'バトル開始' }))
    expect(screen.getByRole('button', { name: /ステージ1/ })).toHaveTextContent(
      'クリア済み ★★★',
    )
  })

  it('復活の呪文で、消した記録を戻せる', async () => {
    renderApp()
    startStage1()
    answerCorrectly()
    proceed()
    for (let i = 0; i < 4; i++) {
      answerWrongly()
      proceed()
    }
    fireEvent.click(screen.getByRole('button', { name: 'ホームへ' }))
    fireEvent.click(screen.getByRole('button', { name: '学習記録' }))
    fireEvent.click(screen.getByRole('button', { name: '呪文を作る' }))
    const code = (
      (await screen.findByRole('textbox', {
        name: 'あなたの復活の呪文',
      })) as HTMLTextAreaElement
    ).value
    expect(code).toMatch(/^TM1\./)

    // 記録を消してから、呪文で戻す
    fireEvent.click(screen.getByRole('button', { name: '記録を消す' }))
    fireEvent.click(screen.getByRole('button', { name: '消す' }))
    expect(screen.getByText('0問')).toBeInTheDocument()
    fireEvent.change(
      screen.getByRole('textbox', { name: '呪文を貼り付ける' }),
      {
        target: { value: code },
      },
    )
    fireEvent.click(screen.getByRole('button', { name: '呪文で記録を戻す' }))
    fireEvent.click(screen.getByRole('button', { name: '戻す' }))
    expect(await screen.findByText('記録を戻した')).toBeInTheDocument()
    expect(screen.getByText('4問')).toBeInTheDocument()
    expect(
      Object.keys(
        JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '{}').reviews,
      ),
    ).toHaveLength(4)
  })

  it('違う呪文では記録を戻さない', async () => {
    renderApp()
    fireEvent.click(screen.getByRole('button', { name: '学習記録' }))
    fireEvent.change(
      screen.getByRole('textbox', { name: '呪文を貼り付ける' }),
      {
        target: { value: 'TM1.abc' },
      },
    )
    fireEvent.click(screen.getByRole('button', { name: '呪文で記録を戻す' }))
    fireEvent.click(screen.getByRole('button', { name: '戻す' }))
    expect(await screen.findByText(/呪文が正しくない/)).toBeInTheDocument()
  })

  it('ガチャを引くと装備が手に入り、身につけるとバトルに効く', () => {
    // 最初の乱数でレアリティ（0.5→N）、次でその中の1つ目（樫の杖）を選ぶ
    const values = [0.5, 0]
    let n = 0
    const random = () => (n < values.length ? values[n++] : 0.5)
    render(
      <App questions={questions} random={random} today={() => '2026-12-30'} />,
    )
    fireEvent.click(screen.getByRole('button', { name: 'ガチャ' }))
    // 最初の100 ＋ ログインボーナス20
    expect(screen.getByText('魔石 120')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: '1回引く（魔石100）' }))
    const result = screen.getByRole('status', { name: 'ガチャの結果' })
    expect(result).toHaveTextContent('樫の杖（杖）')
    expect(result).toHaveTextContent('NEW！')
    expect(screen.getByText('魔石 20')).toBeInTheDocument()
    expect(
      screen.getByRole('button', { name: '1回引く（魔石100）' }),
    ).toBeDisabled()

    fireEvent.click(screen.getByRole('button', { name: '装備・ペット' }))
    const staff = screen.getByRole('button', { name: /樫の杖/ })
    expect(staff).toHaveAttribute('aria-pressed', 'false')
    fireEvent.click(staff)
    expect(staff).toHaveAttribute('aria-pressed', 'true')
    expect(
      screen.getByText(/いまの力：最初の正解の攻撃\+1/),
    ).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: 'ホームへ' }))
    startStage1()
    answerCorrectly()
    expect(screen.getByRole('status')).toHaveTextContent('杖の力で2ダメージ')
  })
})
