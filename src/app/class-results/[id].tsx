import { Stack, useLocalSearchParams } from "expo-router";
import React, { useState } from "react";
import { useTranslation } from "react-i18next";
import {
  Button,
  Card,
  Dialog,
  HelperText,
  Portal,
  Text,
  TextInput,
} from "react-native-paper";

import {
  classResults,
  confirmPromotion,
  decideAfterFail,
  nextActions,
  type ResultRow,
} from "@/api/assessments";
import { listClasses } from "@/api/classes";
import { useActive } from "@/auth/AuthProvider";
import {
  AsyncView,
  EmptyState,
  Row,
  Screen,
  StatusChip,
} from "@/components/ui";
import { Picker } from "@/features/common/Picker";
import { formatDate, formatXAF, isoDateFromToday } from "@/lib/format";
import { useAsync } from "@/lib/useAsync";

const pct = (v: number | null) => (v == null ? "–" : `${v} %`);

/** Course results: running and final totals, at-risk flags, result; the desk confirms promotion or decides retake / repeat. */
export default function ClassResultsScreen() {
  const { t } = useTranslation();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { centreId } = useActive();
  const state = useAsync(() => classResults(id), [id], !!id);
  const classes = useAsync(
    () => listClasses(centreId!),
    [centreId],
    !!centreId && !!state.data?.can_decide,
  );
  const [dlg, setDlg] = useState<{
    row: ResultRow;
    action: "promote" | "retake" | "repeat";
  } | null>(null);
  const [nextClass, setNextClass] = useState("");
  const [date, setDate] = useState(isoDateFromToday(14));
  const [msg, setMsg] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const current = classes.data?.find((c) => c.id === id);

  const submit = async () => {
    if (!dlg) return;
    setError(null);
    try {
      if (dlg.action === "promote") {
        const r = await confirmPromotion(
          dlg.row.enrolment_id,
          nextClass || null,
        );
        setMsg(
          r.first_instalment
            ? t("assess.promoted_fee", {
                name: dlg.row.full_name,
                label: r.first_instalment.label,
                amount: formatXAF(r.first_instalment.amount),
                date: formatDate(r.first_instalment.due_date),
              })
            : t("assess.promoted", { name: dlg.row.full_name }),
        );
      } else {
        await decideAfterFail(
          dlg.row.enrolment_id,
          dlg.action,
          dlg.action === "retake" ? date : null,
          dlg.action === "repeat" ? nextClass || null : null,
        );
        setMsg(t(`assess.decided_${dlg.action}`, { name: dlg.row.full_name }));
      }
      setDlg(null);
      await state.reload();
    } catch (e) {
      setError((e as Error).message);
    }
  };
  const options = (classes.data ?? [])
    .filter((c) => c.id !== id)
    .filter((c) =>
      dlg?.action === "repeat"
        ? c.level_id === current?.level_id
        : c.level_id !== current?.level_id,
    )
    .map((c) => ({ value: c.id, label: `${c.level?.name ?? ""} · ${c.name}` }));

  return (
    <Screen
      testID="results-screen"
      refreshing={state.loading}
      onRefresh={state.reload}
    >
      <Stack.Screen
        options={{ headerShown: true, title: t("assess.results") }}
      />
      <AsyncView state={state}>
        {(d) =>
          !d.enabled ? (
            <EmptyState title={t("assess.disabled")} />
          ) : (
            <>
              <Text testID="results-pass-mark">
                {t("assess.pass_mark_is", { pct: d.pass_mark })}
              </Text>
              {(d.students ?? []).map((r) => (
                <Card
                  key={r.enrolment_id}
                  mode="outlined"
                  testID={`result-${r.student_id}`}
                >
                  <Card.Title
                    title={r.full_name}
                    subtitle={`${t("assess.running")} ${pct(r.running_pct)} · ${t("assess.total")} ${pct(r.total_pct)}`}
                    right={() => (
                      <Row style={{ marginRight: 8 }}>
                        {r.at_risk && !r.result ? (
                          <StatusChip
                            label={t("assess.at_risk")}
                            color="#D97706"
                          />
                        ) : null}
                        {r.result ? (
                          <StatusChip
                            label={t(`assess.result_${r.result}`)}
                            color={
                              r.result === "passed" ? "#0F9D58" : "#DC2626"
                            }
                          />
                        ) : null}
                        {r.decision !== "pending" ? (
                          <StatusChip
                            label={t(`assess.decision_${r.decision}`)}
                            color="#2563EB"
                          />
                        ) : null}
                      </Row>
                    )}
                  />
                  {d.can_decide &&
                  nextActions(r, d.retake_rule, d.max_retakes).length ? (
                    <Card.Actions>
                      {nextActions(r, d.retake_rule, d.max_retakes).map((a) => (
                        <Button
                          key={a}
                          testID={`result-${a}-${r.student_id}`}
                          mode={a === "promote" ? "contained" : "outlined"}
                          onPress={() => {
                            setNextClass("");
                            setError(null);
                            setDlg({ row: r, action: a });
                          }}
                        >
                          {t(`assess.action_${a}`)}
                        </Button>
                      ))}
                    </Card.Actions>
                  ) : null}
                </Card>
              ))}
              {msg ? (
                <HelperText type="info" testID="results-msg">
                  {msg}
                </HelperText>
              ) : null}
            </>
          )
        }
      </AsyncView>
      <Portal>
        <Dialog visible={!!dlg} onDismiss={() => setDlg(null)}>
          <Dialog.Title>
            {dlg ? t(`assess.action_${dlg.action}`) : ""}
          </Dialog.Title>
          <Dialog.Content style={{ gap: 6 }}>
            <Text>{dlg?.row.full_name}</Text>
            {dlg?.action === "retake" ? (
              <TextInput
                testID="retake-date"
                label={t("common.date")}
                value={date}
                onChangeText={setDate}
              />
            ) : (
              <Picker
                testID="next-class"
                label={t(
                  dlg?.action === "repeat"
                    ? "assess.repeat_class"
                    : "assess.next_class",
                )}
                value={nextClass}
                options={options}
                onChange={setNextClass}
              />
            )}
            {dlg?.action === "promote" ? (
              <HelperText type="info">{t("assess.promote_hint")}</HelperText>
            ) : null}
            {error ? <HelperText type="error">{error}</HelperText> : null}
          </Dialog.Content>
          <Dialog.Actions>
            <Button onPress={() => setDlg(null)}>{t("common.cancel")}</Button>
            <Button testID="decision-save" onPress={() => void submit()}>
              {t("common.confirm")}
            </Button>
          </Dialog.Actions>
        </Dialog>
      </Portal>
    </Screen>
  );
}
