import { router, useFocusEffect } from "expo-router";
import React, { useEffect, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { StyleSheet, View } from "react-native";
import { Button, Card, List, SegmentedButtons, Text } from "react-native-paper";

import { type CollectPayment, type FinanceMonth, getFinanceMonth } from "@/api/fees";
import { getOverdueList, getOwnerDashboard } from "@/api/finance";
import { listPaymentsFiltered } from "@/api/listFilters";
import type { OwnerDashboard, PaymentMethod, PaymentRow } from "@/api/types";
import { useActive, useFeature, useModule } from "@/auth/AuthProvider";
import { DataTable } from "@/components/DataTable";
import { BarList } from "@/components/finance";
import {
  ChipFilter,
  countActive,
  FilterBar,
  PeriodFilter,
} from "@/components/filters";
import {
  AsyncView,
  EmptyState,
  ErrorView,
  Panel,
  Screen,
  StatCard,
  StatGrid,
  StatusChip,
} from "@/components/ui";
import { matchesSearch, periodRange, type Period } from "@/lib/filters";
import { formatDate, formatXAF } from "@/lib/format";
import { useOfflineQueue } from "@/lib/offline";
import type { Job } from "@/lib/offlineQueue";
import { openUrl } from "@/lib/open";
import { useAsync, useReloadOnReturn } from "@/lib/useAsync";
import { FinanceNav } from "@/features/finance/FinanceNav";
import { useRight, useRightStatus } from "@/features/staff/useRights";
import { usePages } from "@/lib/usePages";
import { palette, spacing } from "@/theme";

export default function FinanceTab() {
  const { t } = useTranslation();
  const offlineQueue = useOfflineQueue();
  const { centreId, role } = useActive();
  const deskPay = useModule("front_desk_payments");
  const isOwner = role === "owner";
  const seeFinanceState = useRightStatus("finance");
  const seeFinance = seeFinanceState === true;
  const canPrice = useRight("prices");
  const hasPayroll = useFeature("payroll");
  const [view, setView] = useState<"overdue" | "payments" | "summary">(
    isOwner ? "summary" : "overdue",
  );
  const overdue = useAsync(
    () => getOverdueList(centreId!),
    [centreId],
    !!centreId && (view === "overdue" || !isOwner) && seeFinance,
  );
  useReloadOnReturn(overdue.reload, useFocusEffect);
  // overdue list: search, class and how late
  const [oq, setOq] = useState("");
  const [oClass, setOClass] = useState<string | null>(null);
  const [oLate, setOLate] = useState<"7" | "30" | "60" | null>(null);
  const overdueClasses = useMemo(() => {
    const names = new Set<string>();
    for (const r of overdue.data ?? [])
      for (const c of (r.classes ?? "").split(", "))
        if (c.trim()) names.add(c.trim());
    return [...names]
      .sort((a, b) => a.localeCompare(b, undefined, { numeric: true }))
      .map((c) => ({ value: c, label: c }));
  }, [overdue.data]);
  // payments: search by student, method and period, paged on the server
  const [pSearch, setPSearch] = useState("");
  const [pQuery, setPQuery] = useState("");
  const [pMethod, setPMethod] = useState<PaymentMethod | null>(null);
  const [pPeriod, setPPeriod] = useState<Period>("all");
  useEffect(() => {
    const timer = setTimeout(() => setPQuery(pSearch.trim()), 250);
    return () => clearTimeout(timer);
  }, [pSearch]);
  const pFilter = useMemo(() => {
    const r = periodRange(pPeriod);
    return {
      search: pQuery,
      method: pMethod,
      from: r?.[0] ?? null,
      to: r?.[1] ?? null,
    };
  }, [pQuery, pMethod, pPeriod]);
  const { state: payments, rows: paymentRows, hasMore: paymentsMore, loadMore: loadMorePayments, moreError, loadingMore } = usePages<PaymentRow>(
    (page) => listPaymentsFiltered(centreId!, pFilter, page),
    [centreId, pFilter],
    !!centreId && view === "payments" && seeFinance,
    (p) => p.id,
  );
  useReloadOnReturn(payments.reload, useFocusEffect);
  const summary = useAsync(
    () => getOwnerDashboard(centreId!),
    [centreId],
    !!centreId && isOwner,
  );
  useReloadOnReturn(summary.reload, useFocusEffect);
  const month = useAsync(
    () => getFinanceMonth(centreId!),
    [centreId],
    !!centreId && isOwner,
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
  }, [offlineQueue]);

  const buttons = [
    ...(isOwner
      ? [
          {
            value: "summary",
            label: t("dashboard.title"),
            testID: "finance-summary",
          },
        ]
      : []),
    {
      value: "overdue",
      label: t("fin.tab_overdue"),
      testID: "finance-overdue",
    },
    {
      value: "payments",
      label: t("fin.tab_payments"),
      testID: "finance-payments",
    },
  ];

  return (
    <Screen testID="finance-screen">
      {isOwner ? (
        <OwnerFigures month={month.data} totals={summary.data} />
      ) : seeFinance && overdue.data ? (
        <StatGrid>
          <StatCard
            icon="alert-circle-outline"
            label={t("dashboard.overdue")}
            value={formatXAF(overdue.data.reduce((n, r) => n + r.overdue_amount, 0))}
            tone={overdue.data.length ? "bad" : undefined}
          />
          <StatCard
            icon="account-alert-outline"
            label={t("dashboard.overdue_students")}
            value={overdue.data.length}
          />
        </StatGrid>
      ) : null}
      <FinanceNav
        groups={[
          {
            title: t("fin.group_daily"),
            links: [
              ...(deskPay && seeFinance
                ? [{ title: t("fees.till"), icon: "cash-register", href: "/till" as const, testID: "open-till" }]
                : []),
              ...(isOwner
                ? [{ title: t("wallet.title"), icon: "wallet-outline", href: "/wallet" as const, testID: "open-wallet" }]
                : []),
            ],
          },
          {
            title: t("fin.group_analysis"),
            links: isOwner
              ? [
                  { title: t("revenue.open"), icon: "chart-box-outline", href: "/revenue" as const, testID: "open-revenue" },
                  ...(hasPayroll
                    ? [{ title: t("fin.payroll"), icon: "cash-multiple", href: "/payroll" as const, testID: "open-payroll" }]
                    : []),
                ]
              : [],
          },
          {
            title: t("fin.group_rules"),
            links: [
              ...(isOwner || seeFinance || canPrice
                ? [{ title: t("prices.open"), icon: "tag-multiple-outline", href: "/level-prices" as const, testID: "open-level-prices" }]
                : []),
              ...(isOwner
                ? [
                    { title: t("fees.plans"), icon: "file-table-outline", href: "/fee-plans" as const, testID: "open-fee-plans" },
                    { title: t("fees.policy"), icon: "bell-ring-outline", href: "/payment-policy" as const, testID: "open-policy" },
                  ]
                : []),
            ],
          },
        ]}
      />
      {pending.length && deskPay ? (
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
      {seeFinanceState === false ? (
        <EmptyState icon="lock-outline" title={t("errors.right_missing")} />
      ) : null}
      {view === "overdue" && seeFinance ? (
        <AsyncView state={overdue}>
          {(rows) =>
            rows.length === 0 ? (
              <EmptyState
                title={t("finance.no_overdue")}
                icon="check-circle-outline"
              />
            ) : (
              (() => {
                const shown = rows.filter(
                  (r) =>
                    matchesSearch(oq, r.full_name, r.phone, r.classes) &&
                    (!oClass ||
                      (r.classes ?? "").split(", ").includes(oClass)) &&
                    (!oLate || r.days_overdue >= Number(oLate)),
                );
                return (
                  <>
                    <FilterBar
                      testID="overdue-filters"
                      placeholder={t("filters.search_students")}
                      search={oq}
                      onSearch={setOq}
                      active={countActive(oClass, oLate)}
                      onReset={() => {
                        setOClass(null);
                        setOLate(null);
                        setOq("");
                      }}
                      resultText={`${shown.length} · ${formatXAF(shown.reduce((s, r) => s + r.overdue_amount, 0))}`}
                    >
                      <ChipFilter
                        label={t("common.class")}
                        testID="overdue-filter-class"
                        value={oClass}
                        onChange={setOClass}
                        options={overdueClasses}
                      />
                      <ChipFilter
                        label={t("filters.late_by")}
                        testID="overdue-filter-late"
                        value={oLate}
                        onChange={setOLate}
                        options={(["7", "30", "60"] as const).map((d) => ({
                          value: d,
                          label: t("filters.late_more", { count: Number(d) }),
                        }))}
                      />
                    </FilterBar>
                    {shown.length === 0 ? (
                      <EmptyState
                        title={t("filters.no_match")}
                        icon="filter-remove-outline"
                      />
                    ) : null}
                    {shown.length ? (
                      <DataTable
                        rows={shown}
                        rowKey={(r) => r.student_id}
                        rowTestID="overdue-row"
                        onPress={(r) => router.push({ pathname: "/student/[id]", params: { id: r.student_id, tab: "payments" } })}
                        columns={[
                          { key: "name", label: t("common.name"), flex: 2, phone: "title", cell: (r) => r.full_name },
                          { key: "class", label: t("common.class"), flex: 2, cell: (r) => r.classes || "—" },
                          {
                            key: "late",
                            label: t("fin.late"),
                            flex: 1.1,
                            cell: (r) => (
                              <StatusChip
                                label={t("fin.days", { count: r.days_overdue })}
                                color={r.days_overdue >= 30 ? palette.danger : palette.warning}
                              />
                            ),
                          },
                          { key: "phone", label: t("common.phone"), flex: 1.7, cell: (r) => r.phone || "—" },
                          { key: "amount", label: t("dashboard.overdue"), flex: 1.3, align: "right", phone: "value", cell: (r) => formatXAF(r.overdue_amount) },
                          { key: "balance", label: t("fin.balance"), flex: 1.3, align: "right", phone: false, cell: (r) => formatXAF(r.balance) },
                        ]}
                        action={{
                          label: "",
                          flex: 1.6,
                          render: (r) =>
                            r.whatsapp_url ? (
                              <Button testID="whatsapp-remind" icon="whatsapp" mode="contained-tonal" compact onPress={() => void openUrl(r.whatsapp_url!)}>
                                {t("fin.remind")}
                              </Button>
                            ) : null,
                        }}
                      />
                    ) : null}
                  </>
                );
              })()
            )
          }
        </AsyncView>
      ) : null}
      {view === "payments" && seeFinance ? (
        <>
          <FilterBar
            testID="payments-filters"
            placeholder={t("filters.search_students")}
            search={pSearch}
            onSearch={(v) => {
              setPSearch(v);
              if (!v) {
                setPQuery("");
              }
            }}
            onSubmit={() => {
              setPQuery(pSearch.trim());
            }}
            active={countActive(pMethod, pPeriod)}
            onReset={() => {
              setPMethod(null);
              setPPeriod("all");
            }}
            resultText={
              payments.data
                ? paymentsMore
                  ? `${paymentRows.length}+`
                  : `${paymentRows.length} · ${formatXAF(paymentRows.reduce((s, p) => p.provider_status === 'paid' ? s + Number(p.amount) : s, 0))}`
                : undefined
            }
          >
            <ChipFilter
              label={t("filters.method")}
              testID="payments-filter-method"
              value={pMethod}
              onChange={(v) => {
                setPMethod(v);
              }}
              options={(
                ["cash", "momo", "orange", "mock", "other"] as const
              ).map((m) => ({
                value: m,
                label: t(`payment.method_${m}`),
              }))}
            />
            <PeriodFilter
              testID="payments-filter-period"
              value={pPeriod}
              onChange={(p) => {
                setPPeriod(p);
              }}
            />
          </FilterBar>
          <AsyncView state={payments}>
            {() =>
              paymentRows.length === 0 ? (
                <EmptyState
                  title={t("filters.no_match")}
                  icon="filter-remove-outline"
                />
              ) : (
                <>
                  <DataTable
                    rows={paymentRows}
                    rowKey={(p) => p.id}
                    rowTestID="payment-row"
                    onPress={(p) => router.push({ pathname: "/student/[id]", params: { id: p.student_id, tab: "payments" } })}
                    columns={[
                      { key: "date", label: t("common.date"), flex: 1, cell: (p) => formatDate(p.paid_at) },
                      { key: "name", label: t("common.name"), flex: 1.8, phone: "title", cell: (p) => p.student?.full_name ?? "" },
                      { key: "for", label: t("fin.purpose"), flex: 1.8, cell: (p) => p.fee?.label ?? p.purpose },
                      {
                        key: "method",
                        label: t("filters.method"),
                        flex: 1.3,
                        cell: (p) => t(`payment.method_${p.method}`, { defaultValue: p.method }) + (p.reference ? ` · ${p.reference}` : ""),
                      },
                      {
                        key: "status",
                        label: t("fin.status"),
                        flex: 1.2,
                        cell: (p) => (
                          <StatusChip
                            label={t(`payfees.result.${p.provider_status}`)}
                            color={p.provider_status === "paid" ? palette.success : p.provider_status === "pending" ? palette.warning : palette.danger}
                          />
                        ),
                      },
                      { key: "amount", label: t("common.amount"), flex: 1.2, align: "right", phone: "value", cell: (p) => formatXAF(p.amount) },
                    ]}
                  />
                  {moreError ? <ErrorView error={moreError} onRetry={loadMorePayments} /> : paymentsMore ? (
                    <Button
                      onPress={() => void loadMorePayments()}
                      loading={loadingMore}
                      disabled={loadingMore || payments.loading}
                      testID="payments-more"
                    >
                      {t("common.load_more")}
                    </Button>
                  ) : null}
                </>
              )
            }
          </AsyncView>
        </>
      ) : null}
      {view === "summary" && isOwner ? (
        <AsyncView state={{ ...summary, error: summary.error ?? month.error, reload: () => { void month.reload(); return summary.reload(); } }}>
          {(d) => {
            const late = month.data?.overdue_by_class ?? [];
            return (
              <View style={styles.panels}>
                <Panel title={t("fees.overdue_by_class")} icon="account-alert-outline" style={styles.panel}>
                  {late.length ? (
                    <BarList labelWidth={130} items={late.map((c) => ({ label: `${c.class} (${c.students})`, value: Number(c.overdue_amount) }))} />
                  ) : (
                    <Text variant="bodySmall" style={styles.muted}>{t("finance.no_overdue")}</Text>
                  )}
                </Panel>
                <Panel title={t("dashboard.income_by_level")} icon="stairs" style={styles.panel}>
                  {d.income_by_level.length ? (
                    <BarList items={d.income_by_level.map((l) => ({ label: l.level, value: Number(l.amount) }))} />
                  ) : (
                    <Text variant="bodySmall" style={styles.muted}>{t("revenue.none")}</Text>
                  )}
                </Panel>
                <Panel title={t("finance.by_method")} icon="credit-card-outline" style={styles.panel}>
                  {Object.keys(d.income_by_method).length ? (
                    <BarList
                      labelWidth={110}
                      items={Object.entries(d.income_by_method).map(([k, v]) => ({ label: t(`payment.method_${k}`, { defaultValue: k }), value: Number(v) }))}
                    />
                  ) : (
                    <Text variant="bodySmall" style={styles.muted}>{t("revenue.none")}</Text>
                  )}
                </Panel>
              </View>
            );
          }}
        </AsyncView>
      ) : null}
    </Screen>
  );
}

/** The four figures the owner looks at first, always on top whatever tab is open. */
function OwnerFigures({ month, totals }: { month?: FinanceMonth; totals?: OwnerDashboard }) {
  const { t } = useTranslation();
  const xaf = (n: number | undefined) => (n == null ? "…" : formatXAF(n));
  const rate = month && month.expected > 0 ? Math.round((month.expected_paid / month.expected) * 100) : null;
  return (
    <StatGrid>
      <StatCard
        testID="month-collected"
        icon="cash-check"
        label={t("fin.collected_month")}
        value={xaf(month?.collected)}
        tone="good"
        hint={totals ? t("fin.previous", { amount: formatXAF(totals.income_prev_month) }) : undefined}
      />
      <StatCard
        testID="month-expected"
        icon="calendar-month-outline"
        label={t("fin.expected_month")}
        value={xaf(month?.expected)}
        hint={rate == null ? undefined : t("fin.paid_share", { count: rate })}
      />
      <StatCard icon="cash-clock" label={t("fin.open_total")} value={xaf(totals?.unpaid_total)} tone="warn" />
      <StatCard
        icon="alert-circle-outline"
        label={t("dashboard.overdue")}
        value={xaf(totals?.overdue_total)}
        tone={totals && totals.overdue_total > 0 ? "bad" : undefined}
        hint={
          totals
            ? [t("fin.students", { count: totals.overdue_students }), month?.blocked_students ? t("fin.blocked", { count: month.blocked_students }) : null].filter(Boolean).join(" · ")
            : undefined
        }
      />
    </StatGrid>
  );
}

const styles = StyleSheet.create({
  panels: { flexDirection: "row", flexWrap: "wrap", gap: spacing.md },
  panel: { flexGrow: 1, flexBasis: 400 },
  muted: { color: palette.muted },
});
