import { router, Stack, useLocalSearchParams } from "expo-router";
import React, { useState } from "react";
import { useTranslation } from "react-i18next";
import { StyleSheet, View } from "react-native";
import {
  Button,
  Card,
  Checkbox,
  HelperText,
  IconButton,
  List,
  Text,
  TextInput,
} from "react-native-paper";

import {
  branchAlerts,
  type BranchKpis,
  branchMembershipId,
  growthPct,
  orgOverview,
  type PersonInput,
  personValid,
  removeBranchManager,
  setBranchManager,
} from "@/api/orgs";
import { useAuth } from "@/auth/AuthProvider";
import {
  AsyncView,
  Panel,
  Row,
  Screen,
  SectionTitle,
  StatCard,
  StatGrid,
  StatusChip,
} from "@/components/ui";
import {
  AlertList,
  BranchTrends,
  CompareTable,
  MethodSplit,
} from "@/features/org/BranchCompare";
import { NetworkShareCard } from "@/features/gaps/NetworkShareCard";
import { useAction } from "@/features/platform/useAction";
import { formatXAF } from "@/lib/format";
import { useAsync } from "@/lib/useAsync";
import { palette } from "@/theme";

function ManagerForm({
  centreId,
  onSaved,
}: {
  centreId: string;
  onSaved: () => void;
}) {
  const { t } = useTranslation();
  const [f, setF] = useState<PersonInput>({
    full_name: "",
    phone: "",
    email: "",
  });
  const [replace, setReplace] = useState(false);
  const a = useAction();
  return (
    <>
      <TextInput
        mode="outlined"
        dense
        label={t("common.name")}
        value={f.full_name}
        onChangeText={(v) => setF((x) => ({ ...x, full_name: v }))}
        testID={`mgr-name-${centreId}`}
      />
      <Row>
        <TextInput
          style={styles.flex}
          mode="outlined"
          dense
          label={t("common.phone")}
          value={f.phone}
          onChangeText={(v) => setF((x) => ({ ...x, phone: v }))}
          keyboardType="phone-pad"
          testID={`mgr-phone-${centreId}`}
        />
        <TextInput
          style={styles.flex}
          mode="outlined"
          dense
          label={t("common.email")}
          value={f.email}
          onChangeText={(v) => setF((x) => ({ ...x, email: v }))}
          autoCapitalize="none"
          testID={`mgr-email-${centreId}`}
        />
      </Row>
      <Checkbox.Item
        label={t("org.replace_managers")}
        status={replace ? "checked" : "unchecked"}
        onPress={() => setReplace(!replace)}
        testID={`mgr-replace-${centreId}`}
      />
      {a.error ? <HelperText type="error">{a.error}</HelperText> : null}
      <Button
        mode="contained-tonal"
        icon="account-tie"
        disabled={a.busy || !personValid(f)}
        loading={a.busy}
        testID={`mgr-save-${centreId}`}
        onPress={() =>
          void a
            .run(() => setBranchManager(centreId, f, replace))
            .then((id) => {
              if (!id) return;
              setF({ full_name: "", phone: "", email: "" });
              onSaved();
            })
        }
      >
        {t("org.add_manager")}
      </Button>
    </>
  );
}

/** Switch the app to a branch (own owner membership or the organisation entry) and go back to its home. */
function useOpenBranch() {
  const { memberships, setActive } = useAuth();
  return {
    can: (centreId: string) => !!branchMembershipId(memberships, centreId),
    open: async (centreId: string) => {
      const id = branchMembershipId(memberships, centreId);
      if (!id) return;
      await setActive(id);
      // back to the home tab underneath (it reloads for the new branch)
      if (router.canGoBack()) router.back();
      else router.replace("/home");
    },
  };
}

/** Branch managers of one branch: list, add, remove. Kept apart from the numbers. */
function ManagersCard({ b, onSaved }: { b: BranchKpis; onSaved: () => void }) {
  const { t } = useTranslation();
  const [adding, setAdding] = useState(false);
  const a = useAction();
  const ob = useOpenBranch();
  return (
    <Card
      mode="outlined"
      testID={`managers-${b.id}`}
      style={styles.managerCard}
    >
      <Card.Title
        title={b.name}
        subtitle={`${b.city} · ${t("org.classes_teachers")}: ${b.active_classes} / ${b.teachers}`}
        right={() =>
          b.status === "suspended" ? (
            <StatusChip
              label={t("platform.status.suspended")}
              color="#B3261E"
            />
          ) : null
        }
      />
      <Card.Content style={styles.gap}>
        {b.managers.length === 0 ? <Text>{t("org.no_manager")}</Text> : null}
        {b.managers.map((m) => (
          <List.Item
            key={m.membership_id}
            title={m.name}
            description={[
              m.phone,
              m.email,
              m.has_account ? null : t("staff.no_account"),
            ]
              .filter(Boolean)
              .join(" · ")}
            left={(p) => <List.Icon {...p} icon="account-tie" />}
            testID={`manager-${m.membership_id}`}
            right={() =>
              b.managers.length > 1 ? (
                <IconButton
                  icon="account-remove"
                  onPress={() =>
                    void a
                      .run(() => removeBranchManager(m.membership_id))
                      .then(onSaved)
                  }
                  testID={`manager-remove-${m.membership_id}`}
                />
              ) : null
            }
          />
        ))}
        {a.error ? <HelperText type="error">{a.error}</HelperText> : null}
        {adding ? (
          <ManagerForm
            centreId={b.id}
            onSaved={() => {
              setAdding(false);
              onSaved();
            }}
          />
        ) : null}
      </Card.Content>
      <Card.Actions style={styles.actions}>
        {!adding ? (
          <Button
            icon="account-plus"
            onPress={() => setAdding(true)}
            testID={`mgr-add-${b.id}`}
          >
            {t("org.add_manager")}
          </Button>
        ) : null}
        {ob.can(b.id) ? (
          <Button
            mode="contained"
            icon="swap-horizontal"
            testID={`branch-switch-${b.id}`}
            onPress={() => void ob.open(b.id)}
          >
            {t("org.open_branch")}
          </Button>
        ) : null}
      </Card.Actions>
    </Card>
  );
}

