import { useFocusEffect } from "expo-router";
import React from "react";
import { useTranslation } from "react-i18next";
import { Card, HelperText, List } from "react-native-paper";

import { myAssessments } from "@/api/assessments";
import { useActive, useModule } from "@/auth/AuthProvider";
import { formatDate, isoDate } from "@/lib/format";
import { useAsync, useReloadOnFocus } from "@/lib/useAsync";

/** Student home: next assessment dates, running total and an at-risk hint. Hidden without the module or without a plan. */
export function MyAssessmentsCard() {
  const { t } = useTranslation();
  const { centreId } = useActive();
  const on = useModule("assessment_plan");
  const state = useAsync(
    () => myAssessments(centreId!),
    [centreId],
    !!centreId && on,
  );
  useReloadOnFocus(state.reload, useFocusEffect);
  if (!on || !state.data?.length) return null;
  const today = isoDate();
  return (
    <>
      {state.data.map((c) => {
        const next = c.items
          .filter((i) => i.status !== "graded" && (!i.date || i.date >= today))
          .slice(0, 3);
        return (
          <Card
            key={c.class_id}
            mode="outlined"
            testID={`my-assess-${c.class_id}`}
          >
            <Card.Title
              title={t("assess.my_title", { name: c.class_name })}
              subtitle={
                c.result
                  ? t(`assess.result_${c.result}`)
                  : t("assess.running_of", {
                      pct: c.running_pct ?? "–",
                      pass: c.pass_mark,
                    })
              }
            />
            {c.at_risk && !c.result ? (
              <HelperText type="error" testID="my-assess-risk">
                {t("assess.risk_hint", { pass: c.pass_mark })}
              </HelperText>
            ) : null}
            {next.map((i) => (
              <List.Item
                key={i.id}
                title={i.label}
                description={`${i.date ? formatDate(i.date) : t("assess.no_date")} · ${i.weight} %`}
                left={(p) => <List.Icon {...p} icon="calendar-star" />}
              />
            ))}
          </Card>
        );
      })}
    </>
  );
}
