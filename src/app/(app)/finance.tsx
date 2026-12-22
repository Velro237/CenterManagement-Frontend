import { router, useFocusEffect } from "expo-router";
import React, { useEffect, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, Card, List, SegmentedButtons } from "react-native-paper";

import { type CollectPayment, getFinanceMonth } from "@/api/fees";
import { getOverdueList, getOwnerDashboard } from "@/api/finance";
import { listPaymentsFiltered } from "@/api/listFilters";
import type { PaymentMethod, PaymentRow } from "@/api/types";
import { useActive, useModule } from "@/auth/AuthProvider";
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
  Row,
  Screen,
  SectionTitle,
  StatCard,
  StatGrid,
} from "@/components/ui";
import { matchesSearch, periodRange, type Period } from "@/lib/filters";
import { formatDate, formatXAF } from "@/lib/format";
import { useOfflineQueue } from "@/lib/offline";
import type { Job } from "@/lib/offlineQueue";
import { openUrl } from "@/lib/open";
import { useAsync, useReloadOnReturn } from "@/lib/useAsync";
import { useRightStatus } from "@/features/staff/useRights";
import { usePages } from "@/lib/usePages";

export default function FinanceTab() {
  const { t } = useTranslation();
  const offlineQueue = useOfflineQueue();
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
  }, [offlineQueue]);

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
        {isOwner || seeFinance ? (
          <Button
            compact
            mode={isOwner ? "contained" : "text"}
            icon="tag-multiple-outline"
            testID="open-level-prices"
            onPress={() => router.push("/level-prices")}
          >
            {t("prices.open")}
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
                    {shown.map((r) => (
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
                  {paymentRows.map((p) => (
                    <List.Item
                      key={p.id}
                      testID="payment-row"
                      title={`${p.student?.full_name ?? ""} · ${formatXAF(p.amount)}`}
                      descriptionNumberOfLines={3}
                      description={`${t('payfees.result.' + p.provider_status)} · ${formatDate(p.paid_at)} · ${t(`payment.method_${p.method}`, { defaultValue: p.method })} · ${p.fee?.label ?? p.purpose}${p.reference ? ` · ${p.reference}` : ""}`}
                      left={(pp) => <List.Icon {...pp} icon="cash-check" />}
                      onPress={() => router.push({ pathname: "/student/[id]", params: { id: p.student_id, tab: "payments" } })}
                    />
                  ))}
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
