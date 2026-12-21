import React from 'react';
import { useTranslation } from 'react-i18next';
import { Card, HelperText, TextInput } from 'react-native-paper';

import { Row } from '@/components/ui';
import { formatXAF } from '@/lib/format';
import { levelLabel } from '@/lib/levels';

const digits = (v: string) => v.replace(/\D/g, '');

/** Price fields of a new cohort: prefilled with the central level price, only the owner can change them. */
export function CohortPriceFields({
  level,
  course,
  book,
  onChange,
  editable,
}: {
  level: { language?: string; level_key?: string; code?: string | null; price_course: number; price_book: number };
  course: string;
  book: string;
  onChange: (v: { course: string; book: string }) => void;
  editable: boolean;
}) {
  const { t } = useTranslation();
  return (
    <Card mode="outlined" testID="cohort-price">
      <Card.Title title={t('prices.cohort_title')} />
      <Card.Content style={{ gap: 4 }}>
        <Row>
          <TextInput
            dense
            mode="outlined"
            style={{ flex: 1 }}
            testID="cohort-price-course"
            label={t('prices.course')}
            keyboardType="number-pad"
            editable={editable}
            value={course}
            onChangeText={(v) => onChange({ course: digits(v), book })}
            right={<TextInput.Affix text="FCFA" />}
          />
          <TextInput
            dense
            mode="outlined"
            style={{ flex: 1 }}
            testID="cohort-price-book"
            label={t('prices.book')}
            keyboardType="number-pad"
            editable={editable}
            value={book}
            onChangeText={(v) => onChange({ course, book: digits(v) })}
            right={<TextInput.Affix text="FCFA" />}
          />
        </Row>
        <HelperText type="info" testID="cohort-price-hint">
          {t('prices.cohort_hint', { level: levelLabel(t, level), price: formatXAF(level.price_course) })}
          {editable ? '' : ` ${t('prices.read_only')}`}
        </HelperText>
      </Card.Content>
    </Card>
  );
}

