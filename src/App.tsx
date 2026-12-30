import { useState } from 'react'
import { loadSoundEnabled, playSfx, saveSoundEnabled } from './audio/sfx.ts'
import type { Question } from './data/schema.ts'
import { allQuestions, questionsForLevels } from './data/questions/index.ts'
import {
  type BattleState,
  answer,
  battleStatus,
  nextTurn,
  startBattle,
  summarize,
} from './domain/battle.ts'
import type { Random } from './domain/quiz.ts'
import { reviewPool } from './domain/review.ts'
import { learnedQuestions } from './domain/spellbook.ts'
import { REVIEW_ENEMY, type Stage, nextStage } from './domain/stages.ts'
import { BattleScreen } from './screens/BattleScreen.tsx'
import { HomeScreen } from './screens/HomeScreen.tsx'
import { RecordScreen } from './screens/RecordScreen.tsx'
import { ResultScreen } from './screens/ResultScreen.tsx'
import { SpellbookScreen } from './screens/SpellbookScreen.tsx'
import { StageScreen } from './screens/StageScreen.tsx'
import {
  type LearningRecord,
  addAnswer,
  clearRecord,
  clearStage,
  emptyRecord,
  loadRecord,
  saveRecord,
  summarizeRecord,
} from './storage/record.ts'

/** どの敵と戦うか。stage がなければ復習モード */
type Fight = { battle: BattleState; stage?: Stage }

type Screen =
  | { name: 'home' }
  | { name: 'stages' }
  | ({ name: 'battle' } & Fight)
  | ({ name: 'result' } & Fight)
  | { name: 'record' }
  | { name: 'spellbook' }

type Props = {
  /** 出題する問題（すべてのレベル）。テストでは差し替える */
  questions?: readonly Question[]
  /** 乱数。テストでは差し替える */
  random?: Random
}

function App({ questions = allQuestions, random = Math.random }: Props) {
  const [screen, setScreen] = useState<Screen>({ name: 'home' })
  const [record, setRecord] = useState<LearningRecord>(() => loadRecord())
  const [sound, setSound] = useState(() => loadSoundEnabled())

  const toggleSound = () => {
    saveSoundEnabled(!sound)
    setSound(!sound)
  }

  const updateRecord = (next: LearningRecord) => {
    saveRecord(next)
    setRecord(next)
  }

  const handleAnswer = ({ battle, stage }: Fight, selectedIndex: number) => {
    const next = answer(battle, selectedIndex)
    const latest = next.answers[next.answers.length - 1]
    if (sound) playSfx(latest.correct ? 'hit' : 'miss')
    let nextRecord = addAnswer(
      record,
      {
        questionId: latest.questionId,
        correct: latest.correct,
        at: new Date().toISOString(),
      },
      battle.mode,
    )
    if (stage && battleStatus(next) === 'won') {
      nextRecord = clearStage(nextRecord, stage.id)
    }
    updateRecord(nextRecord)
    setScreen({ name: 'battle', battle: next, stage })
  }

  const reviewQuestions = reviewPool(questions, record.wrongIds)

  const startStage = (stage: Stage) =>
    setScreen({
      name: 'battle',
      // そのステージの難易度の問題だけを出す（#68）
      battle: startBattle(
        questionsForLevels(questions, stage.levels),
        'normal',
        random,
        stage.hp,
      ),
      stage,
    })

  const startReview = () => {
    // 復習で全部正解して一覧が空になったら、ホームへ戻す
    if (reviewQuestions.length === 0) return setScreen({ name: 'home' })
    setScreen({
      name: 'battle',
      battle: startBattle(reviewQuestions, 'review', random),
    })
  }

  const goHome = () => setScreen({ name: 'home' })

  switch (screen.name) {
    case 'home':
      return (
        <HomeScreen
          reviewCount={reviewQuestions.length}
          sound={sound}
          onToggleSound={toggleSound}
          onStart={() => setScreen({ name: 'stages' })}
          onReview={startReview}
          onRecord={() => setScreen({ name: 'record' })}
          onSpellbook={() => setScreen({ name: 'spellbook' })}
        />
      )
    case 'stages':
      return (
        <StageScreen
          clearedStage={record.clearedStage}
          onSelect={startStage}
          onHome={goHome}
        />
      )
    case 'battle': {
      const { battle, stage } = screen
      return (
        <BattleScreen
          battle={battle}
          enemy={stage ?? REVIEW_ENEMY}
          onAnswer={(i) => handleAnswer(screen, i)}
          onNext={() =>
            setScreen({ name: 'battle', battle: nextTurn(battle), stage })
          }
          onFinish={() => {
            if (sound) playSfx(battleStatus(battle) === 'won' ? 'win' : 'lose')
            setScreen({ name: 'result', battle, stage })
          }}
        />
      )
    }
    case 'result': {
      const { battle, stage } = screen
      const won = battleStatus(battle) === 'won'
      const next = stage && won ? nextStage(stage.id) : undefined
      return (
        <ResultScreen
          summary={summarize(battle)}
          nextStageName={next?.name}
          allCleared={won && stage?.boss === true}
          onNextStage={next ? () => startStage(next) : undefined}
          onRetry={() => (stage ? startStage(stage) : startReview())}
          onHome={goHome}
        />
      )
    }
    case 'spellbook':
      return (
        <SpellbookScreen
          learned={learnedQuestions(questions, record.answers)}
          totalWord={questions.filter((q) => q.type === 'word').length}
          totalGrammar={questions.filter((q) => q.type === 'grammar').length}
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
