import MaterialCommunityIcons from "@expo/vector-icons/MaterialCommunityIcons";
import React, { useState } from "react";
import { useTranslation } from "react-i18next";
import {
  Pressable,
  ScrollView,
  StyleSheet,
  useWindowDimensions,
  View,
} from "react-native";
import { Chip, Text } from "react-native-paper";

import {
  type BranchAlert,
  type BranchKpis,
  type CompareKey,
  extremes,
  growthPct,
  type IncomeByMethod,
  sortBranches,
} from "@/api/orgs";
import { StatusChip } from "@/components/ui";
import { BarChart, compactXAF, monthLabel } from "@/features/polish/BarChart";
import { formatXAF } from "@/lib/format";
import { palette } from "@/theme";

const CASH = "#0F766E";
const MOBILE = "#F59E0B";
const OTHER = "#94A3B8";

const pct = (part: number, total: number) =>
  total > 0 ? Math.round((100 * part) / total) : 0;

/** One stacked bar: cash / mobile money / other, with amounts and shares. */
export function MethodSplit({
  m,
  compact = false,
  testID,
}: {
  m?: IncomeByMethod;
  compact?: boolean;
  testID?: string;
}) {
  const { t } = useTranslation();
  const cash = Number(m?.cash ?? 0);
  const mobile = Number(m?.mobile ?? 0);
  const other = Number(m?.other ?? 0);
  const total = cash + mobile + other;
  const parts = [
    { key: "cash", label: t("org.method.cash"), value: cash, color: CASH },
    {
      key: "mobile",
      label: t("org.method.mobile"),
      value: mobile,
      color: MOBILE,
    },
    { key: "other", label: t("org.method.other"), value: other, color: OTHER },
  ].filter((p) => p.value > 0 || p.key !== "other");
  return (
    <View style={styles.split} testID={testID}>
      <View style={styles.splitTrack}>
        {total > 0
          ? parts.map((p) =>
              p.value > 0 ? (
                <View
                  key={p.key}
                  style={{ flex: p.value, backgroundColor: p.color }}
                />
              ) : null,
            )
          : null}
      </View>
      {compact ? (
        <Text variant="labelSmall" style={styles.muted}>
          {total > 0
            ? `${t("org.method.cash_short")} ${pct(cash, total)} % · ${t("org.method.mobile_short")} ${pct(mobile, total)} %`
            : "–"}
        </Text>
      ) : (
        <View style={styles.legend}>
          {parts.map((p) => (
            <View
              key={p.key}
              style={styles.legendItem}
              testID={testID ? `${testID}-${p.key}` : undefined}
            >
              <View style={[styles.dot, { backgroundColor: p.color }]} />
              <Text variant="bodyMedium" style={styles.legendLabel}>
                {p.label}
              </Text>
              <Text variant="bodyMedium" style={styles.legendValue}>
                {formatXAF(p.value)} ({pct(p.value, total)} %)
              </Text>
            </View>
          ))}
          {m && (Number(m.momo) > 0 || Number(m.orange) > 0) ? (
            <Text variant="bodySmall" style={styles.muted}>
              {t("org.method.mobile_detail", {
                momo: formatXAF(Number(m.momo)),
                orange: formatXAF(Number(m.orange)),
              })}
            </Text>
          ) : null}
        </View>
      )}
    </View>
  );
}

/** Things the head should look at, from plain rules (see branchAlerts). */
export function AlertList({ alerts }: { alerts: BranchAlert[] }) {
  const { t } = useTranslation();
  if (alerts.length === 0)
    return (
      <View style={styles.alert} testID="org-alerts-none">
        <MaterialCommunityIcons
          name="check-circle-outline"
          size={20}
          color={palette.success}
        />
        <Text variant="bodyMedium">{t("org.alerts.none")}</Text>
      </View>
    );
  return (
    <View style={styles.gap}>
      {alerts.map((a, i) => (
        <View
          key={`${a.kind}-${a.branch}-${i}`}
          style={styles.alert}
          testID={`org-alert-${a.kind}`}
        >
          <MaterialCommunityIcons
            name={
              a.kind === "no_manager"
                ? "account-alert-outline"
                : "alert-outline"
            }
            size={20}
            color={palette.warning}
          />
          <Text variant="bodyMedium" style={styles.flex}>
            {t(`org.alerts.${a.kind}`, {
              name: a.branch,
              pct: "pct" in a ? Math.abs(a.pct) : 0,
            })}
          </Text>
        </View>
      ))}
    </View>
  );
}

