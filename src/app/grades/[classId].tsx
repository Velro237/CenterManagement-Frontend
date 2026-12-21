import { router, Stack, useLocalSearchParams } from "expo-router";
import React, { useState } from "react";
import { useTranslation } from "react-i18next";
import { StyleSheet, View } from "react-native";
import {
  Button,
  Card,
  Chip,
  HelperText,
  Text,
  TextInput,
} from "react-native-paper";

import {
  changedRows,
  gradeSheet,
  incompleteStudents,
  invalidScore,
  parseScore,
  previewExam,
  saveGradeSheet,
  type GradeSheet,
  type SheetValues,
} from "@/api/grades";
import { MODULES, type ModuleKey } from "@/api/teaching";
import { ChipFilter, countActive, FilterBar } from "@/components/filters";
import { AsyncView, EmptyState, Row, Screen } from "@/components/ui";
import { matchesSearch } from "@/lib/filters";
import { errorText } from "@/lib/errors";
import { formatDate, isoDate } from "@/lib/format";
import { useAsync } from "@/lib/useAsync";
import { ruleText } from "@/features/results/ruleText";
import { DateInput } from '@/components/DateInput';

const RED = "#B3261E";
const GREEN = "#1B7F3B";

/** Grade sheet of a course: one exam, four module scores per student, live check against the centre's pass rule. */
export default function GradeSheetScreen() {
  const { t } = useTranslation();
  const { classId, exam: examParam } = useLocalSearchParams<{
    classId: string;
    exam?: string;
  }>();
  const [exam, setExam] = useState<string | null>(examParam ?? null);
  const [savedMsg, setSavedMsg] = useState<string | null>(null);
  const state = useAsync(
    () => gradeSheet(classId, exam),
    [classId, exam],
    !!classId,
  );
  return (
    <Screen
      refreshing={state.loading}
      onRefresh={state.reload}
      testID="grade-sheet"
    >
      <Stack.Screen options={{ headerShown: true, title: t("grades.title") }} />
      <AsyncView state={state}>
        {(d) => (
          <Sheet
            key={`${exam ?? "+new"}:${d.exam?.name ?? ""}`}
            data={d}
            exam={exam}
            savedMsg={savedMsg}
            onPick={(e) => {
              setSavedMsg(null);
              setExam(e);
            }}
            onSaved={async (name, msg) => {
              setSavedMsg(msg);
              if (name !== exam) setExam(name);
              else await state.reload();
            }}
          />
        )}
      </AsyncView>
    </Screen>
  );
}

