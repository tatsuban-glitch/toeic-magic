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
import { ResultScreen } from './screens/ResultScreen.tsx'

type Screen =
  | { name: 'home' }
  | { name: 'battle'; battle: BattleState }
  | { name: 'result'; battle: BattleState }

type Props = {
  /** 出題する問題。テストでは差し替える */
  questions?: readonly Question[]
  /** 乱数。テストでは差し替える */
  random?: Random
}

function App({ questions = allQuestions, random = Math.random }: Props) {
  const [screen, setScreen] = useState<Screen>({ name: 'home' })

  const start = () =>
    setScreen({
      name: 'battle',
      battle: startBattle(questions, 'normal', random),
    })
  const goHome = () => setScreen({ name: 'home' })

  switch (screen.name) {
    case 'home':
      return <HomeScreen onStart={start} />
    case 'battle': {
      const { battle } = screen
      return (
        <BattleScreen
          battle={battle}
          onAnswer={(i) =>
            setScreen({ name: 'battle', battle: answer(battle, i) })
          }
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
  }
}

export default App