const COLS: {
  key: CompareKey;
  label: string;
  width: number;
  lowIsBad: boolean;
}[] = [
  {
    key: "active_students",
    label: "dashboard.active_students",
    width: 100,
    lowIsBad: true,
  },
  {
    key: "income_month",
    label: "dashboard.income_month",
    width: 150,
    lowIsBad: true,
  },
  {
    key: "overdue_total",
    label: "dashboard.overdue",
    width: 130,
    lowIsBad: false,
  },
  {
    key: "attendance_rate_30d",
    label: "dashboard.attendance_rate",
    width: 110,
    lowIsBad: true,
  },
  {
    key: "pass_rate",
    label: "dashboard.pass_rate",
    width: 125,
    lowIsBad: true,
  },
];
const NAME_W = 190;
const METHOD_W = 170;

function cellText(b: BranchKpis, key: CompareKey): string {
  const v = b[key];
  if (v == null) return "–";
  if (key === "income_month" || key === "overdue_total")
    return formatXAF(Number(v));
  if (key === "active_students") return String(v);
  return `${v} %`;
}

/**
 * All branches side by side: one row per branch, best value green, weakest red (for overdue the other way round).
 * Scrolls sideways on a phone; a tap on a row opens that branch.
 */
export function CompareTable({
  branches,
  onOpen,
}: {
  branches: BranchKpis[];
  onOpen?: (b: BranchKpis) => void;
}) {
  const { t } = useTranslation();
  const [sort, setSort] = useState<CompareKey>("income_month");
  // a phone gets one block per branch instead of a wide table
  const narrow = useWindowDimensions().width < 720;
  const rows = sortBranches(branches, sort);
  const ext = Object.fromEntries(
    COLS.map((c) => [
      c.key,
      extremes(
        branches.map((b) => (b[c.key] == null ? null : Number(b[c.key]))),
      ),
    ]),
  );
  const tone = (key: CompareKey, v: number | null, lowIsBad: boolean) => {
    const e = ext[key];
    if (!e || v == null) return undefined;
    const good = lowIsBad ? v === e.max : v === e.min;
    const bad = lowIsBad ? v === e.min : v === e.max;
    return good ? palette.success : bad ? palette.danger : undefined;
  };
  return (
    <View style={styles.gap} testID="org-compare">
      <View style={styles.chips}>
        <Text variant="labelMedium" style={styles.muted}>
          {t("org.sort_by")}
        </Text>
        {COLS.map((c) => (
          <Chip
            key={c.key}
            compact
            selected={sort === c.key}
            showSelectedOverlay
            onPress={() => setSort(c.key)}
            testID={`org-sort-${c.key}`}
          >
            {t(c.label)}
          </Chip>
        ))}
      </View>
      {narrow ? (
        <View style={styles.gap}>
          {rows.map((b) => {
            const g = growthPct(
              Number(b.income_month),
              Number(b.income_prev_month),
            );
            return (
              <Pressable
                key={b.id}
                onPress={onOpen ? () => onOpen(b) : undefined}
                style={styles.block}
                testID={`branch-${b.id}`}
                accessibilityRole={onOpen ? "button" : undefined}
              >
                <View style={styles.blockHead}>
                  <View style={styles.flex}>
                    <Text
                      variant="titleSmall"
                      style={styles.bold}
                      numberOfLines={1}
                    >
                      {b.name}
                    </Text>
                    <Text variant="bodySmall" style={styles.muted}>
                      {b.city}
                    </Text>
                  </View>
                  {b.status === "suspended" ? (
                    <StatusChip
                      label={t("platform.status.suspended")}
                      color="#B3261E"
                    />
                  ) : null}
                  {onOpen ? (
                    <MaterialCommunityIcons
                      name="chevron-right"
                      size={22}
                      color={palette.muted}
                    />
                  ) : null}
                </View>
                {COLS.map((c) => {
                  const v = b[c.key] == null ? null : Number(b[c.key]);
                  const color = tone(c.key, v, c.lowIsBad);
                  return (
                    <View
                      key={c.key}
                      style={styles.kv}
                      testID={
                        c.key === "active_students"
                          ? `branch-students-${b.id}`
                          : undefined
                      }
                    >
                      <Text
                        variant="bodySmall"
                        style={[
                          styles.flex,
                          styles.muted,
                          sort === c.key && styles.sorted,
                        ]}
                      >
                        {t(c.label)}
                      </Text>
                      <Text
                        variant="bodyMedium"
                        style={[
                          styles.num,
                          styles.bold,
                          color ? { color } : null,
                        ]}
                      >
                        {cellText(b, c.key)}
                      </Text>
                      {c.key === "income_month" && g != null ? (
                        <Text
                          variant="labelSmall"
                          style={{
                            color: g >= 0 ? palette.success : palette.danger,
                          }}
                        >
                          {` ${g > 0 ? "+" : ""}${g} %`}
                        </Text>
                      ) : null}
                    </View>
                  );
                })}
                <MethodSplit
                  m={b.income_by_method}
                  compact
                  testID={`branch-method-${b.id}`}
                />
              </Pressable>
            );
          })}
        </View>
      ) : (
        <ScrollView horizontal showsHorizontalScrollIndicator>
          <View>
            <View style={[styles.tr, styles.th]}>
              <Text
                variant="labelMedium"
                style={[styles.headCell, { width: NAME_W }]}
              >
                {t("org.branch")}
              </Text>
              {COLS.map((c) => (
                <Text
                  key={c.key}
                  variant="labelMedium"
                  style={[
                    styles.headCell,
                    styles.num,
                    { width: c.width },
                    sort === c.key && styles.sorted,
                  ]}
                  numberOfLines={2}
                >
                  {t(c.label)}
                </Text>
              ))}
              <Text
                variant="labelMedium"
                style={[styles.headCell, { width: METHOD_W }]}
              >
                {t("org.method.title")}
              </Text>
            </View>
            {rows.map((b) => {
              const g = growthPct(
                Number(b.income_month),
                Number(b.income_prev_month),
              );
              return (
                <Pressable
                  key={b.id}
                  onPress={onOpen ? () => onOpen(b) : undefined}
                  style={(st) => [
                    styles.tr,
                    (st as { hovered?: boolean }).hovered && onOpen
                      ? styles.hover
                      : null,
                  ]}
                  testID={`branch-${b.id}`}
                  accessibilityRole={onOpen ? "button" : undefined}
                >
                  <View style={[styles.cell, { width: NAME_W }]}>
                    <Text
                      variant="bodyMedium"
                      style={styles.bold}
                      numberOfLines={1}
                    >
                      {b.name}
                    </Text>
                    <View style={styles.nameSub}>
                      <Text
                        variant="bodySmall"
                        style={styles.muted}
                        numberOfLines={1}
                      >
                        {b.city}
                      </Text>
                      {b.status === "suspended" ? (
                        <StatusChip
                          label={t("platform.status.suspended")}
                          color="#B3261E"
                        />
                      ) : null}
                    </View>
                  </View>
                  {COLS.map((c) => {
                    const v = b[c.key] == null ? null : Number(b[c.key]);
                    const color = tone(c.key, v, c.lowIsBad);
                    return (
                      <View
                        key={c.key}
                        style={[styles.cell, { width: c.width }]}
                        testID={
                          c.key === "active_students"
                            ? `branch-students-${b.id}`
                            : undefined
                        }
                      >
                        <Text
                          variant="bodyMedium"
                          style={[
                            styles.num,
                            styles.bold,
                            color ? { color } : null,
                          ]}
                        >
                          {cellText(b, c.key)}
                        </Text>
                        {c.key === "income_month" && g != null ? (
                          <Text
                            variant="labelSmall"
                            style={[
                              styles.num,
                              {
                                color:
                                  g >= 0 ? palette.success : palette.danger,
                              },
                            ]}
                          >
                            {t("org.vs_prev", {
                              pct: `${g > 0 ? "+" : ""}${g}`,
                            })}
                          </Text>
                        ) : null}
                        {c.key === "overdue_total" &&
                        Number(b.overdue_students) > 0 ? (
                          <Text
                            variant="labelSmall"
                            style={[styles.num, styles.muted]}
                          >
                            {t("org.students_count", {
                              count: Number(b.overdue_students),
                            })}
                          </Text>
                        ) : null}
                      </View>
                    );
                  })}
                  <View style={[styles.cell, { width: METHOD_W }]}>
                    <MethodSplit
                      m={b.income_by_method}
                      compact
                      testID={`branch-method-${b.id}`}
                    />
                  </View>
                </Pressable>
              );
            })}
          </View>
        </ScrollView>
      )}
      <View style={styles.chips}>
        <View style={[styles.dot, { backgroundColor: palette.success }]} />
        <Text variant="bodySmall" style={styles.muted}>
          {t("org.legend_best")}
        </Text>
        <View style={[styles.dot, { backgroundColor: palette.danger }]} />
        <Text variant="bodySmall" style={styles.muted}>
          {t("org.legend_worst")}
        </Text>
      </View>
    </View>
  );
}