function Sheet({
  data,
  exam,
  savedMsg,
  onPick,
  onSaved,
}: {
  data: GradeSheet;
  exam: string | null;
  savedMsg: string | null;
  onPick: (e: string | null) => void;
  onSaved: (name: string, msg: string) => Promise<void>;
}) {
  const { t } = useTranslation();
  const [name, setName] = useState(data.exam?.name ?? "");
  const [date, setDate] = useState(data.exam?.date ?? isoDate());
  const [max, setMax] = useState(
    String(data.exam?.max_score != null ? Number(data.exam.max_score) : Number(data.default_max ?? 60)),
  );
  const [edits, setEdits] = useState<SheetValues>({});
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [q, setQ] = useState("");
  const [result, setResult] = useState<"passed" | "failed" | "missing" | null>(
    null,
  );
  const maxN = parseScore(max);
  const maxOk =
    maxN != null && !Number.isNaN(maxN) && maxN >= 1 && maxN <= 1000;
  const bad = maxOk ? invalidScore(edits, maxN as number) : null;
  const incomplete = incompleteStudents(data.students, edits);
  const value = (sid: string, m: ModuleKey, saved?: number) =>
    edits[sid]?.[m] ?? (saved != null ? String(Number(saved)) : "");
  const dirty =
    changedRows(data.students, edits).length > 0 ||
    (data.exam != null &&
      (name.trim() !== data.exam.name ||
        date !== data.exam.date ||
        maxN !== Number(data.exam.max_score)));
  const canSave =
    data.can_edit &&
    !busy &&
    name.trim().length > 0 &&
    maxOk &&
    !bad &&
    incomplete.length === 0 &&
    /^\d{4}-\d{2}-\d{2}$/.test(date) &&
    (dirty || data.exam == null);

  const save = async () => {
    setBusy(true);
    setError(null);
    try {
      const r = await saveGradeSheet(
        data.class.id,
        { name, date, max: maxN as number, oldName: data.exam?.name ?? null },
        changedRows(data.students, edits),
      );
      const saved = r.exam?.name ?? name.trim();
      await onSaved(saved, t("grades.saved", { name: saved }));
      setEdits({});
    } catch (e) {
      setError(errorText(t, e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <Text variant="titleMedium">{data.class.name}</Text>
      <Card mode="contained" testID="grades-rule">
        <Card.Content style={{ gap: 4 }}>
          <Text variant="labelLarge">{ruleText(t, data.rule)}</Text>
          <Text variant="bodySmall">
            {data.rule.source === "plan"
              ? t("grades.rule_from_plan")
              : t("grades.rule_from_centre")}
          </Text>
          {data.rule.can_change ? (
            <Button
              compact
              mode="text"
              icon="tune"
              style={{ alignSelf: "flex-start" }}
              testID="grades-change-rule"
              onPress={() => router.push("/pass-rule")}
            >
              {t("grades.change_rule")}
            </Button>
          ) : null}
        </Card.Content>
      </Card>

      <Row style={{ flexWrap: "wrap", gap: 6 }}>
        {data.exams.map((e) => (
          <Chip
            key={e.name}
            selected={exam === e.name}
            onPress={() => onPick(e.name)}
            testID={`grades-exam-${e.name}`}
          >
            {`${e.name} · ${formatDate(e.date)}`}
          </Chip>
        ))}
        {data.can_edit ? (
          <Chip
            icon="plus"
            selected={exam == null}
            onPress={() => onPick(null)}
            testID="grades-new-exam"
          >
            {t("grades.new_exam")}
          </Chip>
        ) : null}
      </Row>

      {!data.can_edit && exam == null ? (
        <EmptyState
          title={
            data.exams.length ? t("grades.pick_exam") : t("grades.no_exams")
          }
        />
      ) : (
        <>
          <Row style={{ flexWrap: "wrap", gap: 8 }}>
            <TextInput
              mode="outlined"
              dense
              style={{ flexGrow: 2, minWidth: 180 }}
              label={t("grades.exam_name")}
              placeholder={t("grades.exam_name_hint")}
              value={name}
              editable={data.can_edit}
              onChangeText={setName}
              testID="grades-name"
            />
            <DateInput
              mode="outlined"
              dense
              style={{ flexGrow: 1, minWidth: 130 }}
              label={t("grades.date")}
              value={date}
              editable={data.can_edit}
              onChangeText={setDate}
              testID="grades-date"
            />
            <TextInput
              mode="outlined"
              dense
              style={{ width: 130 }}
              keyboardType="numeric"
              label={t("grades.max")}
              value={max}
              editable={data.can_edit}
              onChangeText={setMax}
              testID="grades-max"
            />
          </Row>
          <HelperText type="info">
            {t("grades.how", { max: maxOk ? maxN : "–" })}
          </HelperText>

          {data.students.length === 0 ? (
            <EmptyState title={t("grades.no_students")} />
          ) : null}
          {data.students.length > 1 ? (
            <FilterBar
              testID="grades-filters"
              placeholder={t("filters.search_students")}
              search={q}
              onSearch={setQ}
              active={countActive(result)}
              onReset={() => {
                setResult(null);
                setQ("");
              }}
            >
              <ChipFilter
                label={t("filters.result")}
                testID="grades-filter-result"
                value={result}
                onChange={setResult}
                options={(["passed", "failed", "missing"] as const).map(
                  (v) => ({ value: v, label: t(`filters.results_state.${v}`) }),
                )}
              />
            </FilterBar>
          ) : null}
          {data.students.map((s) => {
            const scores = Object.fromEntries(
              MODULES.map((m) => [
                m,
                parseScore(value(s.student_id, m, s.scores[m])),
              ]),
            ) as Partial<Record<ModuleKey, number | null>>;
            const p = maxOk
              ? previewExam(scores, maxN as number, data.rule)
              : null;
            // filters only hide rows: entered scores of hidden students are kept and saved
            if (!matchesSearch(q, s.full_name)) return null;
            if (
              result &&
              (result === "missing"
                ? p?.complete !== false
                : !p?.complete || p.ok !== (result === "passed"))
            )
              return null;
            return (
              <Card
                key={s.student_id}
                mode="outlined"
                testID={`grades-row-${s.student_id}`}
              >
                <Card.Content style={{ gap: 6 }}>
                  <Row
                    style={{
                      justifyContent: "space-between",
                      alignItems: "center",
                    }}
                  >
                    <Text
                      variant="titleSmall"
                      style={{ flex: 1 }}
                      numberOfLines={1}
                    >
                      {s.full_name}
                    </Text>
                    {p?.complete ? (
                      <Text
                        testID={`grades-preview-${s.student_id}`}
                        style={{ color: p.ok ? GREEN : RED, fontWeight: "700" }}
                      >
                        {`Ø ${p.total} % · ${p.ok ? t("grades.exam_ok") : t("grades.exam_not_ok")}`}
                      </Text>
                    ) : null}
                  </Row>
                  <View style={styles.modules}>
                    {MODULES.map((m) => {
                      const low = p?.failing.includes(m);
                      return (
                        <View key={m} style={styles.cell}>
                          <Text
                            variant="labelSmall"
                            numberOfLines={1}
                            style={{ color: low ? RED : undefined }}
                          >
                            {t(`certs.skill_${m}`)}
                          </Text>
                          <TextInput
                            mode="outlined"
                            dense
                            keyboardType="decimal-pad"
                            accessibilityLabel={t(`certs.skill_${m}`)}
                            value={value(s.student_id, m, s.scores[m])}
                            editable={data.can_edit}
                            error={low}
                            right={
                              <TextInput.Affix
                                text={`/${maxOk ? maxN : "–"}`}
                              />
                            }
                            onChangeText={(v) =>
                              setEdits((x) => ({
                                ...x,
                                [s.student_id]: { ...x[s.student_id], [m]: v },
                              }))
                            }
                            testID={`grades-${s.student_id}-${m}`}
                          />
                        </View>
                      );
                    })}
                  </View>
                  {!s.pass.no_grades ? (
                    <Text
                      variant="bodySmall"
                      style={{ color: s.pass.ok ? GREEN : undefined }}
                      testID={`grades-course-${s.student_id}`}
                    >
                      {t("grades.course_line", {
                        pct:
                          s.pass.total_pct != null
                            ? Math.round(s.pass.total_pct)
                            : "–",
                        state:
                          s.status === "passed"
                            ? t("grades.already_passed")
                            : s.pass.ok
                              ? t("grades.course_ok")
                              : t("grades.course_not_ok"),
                      })}
                    </Text>
                  ) : null}
                </Card.Content>
              </Card>
            );
          })}

          {bad != null ? (
            <HelperText type="error">
              {t("grades.invalid", { value: bad, max: maxOk ? maxN : "–" })}
            </HelperText>
          ) : null}
          {incomplete.length > 0 ? (
            <HelperText type="error" testID="grades-incomplete">
              {t("exams.incomplete_rows", {
                names: incomplete
                  .map((id) => data.students.find((x) => x.student_id === id)?.full_name ?? id)
                  .join(", "),
              })}
            </HelperText>
          ) : null}
          {!maxOk ? (
            <HelperText type="error">{t("grades.max_invalid")}</HelperText>
          ) : null}
          {data.can_edit ? (
            <Button
              mode="contained"
              icon="content-save"
              disabled={!canSave}
              loading={busy}
              onPress={() => void save()}
              testID="grades-save"
            >
              {t("common.save")}
            </Button>
          ) : (
            <HelperText type="info" testID="grades-read-only">
              {t("grades.read_only")}
            </HelperText>
          )}
          {savedMsg && !Object.keys(edits).length ? (
            <HelperText type="info" testID="grades-saved">
              {savedMsg}
            </HelperText>
          ) : null}
          {error ? <HelperText type="error">{error}</HelperText> : null}
        </>
      )}
    </>
  );
}

const styles = StyleSheet.create({
  modules: { flexDirection: "row", flexWrap: "wrap", gap: 6 },
  cell: { flexGrow: 1, minWidth: 120, flexBasis: "22%" },
});
