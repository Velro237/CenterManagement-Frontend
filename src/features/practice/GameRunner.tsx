import React, { useCallback, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Button, Card, Text } from 'react-native-paper';

import * as practice from '@/api/practice';
import type { GameKey } from '@/api/practice';

import { Conjugation, DerDieDas, Dictation, type GameProps, type Missed, SentenceBuilder } from './Games';
import { stars } from './logic';
import { errorText } from '@/lib/errors';

export const GAMES: { key: GameKey; icon: string }[] = [
  { key: 'der_die_das', icon: 'format-letter-case' },
  { key: 'sentence', icon: 'puzzle-outline' },
  { key: 'conjugation', icon: 'table-edit' },
  { key: 'dictation', icon: 'headphones' },
];

const COMPONENTS: Record<GameKey, React.ComponentType<GameProps>> = {
  der_die_das: DerDieDas,
  sentence: SentenceBuilder,
  conjugation: Conjugation,
  dictation: Dictation,
};

/** Plays one game, then stores the score (server checks plausibility) and turns misses into review cards. */
export function GameRunner({ game, level, centreId, submit = practice.submitGameScore }: { game: GameKey; level: string; centreId: string | null; submit?: typeof practice.submitGameScore }) {
  const { t } = useTranslation();
  const started = useRef(0);
  const [run, setRun] = useState(0);
  const [result, setResult] = useState<{ score: number; max: number; best?: number; cards?: number; error?: string } | null>(null);
  const Game = COMPONENTS[game];
  const markStart = useCallback(() => {
    started.current = Date.now();
  }, []);

  const onDone = async (score: number, max: number, missed: Missed[]) => {
    const durationMs = Date.now() - started.current;
    setResult({ score, max });
    try {
      const r = await submit({ game, score, max, durationMs, level, centreId, missed });
      setResult({ score, max, best: r.best, cards: r.cards_added });
    } catch (e) {
      setResult({ score, max, error: errorText(t, e) });
    }
  };

  if (result) {
    const s = stars(result.score, result.max);
    return (
      <Card mode="contained" testID="game-result">
        <Card.Title title={t('games.result', { score: result.score, max: result.max })} subtitle={'★'.repeat(s) + '☆'.repeat(3 - s)} />
        <Card.Content>
          {result.best != null ? <Text>{t('games.best', { pct: Math.round(result.best * 100) })}</Text> : null}
          {result.cards ? <Text testID="game-cards">{t('games.cards_added', { count: result.cards })}</Text> : null}
          {result.error ? <Text style={{ color: '#C62828' }}>{result.error}</Text> : null}
        </Card.Content>
        <Card.Actions>
          <Button
            mode="contained"
            onPress={() => {
              setResult(null);
              setRun((n) => n + 1);
            }}
            testID="game-again"
          >
            {t('games.again')}
          </Button>
        </Card.Actions>
      </Card>
    );
  }
  return (
    <GameStart key={run} onStart={markStart}>
      <Game level={level} onDone={onDone} />
    </GameStart>
  );
}

function GameStart({ onStart, children }: { onStart: () => void; children: React.ReactNode }) {
  React.useEffect(() => onStart(), [onStart]);
  return <>{children}</>;
}
