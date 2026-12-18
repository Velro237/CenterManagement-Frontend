import { Stack, useLocalSearchParams } from "expo-router";
import React, { useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, HelperText, Text, TextInput } from "react-native-paper";
import { StyleSheet, View } from "react-native";

import {
  assessmentSheet,
  importAssessmentScores,
  saveAssessmentScores,
  scoreRows,
} from "@/api/assessments";
import { AsyncView, Row, Screen } from "@/components/ui";
import { Picker } from "@/features/common/Picker";
import { formatDate } from "@/lib/format";
import { useAsync } from "@/lib/useAsync";

/** Score entry: one field per student (mini test) or per module (mid / final / mock); mini tests can take the scores of an app test. */
export default function AssessmentScreen() {
  const { t } = useTranslation();
  const { id } = useLocalSearchParams<{ id: string }>();
  const state = useAsync(() => assessmentSheet(id), [id], !!id);
  const [edits, setEdits] = useState<Record<string, Record<string, string>>>(
    {},
  );
  const [assignment, setAssignment] = useState("");
  const [msg, setMsg] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  // saved scores, overlaid with what the teacher typed since the last load
  const saved: Record<string, Record<string, string>> = Object.fromEntries(
    (state.data?.students ?? []).map((s) => [
      s.student_id,
      Object.fromEntries(
        Object.entries(s.scores).map(([k, v]) => [k, String(v)]),
      ),
    ]),
  );
  const values: Record<string, Record<string, string>> = { ...saved };
  for (const [sid, v] of Object.entries(edits))
    values[sid] = { ...saved[sid], ...v };
  const run = async (fn: () => Promise<{ students: number }>) => {
    setError(null);
    try {
      const r = await fn();
      setMsg(t("assess.scores_saved", { count: r.students }));
      await state.reload();
      setEdits({});
    } catch (e) {
      setError((e as Error).message);
    }
  };
  return (
    <Screen testID="assessment-screen">
      <Stack.Screen
        options={{ headerShown: true, title: t("assess.scores") }}
      />
      <AsyncView state={state}>
        {(d) => {
          const a = d.assessment;
          const cols = a.modules.length ? a.modules : ["total"];
          return (
            <>
              <Text variant="titleMedium">
                {a.class_name} — {a.label}
                {a.date ? ` · ${formatDate(a.date)}` : ""}
              </Text>
              <Text variant="bodySmall">
                {t("assess.max", { max: a.max_per_module })}
              </Text>
              {d.can_grade && a.modules.length === 0 && d.assignments.length ? (
                <Row>
                  <Picker
                    testID="assess-app-test"
                    label={t("assess.app_test")}
                    value={assignment}
                    options={d.assignments.map((x) => ({
                      value: x.id,
                      label: x.title,
                    }))}
                    onChange={setAssignment}
                  />
                  <Button
                    testID="assess-import"
                    disabled={!assignment}
                    onPress={() =>
                      void run(() => importAssessmentScores(a.id, assignment))
                    }
                  >
                    {t("assess.import")}
                  </Button>
                </Row>
              ) : null}
              <View style={styles.head}>
                <Text style={styles.name}> </Text>
                {cols.map((c) => (
                  <Text key={c} style={styles.cell}>
                    {c === "total"
                      ? t("assess.score")
                      : t(`assess.module.${c}`, { defaultValue: c })}
                  </Text>
                ))}
              </View>
              {d.students.map((s) => (
                <View
                  key={s.student_id}
                  style={styles.row}
                  testID={`score-row-${s.student_id}`}
                >
                  <Text style={styles.name} numberOfLines={1}>
                    {s.full_name}
                  </Text>
                  {cols.map((c) => (
                    <TextInput
                      key={c}
                      dense
                      testID={`score-${s.student_id}-${c}`}
                      style={styles.cell}
                      keyboardType="numeric"
                      editable={d.can_grade}
                      value={values[s.student_id]?.[c] ?? ""}
                      onChangeText={(v) =>
                        setEdits((x) => ({
                          ...x,
                          [s.student_id]: { ...x[s.student_id], [c]: v },
                        }))
                      }
                    />
                  ))}
                </View>
              ))}
              {d.can_grade ? (
                <Button
                  testID="assess-save"
                  mode="contained"
                  icon="content-save"
                  onPress={() =>
                    void run(() =>
                      saveAssessmentScores(a.id, scoreRows(a.modules, values)),
                    )
                  }
                >
                  {t("common.save")}
                </Button>
              ) : null}
              {msg ? (
                <HelperText type="info" testID="assess-saved">
                  {msg}
                </HelperText>
              ) : null}
              {error ? <HelperText type="error">{error}</HelperText> : null}
            </>
          );
        }}
      </AsyncView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  head: { flexDirection: "row", gap: 6, alignItems: "center" },
  row: {
    flexDirection: "row",
    gap: 6,
    alignItems: "center",
    paddingVertical: 2,
  },
  name: { flex: 1 },
  cell: { width: 64, textAlign: "center" },
});
