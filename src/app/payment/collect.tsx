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
import { useRightStatus } from "@/features/staff/useRights";
import { useActive, useModule } from "@/auth/AuthProvider";
import { AsyncView, EmptyState, Loading, Row, Screen, StatusChip } from "@/components/ui";
import { ReceiptDownloadButton } from "@/features/finance/ReceiptDownloadButton";
import { PaymentForm } from "@/features/finance/PaymentForm";
import { formatDate, formatXAF } from "@/lib/format";
import { useOfflineQueue } from "@/lib/offline";
import { isNetworkError } from "@/lib/offlineQueue";
import { errorText } from "@/lib/errors";
import { openUrlFrom } from "@/lib/open";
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
  const offlineQueue = useOfflineQueue();
  const { centreId } = useActive();
  const permission = useRightStatus("payments");
  const enabled = useModule("front_desk_payments");
  const [shareError, setShareError] = useState("");
  const [sharing, setSharing] = useState(false);
  const [saving, setSaving] = useState(false);
  const close = () => router.canGoBack() ? router.back() : router.replace({ pathname: "/student/[id]", params: { id: studentId, tab: "payments" } });
  const fees = useAsync(
    () => getStudentFees(studentId, centreId!),
    [studentId, centreId],
    !!studentId && !!centreId && enabled && !!permission,
  );
  const [chosen, setChosen] = useState<string[]>([]);
  const [result, setResult] = useState<
    (CollectResult & { amount: number }) | null
  >(null);
  const [queued, setQueued] = useState<CollectPayment | null>(null);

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
      {permission === null ? <Loading /> : !permission || !enabled || !studentId ? (
        <EmptyState title={t(!studentId ? "errors.not_found" : !enabled ? "errors.module_disabled" : "errors.right_missing")} icon="lock-outline" />
      ) : <AsyncView state={fees}>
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
                {shareError ? <Text accessibilityLiveRegion="polite" testID="collect-share-error">{shareError}</Text> : null}
              </Card.Content>
              <Card.Actions style={{ flexWrap: "wrap" }}>
                <ReceiptDownloadButton paymentId={result.payment_id} testID="collect-receipt" />
                <Button
                  testID="collect-whatsapp"
                  icon="whatsapp"
                  loading={sharing}
                  disabled={sharing}
                  onPress={async () => {
                    setShareError("");
                    setSharing(true);
                    try {
                      await openUrlFrom(async () => {
                        const r = await receiptShare(result.payment_id);
                        if (!r.whatsapp_url) throw new Error(t("notify.missing.whatsapp"));
                        return r.whatsapp_url;
                      });
                    } catch (e) {
                      setShareError(errorText(t, e));
                    } finally {
                      setSharing(false);
                    }
                  }}
                >
                  WhatsApp
                </Button>
                <Button onPress={close}>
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
                <Button onPress={close}>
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
                        disabled={saving}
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
                    setSaving(true);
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
                    } finally {
                      setSaving(false);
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
      </AsyncView>}
    </Screen>
  );
}
