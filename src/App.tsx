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
import {
  battleStars,
  levelInfo,
  localDate,
  missions,
  playerMaxHp,
} from './domain/progress.ts'
import { REVIEW_ENEMY, type Stage, nextStage } from './domain/stages.ts'
import { Profile } from './components/Profile.tsx'
import { TransferPanel } from './components/TransferPanel.tsx'
import { decodeRecord, encodeRecord } from './storage/transfer.ts'
import { BattleScreen } from './screens/BattleScreen.tsx'
import { HomeScreen } from './screens/HomeScreen.tsx'
import { RecordScreen } from './screens/RecordScreen.tsx'
import { ResultScreen } from './screens/ResultScreen.tsx'
import { SpellbookScreen } from './screens/SpellbookScreen.tsx'
import { StageScreen } from './screens/StageScreen.tsx'
import {
  type LearningRecord,
  addAnswer,
  addProgress,
  addStageWin,
  clearRecord,
  clearStage,
  emptyRecord,
  loadRecord,
  login,
  saveRecord,
  summarizeRecord,
} from './storage/record.ts'

/** どの敵と戦うか。stage がなければ復習モード。xpAtStart は結果画面で増えた経験値を出すため */
type Fight = { battle: BattleState; stage?: Stage; xpAtStart: number }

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
  /** 今日の日付（YYYY-MM-DD）。テストでは差し替える */
  today?: () => string
}

function App({
  questions = allQuestions,
  random = Math.random,
  today = () => localDate(),
}: Props) {
  const [screen, setScreen] = useState<Screen>({ name: 'home' })
  // 開いたときにログインボーナスを受け取る（その日初めてのときだけ）
  const [initial] = useState(() => {
    const result = login(loadRecord(), today())
    if (result.bonus) saveRecord(result.record)
    return result
  })
  const [record, setRecord] = useState<LearningRecord>(initial.record)
  const level = levelInfo(record.xp)
  const [sound, setSound] = useState(() => loadSoundEnabled())

  const toggleSound = () => {
    saveSoundEnabled(!sound)
    setSound(!sound)
  }

  const updateRecord = (next: LearningRecord) => {
    saveRecord(next)
    setRecord(next)
  }

  const handleAnswer = (fight: Fight, selectedIndex: number) => {
    const { battle, stage } = fight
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
    nextRecord = addProgress(nextRecord, today(), latest)
    if (stage && battleStatus(next) === 'won') {
      nextRecord = clearStage(nextRecord, stage.id)
      nextRecord = addStageWin(
        nextRecord,
        today(),
        stage.id,
        battleStars(next).stars,
      )
    }
    updateRecord(nextRecord)
    setScreen({ ...fight, name: 'battle', battle: next })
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
        playerMaxHp(level.level),
      ),
      stage,
      xpAtStart: record.xp,
    })

  const startReview = () => {
    // 復習で全部正解して一覧が空になったら、ホームへ戻す
    if (reviewQuestions.length === 0) return setScreen({ name: 'home' })
    setScreen({
      name: 'battle',
      battle: startBattle(
        reviewQuestions,
        'review',
        random,
        undefined,
        playerMaxHp(level.level),
      ),
      xpAtStart: record.xp,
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
          profile={
            <Profile
              level={level}
              missions={missions(
                record.daily.date === today()
                  ? record.daily
                  : { ...record.daily, correct: 0, wins: 0, maxCombo: 0 },
              )}
              rewarded={record.daily.date === today() && record.daily.rewarded}
              streakDays={record.streak.days}
              loginBonus={initial.bonus?.xp}
            />
          }
        />
      )
    case 'stages':
      return (
        <StageScreen
          clearedStage={record.clearedStage}
          stars={record.stars}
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
          onNext={() => setScreen({ ...screen, battle: nextTurn(battle) })}
          onFinish={() => {
            if (sound) playSfx(battleStatus(battle) === 'won' ? 'win' : 'lose')
            setScreen({ ...screen, name: 'result' })
          }}
        />
      )
    }
    case 'result': {
      const { battle, stage, xpAtStart } = screen
      const won = battleStatus(battle) === 'won'
      const before = levelInfo(xpAtStart).level
      const next = stage && won ? nextStage(stage.id) : undefined
      return (
        <ResultScreen
          summary={summarize(battle)}
          nextStageName={next?.name}
          allCleared={won && stage?.boss === true}
          onNextStage={next ? () => startStage(next) : undefined}
          stars={stage ? battleStars(battle) : undefined}
          xpGained={record.xp - xpAtStart}
          levelUp={level.level > before ? level.level : undefined}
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
          transfer={
            <TransferPanel
              onMakeCode={() => encodeRecord(record)}
              onRestore={async (code) => {
                const restored = await decodeRecord(code)
                if (restored) updateRecord(restored)
                return restored !== null
              }}
            />
          }
        />
      )
  }
}

export default App
