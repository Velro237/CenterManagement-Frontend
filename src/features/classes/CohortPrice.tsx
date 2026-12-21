import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Button, Card, HelperText, TextInput } from 'react-native-paper';

import { setClassPrices } from '@/api/classes';
import type { ClassRow } from '@/api/types';
import { Row } from '@/components/ui';
import { errorText } from '@/lib/errors';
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

/** Course page: price of the cohort (own or central); the owner changes it for new enrolments. */
export function ClassPriceCard({ cls, canEdit, onSaved }: { cls: ClassRow; canEdit: boolean; onSaved: () => void }) {
  const { t } = useTranslation();
  const centralCourse = cls.level?.price_course ?? 0;
  const centralBook = cls.level?.price_book ?? 0;
  const course = cls.price_course ?? centralCourse;
  const book = cls.price_book ?? centralBook;
  const own = cls.price_course != null || cls.price_book != null;
  const [edit, setEdit] = useState<{ course: string; book: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ type: 'info' | 'error'; text: string } | null>(null);
  const save = async (c: number | null, b: number | null) => {
    setBusy(true);
    setMsg(null);
    try {
      const r = await setClassPrices(cls.id, c, b);
      setEdit(null);
      setMsg({ type: 'info', text: t('prices.cohort_saved', { count: r.kept }) });
      onSaved();
    } catch (e) {
      setMsg({ type: 'error', text: errorText(t, e) });
    } finally {
      setBusy(false);
    }
  };
  return (
    <Card mode="outlined" testID="class-price">
      <Card.Title
        title={`${t('prices.cohort_title')}: ${formatXAF(course)}${book ? ` + ${t('prices.book')} ${formatXAF(book)}` : ''}`}
        subtitle={own ? t('prices.cohort_own', { price: formatXAF(centralCourse) }) : t('prices.cohort_central')}
        subtitleNumberOfLines={2}
      />
      {edit ? (
        <Card.Content style={{ gap: 8 }}>
          <Row>
            <TextInput dense mode="outlined" style={{ flex: 1 }} testID="class-price-course" label={t('prices.course')} keyboardType="number-pad"
              value={edit.course} onChangeText={(v) => setEdit((x) => x && { ...x, course: digits(v) })} right={<TextInput.Affix text="FCFA" />} />
            <TextInput dense mode="outlined" style={{ flex: 1 }} testID="class-price-book" label={t('prices.book')} keyboardType="number-pad"
              value={edit.book} onChangeText={(v) => setEdit((x) => x && { ...x, book: digits(v) })} right={<TextInput.Affix text="FCFA" />} />
          </Row>
          <HelperText type="info">{t('prices.hint')}</HelperText>
        </Card.Content>
      ) : null}
      {msg ? <HelperText type={msg.type} testID="class-price-msg" style={{ paddingHorizontal: 16 }}>{msg.text}</HelperText> : null}
      {canEdit ? (
        <Card.Actions style={{ flexWrap: 'wrap', justifyContent: 'flex-start', rowGap: 8 }}>
          {edit ? (
            <>
              <Button onPress={() => setEdit(null)}>{t('common.cancel')}</Button>
              <Button mode="contained" testID="class-price-save" loading={busy} disabled={busy || edit.course === '' || edit.book === ''}
                onPress={() => save(Number(edit.course), Number(edit.book))}>
                {t('common.save')}
              </Button>
            </>
          ) : (
            <>
              <Button icon="pencil" testID="class-price-edit" onPress={() => setEdit({ course: String(course), book: String(book) })}>
                {t('prices.cohort_edit')}
              </Button>
              {own ? (
                <Button icon="backup-restore" testID="class-price-reset" disabled={busy} onPress={() => save(null, null)}>
                  {t('prices.cohort_reset')}
                </Button>
              ) : null}
            </>
          )}
        </Card.Actions>
      ) : null}
    </Card>
  );
}
