import { Stack } from "expo-router";
import React, { useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, Card, HelperText, Text, TextInput } from "react-native-paper";

import { closeTill, getTillReport } from "@/api/fees";
import { useActive } from "@/auth/AuthProvider";
import { AsyncView, EmptyState, Screen, StatusChip } from "@/components/ui";
import { formatXAF } from "@/lib/format";
import { useAsync } from "@/lib/useAsync";
import { errorText } from '@/lib/errors';
import { useRightStatus } from "@/features/staff/useRights";

/** Closing of the till: what each staff member took today, and the counted cash. Front desk sees only their own. */
export default function TillScreen() {
  const { t } = useTranslation();
  const { centreId, profileId } = useActive();
  const allowedState = useRightStatus("finance");
  const allowed = allowedState === true;
  const report = useAsync(
    () => getTillReport(centreId!),
    [centreId],
    !!centreId && allowed,
  );
  const [counted, setCounted] = useState("");
  const [note, setNote] = useState("");
  const [error, setError] = useState<string | null>(null);
  const mine = report.data?.staff.find((s) => s.staff_id === profileId);
  // money taken (or cancelled) after closing: the till is counted once more
  const reopen = !!mine?.closing && mine.closing.expected_cash !== mine.cash;

  return (
    <Screen
      testID="till-screen"
      refreshing={report.loading}
      onRefresh={report.reload}
    >
      <Stack.Screen options={{ headerShown: true, title: t("fees.till") }} />
      {allowedState === false ? <EmptyState icon="lock-outline" title={t("errors.right_missing")} /> : null}
      {allowed ? <AsyncView state={report}>
        {(r) => (
          <>
            {r.staff.length === 0 ? (
              <EmptyState icon="cash-register" title={t("fees.till_empty")} />
            ) : null}
            {r.staff.map((s) => (
              <Card key={s.staff_id} mode="outlined" testID="till-staff">
                <Card.Title
                  title={s.name ?? ""}
                  subtitle={`${s.count} · ${formatXAF(s.total)}`}
                />
                <Card.Content style={{ gap: 4 }}>
                  {Object.entries(s.by_method).map(([m, v]) => (
                    <Text key={m}>
                      {t(`payment.method_${m}`, { defaultValue: m })} :{" "}
                      {formatXAF(v)}
                    </Text>
                  ))}
                  {s.closing ? (
                    <StatusChip
                      label={`${t("fees.closed")} · ${t("fees.counted")} ${formatXAF(s.closing.counted_cash)} · ${t("fees.difference")} ${formatXAF(s.closing.difference)}`}
                      color={s.closing.difference === 0 ? "#0F9D58" : "#C62828"}
                    />
                  ) : null}
                </Card.Content>
              </Card>
            ))}
            {!mine?.closing || reopen ? (
              <Card mode="contained">
                <Card.Title
                  title={t("fees.close_till")}
                  subtitle={`${t("fees.expected_cash")} : ${formatXAF(mine?.cash ?? 0)}`}
                />
                <Card.Content style={{ gap: 8 }}>
                  {reopen ? <HelperText type="error" testID="till-reopen">{t("fees.till_reopen")}</HelperText> : null}
                  <TextInput
                    testID="till-counted"
                    mode="outlined"
                    label={t("fees.counted")}
                    keyboardType="number-pad"
                    value={counted}
                    onChangeText={(v) => setCounted(v.replace(/\D/g, ""))}
                    right={<TextInput.Affix text="FCFA" />}
                  />
                  <TextInput
                    mode="outlined"
                    label={t("payment.note")}
                    value={note}
                    onChangeText={setNote}
                  />
                  {counted !== "" && Number(counted) !== (mine?.cash ?? 0) ? (
                    <HelperText type="error">
                      {t("fees.difference")} :{" "}
                      {formatXAF(Number(counted) - (mine?.cash ?? 0))}
                    </HelperText>
                  ) : null}
                  {error ? <HelperText type="error">{error}</HelperText> : null}
                </Card.Content>
                <Card.Actions>
                  <Button
                    testID="till-close"
                    mode="contained"
                    disabled={counted === ""}
                    onPress={async () => {
                      setError(null);
                      try {
                        await closeTill(
                          centreId!,
                          Number(counted),
                          note || undefined,
                        );
                        await report.reload();
                      } catch (e) {
                        setError(errorText(t, e));
                      }
                    }}
                  >
                    {t("fees.close_till")}
                  </Button>
                </Card.Actions>
              </Card>
            ) : null}
          </>
        )}
      </AsyncView> : null}
    </Screen>
  );
}
