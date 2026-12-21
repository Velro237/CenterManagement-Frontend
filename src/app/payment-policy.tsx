import { Stack } from "expo-router";
import React, { useState } from "react";
import { useTranslation } from "react-i18next";
import {
  Button,
  Chip,
  HelperText,
  Switch,
  Text,
  TextInput,
} from "react-native-paper";

import {
  getPaymentPolicy,
  type PaymentPolicy,
  setPaymentPolicy,
} from "@/api/fees";
import { getOverdueList } from "@/api/finance";
import { useActive } from "@/auth/AuthProvider";
import { AsyncView, Row, Screen } from "@/components/ui";
import { useAsync } from "@/lib/useAsync";
import { errorText } from '@/lib/errors';

const SCOPES = ["app", "pass", "certificate"] as const;

/** Owner: reminders before / on the due date, overdue notice, optional reversible block. Never removes a student. */
export default function PaymentPolicyScreen() {
  const { t } = useTranslation();
  const { centreId } = useActive();
  const state = useAsync(
    () => getPaymentPolicy(centreId!),
    [centreId],
    !!centreId,
  );
  return (
    <Screen testID="policy-screen">
      <Stack.Screen options={{ headerShown: true, title: t("fees.policy") }} />
      <AsyncView state={state}>
        {(initial) => <PolicyForm initial={initial} centreId={centreId!} />}
      </AsyncView>
    </Screen>
  );
}

function PolicyForm({
  initial,
  centreId,
}: {
  initial: PaymentPolicy;
  centreId: string;
}) {
  const { t } = useTranslation();
  const [p, setP] = useState<PaymentPolicy>(initial);
  const overdue = useAsync(() => getOverdueList(centreId), [centreId], !!centreId);
  // switching the automatic block on hits every student already that late at the next nightly run
  const wouldBlock =
    p.block_after_days != null && overdue.data
      ? overdue.data.filter((r) => r.days_overdue >= (p.block_after_days ?? 0)).length
      : 0;
  const [msg, setMsg] = useState<string | null>(null);
  return (
    <>
      <TextInput
        testID="policy-before"
        mode="outlined"
        label={t("fees.remind_before")}
        keyboardType="number-pad"
        value={String(p.remind_before_days)}
        onChangeText={(v) =>
          setP({ ...p, remind_before_days: Number(v.replace(/\D/g, "")) || 0 })
        }
      />
      <Row style={{ justifyContent: "space-between" }}>
        <Text>{t("fees.remind_on_due")}</Text>
        <Switch
          value={p.remind_on_due}
          onValueChange={(v) => setP({ ...p, remind_on_due: v })}
        />
      </Row>
      <Row style={{ justifyContent: "space-between" }}>
        <Text>{t("fees.overdue_notice")}</Text>
        <Switch
          value={p.overdue_notice}
          onValueChange={(v) => setP({ ...p, overdue_notice: v })}
        />
      </Row>
      <Row style={{ justifyContent: "space-between" }}>
        <Text>{t("fees.auto_block")}</Text>
        <Switch
          testID="policy-block-switch"
          value={p.block_after_days != null}
          onValueChange={(v) => setP({ ...p, block_after_days: v ? 30 : null })}
        />
      </Row>
      {p.block_after_days != null ? (
        <>
          <TextInput
            testID="policy-block-days"
            mode="outlined"
            label={t("fees.block_after")}
            keyboardType="number-pad"
            value={String(p.block_after_days)}
            onChangeText={(v) =>
              setP({
                ...p,
                block_after_days: Number(v.replace(/\D/g, "")) || 1,
              })
            }
          />
          <Row style={{ flexWrap: "wrap", gap: 6 }}>
            {SCOPES.map((s) => (
              <Chip
                key={s}
                selected={p.block_scopes.includes(s)}
                onPress={() =>
                  setP({
                    ...p,
                    block_scopes: p.block_scopes.includes(s)
                      ? p.block_scopes.filter((x) => x !== s)
                      : [...p.block_scopes, s],
                  })
                }
              >
                {t(`fees.scope.${s}`)}
              </Chip>
            ))}
          </Row>
        </>
      ) : null}
      {p.block_after_days != null && wouldBlock > 0 && p.block_scopes.length > 0 ? (
        <HelperText type="error" testID="policy-block-impact">
          {t("fees.block_impact", { count: wouldBlock, days: p.block_after_days })}
        </HelperText>
      ) : null}
      <Text variant="titleSmall" style={{ marginTop: 8 }}>
        {t("fees.level_deadline")}
      </Text>
      <Row style={{ justifyContent: "space-between" }}>
        <Text style={{ flex: 1 }}>{t("fees.level_deadline_days")}</Text>
        <Switch
          testID="policy-level-deadline-switch"
          value={p.level_deadline_days != null}
          onValueChange={(v) => setP({ ...p, level_deadline_days: v ? 14 : null })}
        />
      </Row>
      {p.level_deadline_days != null ? (
        <TextInput
          testID="policy-level-deadline"
          mode="outlined"
          label={t("fees.level_deadline_days")}
          keyboardType="number-pad"
          value={String(p.level_deadline_days)}
          onChangeText={(v) => setP({ ...p, level_deadline_days: Math.min(120, Number(v.replace(/\D/g, "")) || 0) })}
        />
      ) : null}
      <HelperText type="info">{t("fees.level_deadline_hint")}</HelperText>
      <Row style={{ justifyContent: "space-between" }}>
        <Text style={{ flex: 1 }}>{t("fees.level_paid")}</Text>
        <Switch
          testID="policy-level-paid"
          value={p.level_paid_required ?? true}
          onValueChange={(v) => setP({ ...p, level_paid_required: v })}
        />
      </Row>
      <HelperText type="info">{t("fees.policy_hint")}</HelperText>
      {msg ? (
        <HelperText type="info" testID="policy-saved">
          {msg}
        </HelperText>
      ) : null}
      <Button
        testID="policy-save"
        mode="contained"
        disabled={p.block_after_days != null && p.block_scopes.length === 0}
        onPress={async () => {
          try {
            setP(await setPaymentPolicy(centreId, p));
            setMsg(t("common.saved"));
          } catch (e) {
            setMsg(errorText(t, e));
          }
        }}
      >
        {t("common.save")}
      </Button>
    </>
  );
}