/** Income of the last 6 months, one small chart per branch. */
export function BranchTrends({ branches }: { branches: BranchKpis[] }) {
  const { i18n } = useTranslation();
  return (
    <View style={styles.trends}>
      {branches.map((b) => (
        <View key={b.id} style={styles.trend} testID={`branch-trend-${b.id}`}>
          <Text variant="titleSmall" numberOfLines={1}>
            {b.name}
          </Text>
          <BarChart
            height={56}
            color={palette.brand}
            format={compactXAF}
            data={(b.income_by_month ?? []).map((m) => ({
              label: monthLabel(m.month, i18n.language),
              value: Number(m.amount),
            }))}
          />
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  gap: { gap: 8 },
  muted: { color: palette.muted },
  bold: { fontWeight: "600", color: palette.ink },
  num: { textAlign: "right", fontVariant: ["tabular-nums"] },
  split: { gap: 6 },
  splitTrack: {
    flexDirection: "row",
    height: 10,
    borderRadius: 5,
    overflow: "hidden",
    backgroundColor: "#EEF1F7",
  },
  legend: { gap: 4 },
  legendItem: { flexDirection: "row", alignItems: "center", gap: 8 },
  legendLabel: { flex: 1, color: palette.ink },
  legendValue: {
    fontVariant: ["tabular-nums"],
    fontWeight: "600",
    color: palette.ink,
  },
  dot: { width: 10, height: 10, borderRadius: 5 },
  alert: { flexDirection: "row", alignItems: "flex-start", gap: 8 },
  chips: {
    flexDirection: "row",
    flexWrap: "wrap",
    alignItems: "center",
    gap: 6,
  },
  tr: {
    flexDirection: "row",
    alignItems: "center",
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: palette.line,
    paddingVertical: 10,
  },
  th: { paddingVertical: 6 },
  hover: { backgroundColor: palette.brandSoft },
  headCell: { color: palette.muted, paddingHorizontal: 8 },
  sorted: { color: palette.brand, fontWeight: "700" },
  cell: { paddingHorizontal: 8, gap: 2 },
  nameSub: { flexDirection: "row", alignItems: "center", gap: 6 },
  block: {
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: palette.line,
    borderRadius: 12,
    padding: 12,
    gap: 6,
  },
  blockHead: { flexDirection: "row", alignItems: "center", gap: 8 },
  kv: { flexDirection: "row", alignItems: "baseline", gap: 6 },
  trends: { flexDirection: "row", flexWrap: "wrap", gap: 16 },
  trend: { flexGrow: 1, flexBasis: 260, gap: 4 },
});