export default function OrgOverviewScreen() {
  const { t } = useTranslation();
  const { id } = useLocalSearchParams<{ id: string }>();
  const state = useAsync(() => orgOverview(id!), [id], !!id);
  const ob = useOpenBranch();
  return (
    <Screen
      testID="org-overview"
      refreshing={state.loading}
      onRefresh={state.reload}
    >
      <Stack.Screen
        options={{
          headerShown: true,
          title: state.data?.organisation.name ?? t("org.overview"),
        }}
      />
      <AsyncView state={state}>
        {(o) => {
          const growth = growthPct(
            Number(o.totals.income_month),
            Number(o.totals.income_prev_month),
          );
          const alerts = branchAlerts(o.branches);
          return (
            <>
              <Text variant="bodyMedium" style={styles.intro}>
                {t("org.intro")}
              </Text>
              <SectionTitle>
                {t("org.totals", { count: o.totals.branches })}
              </SectionTitle>
              <StatGrid>
                <StatCard
                  icon="account-group"
                  label={t("dashboard.active_students")}
                  value={o.totals.active_students}
                  testID="org-total-students"
                />
                <StatCard
                  icon="cash"
                  tone="good"
                  label={t("dashboard.income_month")}
                  value={`${formatXAF(o.totals.income_month)}${growth != null ? ` (${growth > 0 ? "+" : ""}${growth} %)` : ""}`}
                  testID="org-total-income"
                />
                <StatCard
                  icon="cash-clock"
                  tone="warn"
                  label={t("dashboard.unpaid")}
                  value={formatXAF(o.totals.unpaid_total)}
                />
                <StatCard
                  icon="alert-circle"
                  tone="bad"
                  label={t("dashboard.overdue")}
                  value={`${formatXAF(o.totals.overdue_total)} (${o.totals.overdue_students})`}
                />
                <StatCard
                  icon="calendar-check"
                  label={t("dashboard.attendance_rate")}
                  value={
                    o.totals.attendance_rate_30d != null
                      ? `${o.totals.attendance_rate_30d} %`
                      : "–"
                  }
                />
                <StatCard
                  icon="trophy"
                  label={t("dashboard.pass_rate")}
                  value={
                    o.totals.pass_rate != null ? `${o.totals.pass_rate} %` : "–"
                  }
                />
              </StatGrid>
              <Panel
                title={t("org.method.panel")}
                icon="cash-multiple"
                testID="org-methods"
              >
                <MethodSplit
                  m={o.totals.income_by_method}
                  testID="org-method-total"
                />
              </Panel>
              <Panel
                title={t("org.alerts.title")}
                icon="lightbulb-on-outline"
                testID="org-alerts"
              >
                <AlertList alerts={alerts} />
              </Panel>
              <Panel title={t("org.compare_title")} icon="table-large">
                <Text variant="bodySmall" style={styles.intro}>
                  {t("org.compare_hint")}
                </Text>
                <CompareTable
                  branches={o.branches}
                  onOpen={(b) => void ob.open(b.id)}
                />
              </Panel>
              <Panel title={t("org.trend_title")} icon="chart-bar">
                <BranchTrends branches={o.branches} />
              </Panel>
              <SectionTitle>{t("org.managers_title")}</SectionTitle>
              <View style={styles.managers}>
                {o.branches.map((b) => (
                  <ManagersCard key={b.id} b={b} onSaved={state.reload} />
                ))}
              </View>
              {o.branches.length > 1 ? (
                <NetworkShareCard
                  orgId={id!}
                  branches={o.branches.map((b) => ({ id: b.id, name: b.name }))}
                />
              ) : null}
            </>
          );
        }}
      </AsyncView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  gap: { gap: 8 },
  intro: { color: palette.muted },
  managers: { flexDirection: "row", flexWrap: "wrap", gap: 12 },
  managerCard: { flexGrow: 1, flexBasis: 320 },
  actions: { flexWrap: "wrap", gap: 8 },
});
