import { router, Stack, useLocalSearchParams } from "expo-router";
import React, { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, Card, Chip, Text } from "react-native-paper";

import {
  allocate,
  type CollectPayment,
  type CollectResult,
  feeErrorKey,
  getStudentFees,
  newClientKey,
  receiptShare,
  recordStudentPayment,
} from "@/api/fees";
import { useActive } from "@/auth/AuthProvider";
import { AsyncView, Row, Screen, StatusChip } from "@/components/ui";
import { PaymentForm } from "@/features/finance/PaymentForm";
import { formatDate, formatXAF } from "@/lib/format";
import { offlineQueue } from "@/lib/offline";
import { isNetworkError } from "@/lib/offlineQueue";
import { openUrl, openUrlFrom } from "@/lib/open";
import { useAsync } from "@/lib/useAsync";

/**
 * Front desk: take one payment for a student. It is spread over the oldest open instalments
 * (or the ones ticked). Works offline: the payment waits in the queue with its idempotency key.
 */
export default function CollectPaymentScreen() {
  const { t } = useTranslation();
  const { studentId, name } = useLocalSearchParams<{
    studentId: string;
    name?: string;
  }>();
  const { centreId } = useActive();
  const fees = useAsync(
    () => getStudentFees(studentId, centreId!),
    [studentId, centreId],
    !!studentId && !!centreId,
  );
  const [chosen, setChosen] = useState<string[]>([]);
  const [result, setResult] = useState<
    (CollectResult & { amount: number }) | null
  >(null);
  const [queued, setQueued] = useState<CollectPayment | null>(null);
  const [busy, setBusy] = useState(false);

  const open = useMemo(
    () => (fees.data?.fees ?? []).filter((f) => f.balance > 0),
    [fees.data],
  );
  const balance = chosen.length
    ? open
        .filter((f) => chosen.includes(f.fee_id))
        .reduce((s, f) => s + f.balance, 0)
    : open.reduce((s, f) => s + f.balance, 0);

  return (
    <Screen testID="collect-screen">
      <Stack.Screen
        options={{
          headerShown: true,
          title: name ? `${t("fees.collect")} · ${name}` : t("fees.collect"),
        }}
      />
      <AsyncView state={fees}>
        {(d) =>
          result ? (
            <Card mode="contained" testID="collect-success">
              <Card.Title
                title={t("payment.success")}
                subtitle={`${t("payment.receipt")} ${result.receipt_number}${result.duplicate ? ` · ${t("fees.already_synced")}` : ""}`}
              />
              <Card.Content>
                <Text>
                  {formatXAF(result.amount)} · {t("payment.balance_after")} :{" "}
                  {formatXAF(result.balance_after)}
                </Text>
                {result.allocations.map((a) => (
                  <Text key={a.fee_id} variant="bodySmall">
                    {d.fees.find((f) => f.fee_id === a.fee_id)?.label ?? ""} :{" "}
                    {formatXAF(a.amount)}
                  </Text>
                ))}
              </Card.Content>
              <Card.Actions>
                <Button
                  testID="collect-receipt"
                  icon="file-pdf-box"
                  loading={busy}
                  onPress={async () => {
                    setBusy(true);
                    try {
                      await openUrlFrom(
                        async () => (await receiptShare(result.payment_id)).url,
                      );
                    } finally {
                      setBusy(false);
                    }
                  }}
                >
                  {t("payment.receipt_pdf")}
                </Button>
                <Button
                  testID="collect-whatsapp"
                  icon="whatsapp"
                  onPress={async () => {
                    const r = await receiptShare(result.payment_id);
                    if (r.whatsapp_url) await openUrl(r.whatsapp_url);
                  }}
                >
                  WhatsApp
                </Button>
                <Button onPress={() => router.back()}>
                  {t("common.close")}
                </Button>
              </Card.Actions>
            </Card>
          ) : queued ? (
            <Card mode="outlined" testID="collect-queued">
              <Card.Title
                title={t("fees.not_synced")}
                subtitle={`${formatXAF(queued.amount)} · ${formatDate(queued.capturedAt)}`}
              />
              <Card.Content>
                <Text>{t("fees.not_synced_hint")}</Text>
              </Card.Content>
              <Card.Actions>
                <Button onPress={() => router.back()}>
                  {t("common.close")}
                </Button>
              </Card.Actions>
            </Card>
          ) : (
            <>
              {d.block ? (
                <StatusChip
                  label={t("fees.blocked_since", {
                    date: formatDate(d.block.blocked_at),
                  })}
                  color="#C62828"
                />
              ) : null}
              {open.length > 1 ? (
                <>
                  <Text variant="labelLarge">{t("fees.choose_hint")}</Text>
                  <Row style={{ flexWrap: "wrap", gap: 6 }}>
                    {open.map((f) => (
                      <Chip
                        key={f.fee_id}
                        testID={`collect-fee-${f.instalment_no ?? 0}`}
                        selected={chosen.includes(f.fee_id)}
                        onPress={() =>
                          setChosen((c) =>
                            c.includes(f.fee_id)
                              ? c.filter((x) => x !== f.fee_id)
                              : [...c, f.fee_id],
                          )
                        }
                      >
                        {`${f.label ?? t(`fee.${f.type}`)} · ${formatXAF(f.balance)}${f.overdue ? " !" : ""}`}
                      </Chip>
                    ))}
                  </Row>
                </>
              ) : null}
              {balance > 0 ? (
                <PaymentForm
                  key={`${balance}`}
                  balance={balance}
                  onSubmit={async (v) => {
                    const job: CollectPayment = {
                      studentId,
                      centreId: centreId!,
                      amount: v.amount,
                      method: v.method,
                      reference: v.reference,
                      note: v.note,
                      feeIds: chosen,
                      clientKey: newClientKey(),
                      capturedAt: new Date().toISOString(),
                    };
                    try {
                      const r = await recordStudentPayment(job);
                      setResult({ ...r, amount: v.amount });
                    } catch (e) {
                      if (isNetworkError(e)) {
                        await offlineQueue.enqueue("payment", job);
                        setQueued(job);
                        return;
                      }
                      throw new Error(t(feeErrorKey((e as Error).message)));
                    }
                  }}
                />
              ) : (
                <Text testID="collect-nothing">{t("fees.errors.nothing")}</Text>
              )}
              {balance > 0 ? (
                <Text variant="bodySmall" testID="collect-preview">
                  {t("fees.allocation_hint", {
                    count: allocate(open, balance, chosen).allocations.length,
                  })}
                </Text>
              ) : null}
            </>
          )
        }
      </AsyncView>
    </Screen>
  );
}
