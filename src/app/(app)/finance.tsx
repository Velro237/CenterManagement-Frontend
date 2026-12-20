import { router, useFocusEffect } from "expo-router";
import React, { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, Card, List, SegmentedButtons, Text } from "react-native-paper";

import { type CollectPayment, getFinanceMonth } from "@/api/fees";
import { getOverdueList, getOwnerDashboard, listPayments } from "@/api/finance";
import { useActive, useModule } from "@/auth/AuthProvider";
import { BarList } from "@/components/finance";
import {
  AsyncView,
  EmptyState,
  Row,
  Screen,
  SectionTitle,
  StatCard,
  StatGrid,
} from "@/components/ui";
import { formatDate, formatXAF } from "@/lib/format";
import { offlineQueue } from "@/lib/offline";
import type { Job } from "@/lib/offlineQueue";
import { openUrl } from "@/lib/open";
import { useAsync, useReloadOnReturn } from "@/lib/useAsync";
import { useRightStatus } from "@/features/staff/useRights";

export default function FinanceTab() {
  const { t } = useTranslation();
  const { centreId, role } = useActive();
  const deskPay = useModule("front_desk_payments");
  const isOwner = role === "owner";
  const seeFinanceState = useRightStatus("finance");
  const seeFinance = seeFinanceState === true;
  const [view, setView] = useState<"overdue" | "payments" | "summary">(
    "overdue",
  );
  const overdue = useAsync(
    () => getOverdueList(centreId!),
    [centreId],
    !!centreId && view === "overdue" && seeFinance,
  );
  useReloadOnReturn(overdue.reload, useFocusEffect);
  const payments = useAsync(
    () => listPayments(centreId!),
    [centreId],
    !!centreId && view === "payments",
  );
  useReloadOnReturn(payments.reload, useFocusEffect);
  const summary = useAsync(
    () => getOwnerDashboard(centreId!),
    [centreId],
    !!centreId && isOwner && view === "summary",
  );
  useReloadOnReturn(summary.reload, useFocusEffect);
  const month = useAsync(
    () => getFinanceMonth(centreId!),
    [centreId],
    !!centreId && isOwner && view === "summary",
  );
  useReloadOnReturn(month.reload, useFocusEffect);
  // payments taken offline and not yet on the server
  const [pending, setPending] = useState<Job<CollectPayment>[]>([]);
  useEffect(() => {
    const unsub = offlineQueue.subscribe((jobs) =>
      setPending(
        jobs.filter((j) => j.kind === "payment") as Job<CollectPayment>[],
      ),
    );
    return () => {
      unsub();
    };
  }, []);

  const buttons = [
    {
      value: "overdue",
      label: t("finance.overdue_list"),
      testID: "finance-overdue",
    },
    {
      value: "payments",
      label: t("finance.recent_payments"),
      testID: "finance-payments",
    },
    ...(isOwner
      ? [
          {
            value: "summary",
            label: t("dashboard.title"),
            testID: "finance-summary",
          },
        ]
      : []),
  ];

  return (
    <Screen testID="finance-screen">
      <Row style={{ flexWrap: "wrap", gap: 4 }}>
        {deskPay && seeFinance ? (
          <Button
            compact
            icon="cash-register"
            testID="open-till"
            onPress={() => router.push("/till")}
          >
            {t("fees.till")}
          </Button>
        ) : null}
        {isOwner ? (
          <>
            <Button
              compact
              mode="contained-tonal"
              icon="chart-box-outline"
              testID="open-revenue"
              onPress={() => router.push("/revenue")}
            >
              {t("revenue.open")}
            </Button>
            <Button
              compact
              icon="file-table-outline"
              testID="open-fee-plans"
              onPress={() => router.push("/fee-plans")}
            >
              {t("fees.plans")}
            </Button>
            <Button
              compact
              icon="bell-ring-outline"
              testID="open-policy"
              onPress={() => router.push("/payment-policy")}
            >
              {t("fees.policy")}
            </Button>
          </>
        ) : null}
      </Row>
      {pending.length ? (
        <Card
          mode="outlined"
          testID="pending-payments"
          style={{ borderColor: "#E65100" }}
        >
          <Card.Title
            title={t("fees.not_synced_count", { count: pending.length })}
            subtitle={t("fees.not_synced_hint")}
          />
          <Card.Content>
            {pending.map((j) => (
              <List.Item
                key={j.id}
                title={`${formatXAF(j.payload.amount)} · ${t(`payment.method_${j.payload.method}`, { defaultValue: j.payload.method })}`}
                description={[formatDate(j.payload.capturedAt), j.lastError]
                  .filter(Boolean)
                  .join(" · ")}
                onPress={() => router.push(`/student/${j.payload.studentId}`)}
                right={() =>
                  j.lastError ? (
                    <Button
                      compact
                      onPress={() => void offlineQueue.remove(j.id)}
                    >
                      {t("common.delete")}
                    </Button>
                  ) : null
                }
              />
            ))}
          </Card.Content>
          <Card.Actions>
            <Button onPress={() => void offlineQueue.flush()}>
              {t("offline.retry")}
            </Button>
          </Card.Actions>
        </Card>
      ) : null}
      <SegmentedButtons
        value={view}
        onValueChange={(v) => setView(v as typeof view)}
        buttons={buttons}
      />
      {view === "overdue" && seeFinanceState === false ? <EmptyState icon="lock-outline" title={t("errors.right_missing")} /> : null}
      {view === "overdue" && seeFinance ? (
        <AsyncView state={overdue}>
          {(rows) =>
            rows.length === 0 ? (
              <EmptyState
                title={t("finance.no_overdue")}
                icon="check-circle-outline"
              />
            ) : (
              <>
                <Text variant="bodyMedium">
                  {rows.length} ·{" "}
                  {formatXAF(rows.reduce((s, r) => s + r.overdue_amount, 0))}
                </Text>
                {rows.map((r) => (
                  <List.Item
                    key={r.student_id}
                    testID="overdue-row"
                    title={`${r.full_name} · ${formatXAF(r.overdue_amount)}`}
                    titleNumberOfLines={2}
                    descriptionNumberOfLines={3}
                    description={`${r.classes ?? ""} · ${t("finance.days_late", { count: r.days_overdue })} · ${r.phone ?? ""}`}
                    onPress={() => router.push(`/student/${r.student_id}`)}
                    right={() =>
                      r.whatsapp_url ? (
                        <Button
                          testID="whatsapp-remind"
                          icon="whatsapp"
                          mode="contained-tonal"
                          compact
                          onPress={() => void openUrl(r.whatsapp_url!)}
                        >
                          {t("finance.remind")}
                        </Button>
                      ) : null
                    }
                  />
                ))}
              </>
            )
          }
        </AsyncView>
      ) : null}
      {view === "payments" ? (
        <AsyncView state={payments}>
          {(rows) => (
            <>
              {rows.map((p) => (
                <List.Item
                  key={p.id}
                  title={`${p.student?.full_name ?? ""} · ${formatXAF(p.amount)}`}
                  description={`${formatDate(p.paid_at)} · ${t(`payment.method_${p.method}`, { defaultValue: p.method })} · ${p.fee?.label ?? p.purpose}`}
                  left={(pp) => <List.Icon {...pp} icon="cash-check" />}
                  onPress={() => router.push(`/student/${p.student_id}`)}
                />
              ))}
            </>
          )}
        </AsyncView>
      ) : null}
      {view === "summary" && isOwner ? (
        <AsyncView state={month}>
          {(m) => (
            <>
              <SectionTitle>{t("fees.this_month")}</SectionTitle>
              <StatGrid>
                <StatCard
                  testID="month-expected"
                  label={t("fees.expected")}
                  value={formatXAF(m.expected)}
                />
                <StatCard
                  testID="month-collected"
                  label={t("fees.collected")}
                  value={formatXAF(m.collected)}
                  tone="good"
                />
                <StatCard
                  label={t("dashboard.overdue")}
                  value={formatXAF(m.overdue_total)}
                  tone="bad"
                />
                {m.blocked_students ? (
                  <StatCard
                    label={t("fees.blocked_students")}
                    value={m.blocked_students}
                    tone="warn"
                  />
                ) : null}
              </StatGrid>
              {m.overdue_by_class.length ? (
                <>
                  <SectionTitle>{t("fees.overdue_by_class")}</SectionTitle>
                  <BarList
                    items={m.overdue_by_class.map((c) => ({
                      label: `${c.class} (${c.students})`,
                      value: Number(c.overdue_amount),
                    }))}
                  />
                </>
              ) : null}
            </>
          )}
        </AsyncView>
      ) : null}
      {view === "summary" && isOwner ? (
        <AsyncView state={summary}>
          {(d) => (
            <>
              <StatGrid>
                <StatCard
                  label={t("dashboard.income_month")}
                  value={formatXAF(d.income_month)}
                  tone="good"
                />
                <StatCard
                  label={t("dashboard.income_prev")}
                  value={formatXAF(d.income_prev_month)}
                />
                <StatCard
                  label={t("dashboard.unpaid")}
                  value={formatXAF(d.unpaid_total)}
                  tone="warn"
                />
                <StatCard
                  label={t("dashboard.overdue")}
                  value={formatXAF(d.overdue_total)}
                  tone="bad"
                />
              </StatGrid>
              <SectionTitle>{t("dashboard.income_by_level")}</SectionTitle>
              <BarList
                items={d.income_by_level.map((l) => ({
                  label: l.level,
                  value: Number(l.amount),
                }))}
              />
              <SectionTitle>{t("finance.by_method")}</SectionTitle>
              <BarList
                items={Object.entries(d.income_by_method).map(([k, v]) => ({
                  label: t(`payment.method_${k}`, { defaultValue: k }),
                  value: Number(v),
                }))}
              />
            </>
          )}
        </AsyncView>
      ) : null}
    </Screen>
  );
}
