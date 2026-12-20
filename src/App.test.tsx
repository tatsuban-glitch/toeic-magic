import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import App from './App'
import { makeGrammar, makeWord, seededRandom } from './test/factories.ts'

const range = (n: number) => Array.from({ length: n }, (_, i) => i + 1)
// テスト用の問題は、正解の選択肢が「正解」または「right」で始まる
const questions = [...range(8).map(makeWord), ...range(4).map(makeGrammar)]

function renderApp() {
  render(<App questions={questions} random={seededRandom(1)} />)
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

function proceed() {
  fireEvent.click(screen.getByRole('button', { name: /次へ|結果を見る/ }))
}

describe('App', () => {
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
    fireEvent.click(screen.getByRole('button', { name: 'バトル開始' }))
    expect(screen.getByRole('meter', { name: '敵のHP' })).toHaveAttribute(
      'aria-valuenow',
      '7',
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
    fireEvent.click(screen.getByRole('button', { name: 'バトル開始' }))
    answerCorrectly()
    expect(screen.getByRole('status')).toHaveTextContent('正解')
    expect(screen.getByText(/正しい答え/)).toBeInTheDocument()
    expect(screen.getByRole('meter', { name: '敵のHP' })).toHaveAttribute(
      'aria-valuenow',
      '6',
    )
    proceed()
    expect(screen.getByText('2 / 10 問目')).toBeInTheDocument()
  })

  it('不正解だと自分のHPが減る', () => {
    renderApp()
    fireEvent.click(screen.getByRole('button', { name: 'バトル開始' }))
    answerWrongly()
    expect(screen.getByRole('status')).toHaveTextContent('不正解')
    expect(screen.getByRole('meter', { name: '自分のHP' })).toHaveAttribute(
      'aria-valuenow',
      '3',
    )
  })

  it('7問正解すると勝利の結果画面になり、もう一度・ホームへを選べる', () => {
    renderApp()
    fireEvent.click(screen.getByRole('button', { name: 'バトル開始' }))
    for (let i = 0; i < 7; i++) {
      answerCorrectly()
      proceed()
    }
    expect(screen.getByRole('heading', { name: '勝利！' })).toBeInTheDocument()
    expect(screen.getByText('7 / 7')).toBeInTheDocument()
    expect(screen.getByText('100%')).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: 'もう一度' }))
    expect(screen.getByText('1 / 10 問目')).toBeInTheDocument()
  })

  it('4問まちがえると敗北の結果画面になり、ホームへ戻れる', () => {
    renderApp()
    fireEvent.click(screen.getByRole('button', { name: 'バトル開始' }))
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
})
