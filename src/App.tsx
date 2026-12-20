import { useState } from 'react'
import type { Question } from './data/schema.ts'
import { allQuestions } from './data/questions/index.ts'
import {
  type BattleState,
  answer,
  nextTurn,
  startBattle,
  summarize,
} from './domain/battle.ts'
import type { Random } from './domain/quiz.ts'
import { BattleScreen } from './screens/BattleScreen.tsx'
import { HomeScreen } from './screens/HomeScreen.tsx'
import { RecordScreen } from './screens/RecordScreen.tsx'
import { ResultScreen } from './screens/ResultScreen.tsx'
import {
  type LearningRecord,
  addAnswer,
  clearRecord,
  emptyRecord,
  loadRecord,
  saveRecord,
  summarizeRecord,
} from './storage/record.ts'

type Screen =
  | { name: 'home' }
  | { name: 'battle'; battle: BattleState }
  | { name: 'result'; battle: BattleState }
  | { name: 'record' }

type Props = {
  /** 出題する問題。テストでは差し替える */
  questions?: readonly Question[]
  /** 乱数。テストでは差し替える */
  random?: Random
}

function App({ questions = allQuestions, random = Math.random }: Props) {
  const [screen, setScreen] = useState<Screen>({ name: 'home' })
  const [record, setRecord] = useState<LearningRecord>(() => loadRecord())

  const updateRecord = (next: LearningRecord) => {
    saveRecord(next)
    setRecord(next)
  }

  const handleAnswer = (battle: BattleState, selectedIndex: number) => {
    const next = answer(battle, selectedIndex)
    const latest = next.answers[next.answers.length - 1]
    updateRecord(
      addAnswer(
        record,
        {
          questionId: latest.questionId,
          correct: latest.correct,
          at: new Date().toISOString(),
        },
        battle.mode,
      ),
    )
    setScreen({ name: 'battle', battle: next })
  }

  const start = () =>
    setScreen({
      name: 'battle',
      battle: startBattle(questions, 'normal', random),
    })
  const goHome = () => setScreen({ name: 'home' })

  switch (screen.name) {
    case 'home':
      return (
        <HomeScreen
          onStart={start}
          onRecord={() => setScreen({ name: 'record' })}
        />
      )
    case 'battle': {
      const { battle } = screen
      return (
        <BattleScreen
          battle={battle}
          onAnswer={(i) => handleAnswer(battle, i)}
          onNext={() => setScreen({ name: 'battle', battle: nextTurn(battle) })}
          onFinish={() => setScreen({ name: 'result', battle })}
        />
      )
    }
    case 'result':
      return (
        <ResultScreen
          summary={summarize(screen.battle)}
          onRetry={start}
          onHome={goHome}
        />
      )
    case 'record':
      return (
        <RecordScreen
          summary={summarizeRecord(record)}
          onClear={() => {
            clearRecord()
            setRecord(emptyRecord())
          }}
          onHome={goHome}
        />
      )
  }
}

export default App
