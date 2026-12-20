import { Stack } from 'expo-router';
import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Button, Card, Chip, HelperText, List, Text, TextInput } from 'react-native-paper';

import {
  TEMPLATE_KEYS,
  levelAssessmentPlan,
  planValid,
  previewAssessmentPlan,
  saveAssessmentPlan,
  weightSum,
  type LevelPlan,
  type PlanInput,
  type PlanItem,
  type PlanPreview,
  type RetakeRule,
  type TemplateKey,
} from '@/api/assessments';
import { listLevels } from '@/api/classes';
import { useActive } from '@/auth/AuthProvider';
import { AsyncView, EmptyState, Row, Screen, SectionTitle } from '@/components/ui';
import { Picker } from '@/features/common/Picker';
import { formatDate } from '@/lib/format';
import { useAsync } from '@/lib/useAsync';
import { errorText } from '@/lib/errors';

const RULES: RetakeRule[] = ['retake_or_repeat', 'retake', 'repeat'];

/** Owner: assessment plan per level. Pick a template, adjust pass mark, lessons and weights, preview, save (forward only). */
export default function AssessmentPlanScreen() {
  const { t } = useTranslation();
  const { centreId } = useActive();
  const levels = useAsync(() => listLevels(centreId!), [centreId], !!centreId);
  const [picked, setPicked] = useState('');
  const levelId = picked || levels.data?.[0]?.id || '';
  const plan = useAsync(() => levelAssessmentPlan(levelId), [levelId], !!levelId);
  const [savedMsg, setSavedMsg] = useState<string | null>(null);
  return (
    <Screen testID="assessment-plan-screen">
      <Stack.Screen options={{ headerShown: true, title: t('assess.plan_title') }} />
      <AsyncView state={levels}>
        {(ls) =>
          ls.length === 0 ? (
            <EmptyState title={t('assess.no_levels')} />
          ) : (
            <Picker
              testID="plan-level"
              label={t('assess.level')}
              value={levelId}
              options={ls.map((l) => ({ value: l.id, label: l.name }))}
              onChange={(v) => {
                setPicked(v);
                setSavedMsg(null);
              }}
            />
          )
        }
      </AsyncView>
      {plan.data && !plan.data.enabled ? <EmptyState title={t('assess.disabled')} /> : null}
      {plan.data?.enabled && plan.data.level_id === levelId ? (
        <PlanEditor
          key={`${levelId}:${plan.data.plan?.version ?? 0}`}
          levelId={levelId}
          data={plan.data}
          onSaved={(m) => {
            setSavedMsg(m);
            void plan.reload();
          }}
        />
      ) : null}
      {savedMsg ? (
        <HelperText type="info" testID="plan-saved">
          {savedMsg}
        </HelperText>
      ) : null}
    </Screen>
  );
}

function initialForm(d: LevelPlan): PlanInput {
  return d.plan
    ? {
        template: d.plan.template,
        lessons: d.plan.lessons,
        pass_mark: d.plan.pass_mark,
        retake_rule: d.plan.retake_rule,
        module_min_pct: d.plan.module_min_pct,
        items: d.plan.items,
      }
    : {
        template: d.default_template ?? 'final_only',
        lessons: null,
        pass_mark: d.default_pass_mark ?? 60,
        retake_rule: 'retake_or_repeat',
        module_min_pct: 60,
      };
}

