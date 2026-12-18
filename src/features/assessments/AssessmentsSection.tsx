import { router } from "expo-router";
import React, { useState } from "react";
import { useTranslation } from "react-i18next";
import {
  Button,
  Dialog,
  HelperText,
  List,
  Portal,
  TextInput,
} from "react-native-paper";

import {
  classAssessments,
  generateClassAssessments,
  moveClassAssessment,
  type ClassAssessment,
} from "@/api/assessments";
import { SectionTitle, StatusChip } from "@/components/ui";
import { formatDate } from "@/lib/format";
import { useAsync } from "@/lib/useAsync";

export const KIND_ICON: Record<string, string> = {
  mini_test: "clipboard-check-outline",
  mid: "flag-checkered",
  final: "school-outline",
  mock: "file-document-edit-outline",
  retake: "restore",
};

/** Class page: assessment calendar from the level plan (module assessment_plan). Hidden when the module is off. */
export function AssessmentsSection({
  classId,
  canManage,
}: {
  classId: string;
  canManage: boolean;
}) {
  const { t } = useTranslation();
  const state = useAsync(() => classAssessments(classId), [classId]);
  const [move, setMove] = useState<ClassAssessment | null>(null);
  const [date, setDate] = useState("");
  const [reason, setReason] = useState("");
  const [msg, setMsg] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const d = state.data;
  if (!d?.enabled) return null;
  const run = async (fn: () => Promise<unknown>) => {
    setError(null);
    try {
      await fn();
      await state.reload();
      return true;
    } catch (e) {
      setError((e as Error).message);
      return false;
    }
  };
  const items = d.items ?? [];
  return (
    <>
      <SectionTitle
        right={
          <Button
            compact
            icon="chart-box-outline"
            testID="open-results"
            onPress={() => router.push(`/class-results/${classId}`)}
          >
            {t("assess.results")}
          </Button>
        }
      >
        {t("assess.calendar")}
      </SectionTitle>
      {!d.plan ? (
        <HelperText type="info" testID="assess-no-plan">
          {t("assess.no_plan")}
        </HelperText>
      ) : null}
      {d.plan && canManage && (items.length === 0 || d.outdated) ? (
        <Button
          testID="assess-generate"
          mode="outlined"
          icon="calendar-sync"
          style={{ alignSelf: "flex-start" }}
          onPress={() =>
            void run(async () => {
              const r = await generateClassAssessments(classId);
              setMsg(
                t("assess.generated", { created: r.created, kept: r.kept }),
              );
            })
          }
        >
          {items.length ? t("assess.update_calendar") : t("assess.generate")}
        </Button>
      ) : null}
      {items.map((a) => (
        <List.Item
          key={a.id}
          testID={`assess-${a.kind}-${a.seq}`}
          title={`${a.label}${a.for_student_name ? ` · ${a.for_student_name}` : ""}`}
          description={`${a.date ? formatDate(a.date) : t("assess.no_date")} · ${a.weight} %${a.moved ? ` · ${t("assess.moved")}` : ""}`}
          left={(p) => (
            <List.Icon {...p} icon={KIND_ICON[a.kind] ?? "clipboard-outline"} />
          )}
          right={() =>
            a.status === "graded" ? (
              <StatusChip
                label={t("assess.scored", { count: a.scored })}
                color="#0F9D58"
              />
            ) : canManage ? (
              <Button
                compact
                testID={`assess-move-${a.id}`}
                onPress={() => {
                  setMove(a);
                  setDate(a.date ?? "");
                  setReason("");
                }}
              >
                {t("assess.move")}
              </Button>
            ) : null
          }
          onPress={
            d.can_grade ? () => router.push(`/assessment/${a.id}`) : undefined
          }
        />
      ))}
      {msg ? (
        <HelperText type="info" testID="assess-msg">
          {msg}
        </HelperText>
      ) : null}
      {error && !move ? <HelperText type="error">{error}</HelperText> : null}
      <Portal>
        <Dialog visible={!!move} onDismiss={() => setMove(null)}>
          <Dialog.Title>
            {t("assess.move_title", { label: move?.label ?? "" })}
          </Dialog.Title>
          <Dialog.Content style={{ gap: 6 }}>
            <TextInput
              testID="assess-move-date"
              label={t("common.date")}
              value={date}
              onChangeText={setDate}
            />
            <TextInput
              testID="assess-move-reason"
              label={t("assess.reason")}
              value={reason}
              onChangeText={setReason}
            />
            {error ? <HelperText type="error">{error}</HelperText> : null}
          </Dialog.Content>
          <Dialog.Actions>
            <Button onPress={() => setMove(null)}>{t("common.cancel")}</Button>
            <Button
              testID="assess-move-save"
              disabled={
                !/^\d{4}-\d{2}-\d{2}$/.test(date) || reason.trim().length < 3
              }
              onPress={async () => {
                if (
                  move &&
                  (await run(() =>
                    moveClassAssessment(move.id, date, reason.trim()),
                  ))
                )
                  setMove(null);
              }}
            >
              {t("common.save")}
            </Button>
          </Dialog.Actions>
        </Dialog>
      </Portal>
    </>
  );
}