function PlanEditor({ levelId, data, onSaved }: { levelId: string; data: LevelPlan; onSaved: (msg: string) => void }) {
  const { t } = useTranslation();
  const [form, setForm] = useState<PlanInput>(() => initialForm(data));
  const [preview, setPreview] = useState<PlanPreview | null>(null);
  const [error, setError] = useState<string | null>(null);
  const run = async (fn: () => Promise<void>) => {
    setError(null);
    try {
      await fn();
    } catch (e) {
      setError(errorText(t, e));
    }
  };
  const pickTemplate = (k: TemplateKey) => {
    setPreview(null);
    setForm((f) => ({ ...f, template: k, items: undefined }));
  };
  const setWeight = (i: number, w: string) => {
    const base = form.items ?? preview?.items ?? [];
    const items: PlanItem[] = base.map((it, j) => (j === i ? { ...it, weight: Number(w.replace(',', '.')) || 0 } : it));
    setForm({ ...form, template: 'custom', items });
    setPreview(null);
  };
  const items = form.items ?? preview?.items ?? [];
  const input = (f: PlanInput): PlanInput => ({
    ...f,
    lessons: f.lessons || null,
  });

  return (
    <>
      <SectionTitle>{t('assess.template')}</SectionTitle>
      <Row style={{ flexWrap: 'wrap', gap: 6 }}>
        {TEMPLATE_KEYS.map((k) => (
          <Chip key={k} testID={`tpl-${k}`} selected={form.template === k} onPress={() => pickTemplate(k)}>
            {t(`assess.tpl.${k}`)}
          </Chip>
        ))}
        {form.template === 'custom' ? (
          <Chip selected testID="tpl-custom">
            {t('assess.tpl.custom')}
          </Chip>
        ) : null}
      </Row>
      <Row>
        <TextInput
          style={{ flex: 1 }}
          testID="plan-pass-mark"
          keyboardType="numeric"
          label={t('assess.pass_mark')}
          value={String(form.pass_mark ?? '')}
          onChangeText={(v) => setForm({ ...form, pass_mark: Number(v) || 0 })}
        />
        <TextInput
          style={{ flex: 1 }}
          testID="plan-module-min"
          keyboardType="numeric"
          label={t('assess.module_min')}
          placeholder="60"
          value={form.module_min_pct == null ? '' : String(form.module_min_pct)}
          onChangeText={(v) => setForm({ ...form, module_min_pct: v.trim() === '' ? null : Math.max(1, Math.min(100, Number(v) || 0)) })}
        />
        <TextInput
          style={{ flex: 1 }}
          testID="plan-lessons"
          keyboardType="numeric"
          label={t('assess.lessons')}
          placeholder={String(data.lessons ?? '')}
          value={form.lessons ? String(form.lessons) : ''}
          onChangeText={(v) => {
            setPreview(null);
            setForm({
              ...form,
              lessons: Number(v) || null,
              items: form.template === 'custom' ? form.items : undefined,
            });
          }}
        />
      </Row>
      <HelperText type="info" testID="plan-module-min-hint">
        {t('assess.module_min_hint')}
      </HelperText>
      <Picker
        testID="plan-retake"
        label={t('assess.retake_rule')}
        value={form.retake_rule}
        options={RULES.map((r) => ({ value: r, label: t(`assess.rule.${r}`) }))}
        onChange={(v) => setForm({ ...form, retake_rule: v })}
      />
      {items.length ? (
        <Card mode="outlined">
          <Card.Title title={t('assess.items')} subtitle={t('assess.weight_sum', { sum: weightSum(items) })} />
          {items.map((it, i) => (
            <Row key={`${it.kind}-${i}`} style={{ paddingHorizontal: 12, alignItems: 'center' }}>
              <Text style={{ flex: 1 }}>
                {it.label} · {it.trigger === 'every' ? t('assess.every', { n: it.every_n }) : t('assess.after', { n: it.after_lesson })}
                {it.modules.length ? ` · ${it.modules.join(', ')}` : ''}
              </Text>
              <TextInput
                testID={`plan-weight-${i}`}
                dense
                style={{ width: 80 }}
                keyboardType="numeric"
                value={String(it.weight)}
                onChangeText={(v) => setWeight(i, v)}
                right={<TextInput.Affix text="%" />}
              />
            </Row>
          ))}
        </Card>
      ) : null}
      {!planValid(items) ? (
        <HelperText type="error" testID="plan-invalid">
          {t('assess.weights_invalid')}
        </HelperText>
      ) : null}
      <Row>
        <Button
          testID="plan-preview"
          mode="outlined"
          icon="eye"
          onPress={() => void run(async () => setPreview(await previewAssessmentPlan(levelId, input(form))))}
        >
          {t('assess.preview')}
        </Button>
        <Button
          testID="plan-save"
          mode="contained"
          icon="content-save"
          disabled={!preview || !planValid(items)}
          onPress={() =>
            void run(async () => {
              const r = await saveAssessmentPlan(
                levelId,
                input({
                  ...form,
                  items: form.template === 'custom' ? form.items : undefined,
                }),
              );
              onSaved(t('assess.saved', { kept: r.kept }));
            })
          }
        >
          {t('common.save')}
        </Button>
      </Row>
      {preview ? (
        <Card mode="contained" testID="plan-preview-card">
          <Card.Title
            title={t('assess.preview_title', { lessons: preview.lessons })}
            subtitle={t('assess.forward', {
              kept: preview.kept,
              replaceable: preview.replaceable,
            })}
          />
          {preview.schedule.length === 0 ? <List.Item title={t('assess.tpl.none')} /> : null}
          {preview.schedule.map((s) => (
            <List.Item
              key={`${s.kind}-${s.seq}`}
              title={s.label}
              description={`${t('assess.lesson_n', { n: s.lesson_no })} · ${s.weight} %${s.date ? ` · ${formatDate(s.date)}` : ''}`}
            />
          ))}
        </Card>
      ) : null}
      {error ? <HelperText type="error">{error}</HelperText> : null}
    </>
  );
}
