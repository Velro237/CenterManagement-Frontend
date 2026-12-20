import type { TFunction } from "i18next";
import { router, useFocusEffect } from "expo-router";
import React, { useState } from "react";
import { useTranslation } from "react-i18next";
import {
  Button,
  Card,
  Dialog,
  IconButton,
  List,
  Portal,
  SegmentedButtons,
  Text,
  TextInput,
} from "react-native-paper";

import {
  adjustFee,
  applyFeePlan,
  type FeePlan,
  feeErrorKey,
  getStudentFees,
  listFeePlans,
  setPaymentBlock,
  type StudentFee,
} from "@/api/fees";
import { FeeStatusChip } from "@/components/finance";
import { useModule } from "@/auth/AuthProvider";
import { useRights } from "@/features/staff/useRights";
import { Row, SectionTitle, StatusChip } from "@/components/ui";
import { Picker } from "@/features/common/Picker";
import { formatDate, formatXAF } from "@/lib/format";
import { useAsync, useReloadOnReturn } from "@/lib/useAsync";

type Dlg =
  | { kind: "apply"; enrolmentId: string }
  | { kind: "adjust"; fee: StudentFee }
  | { kind: "block"; lift: boolean }
  | null;

/**
 * Fees of one student at the desk: instalments with due dates and status, the next payment,
 * collect, special agreements (with reason), and the reversible payment block.
 * Plan actions only appear when the centre uses fee plans.
 */
/** Automatic blocks store "overdue N+ days" (server text); manual ones keep the staff member's own words. */
function blockReason(t: TFunction, reason: string | null | undefined): string {
  const m = /^overdue (\d+)\+ days$/.exec(reason ?? "");
  return m ? t("fees.block_reason_auto", { days: Number(m[1]) }) : (reason ?? "");
}

export function FeesSection({
  studentId,
  studentName,
  centreId,
  enrolments,
  onChanged,
}: {
  studentId: string;
  studentName: string;
  centreId: string;
  enrolments: { id: string; label: string }[];
  onChanged?: () => void;
}) {
  const { t } = useTranslation();
  const rights = useRights();
  const deskPay = useModule("front_desk_payments") && rights.payments;
  const canFees = rights.fees;
  const fees = useAsync(
    () => getStudentFees(studentId, centreId),
    [studentId, centreId],
  );
  useReloadOnReturn(fees.reload, useFocusEffect);
  const plans = useAsync(() => listFeePlans(centreId), [centreId]);
  const [dlg, setDlg] = useState<Dlg>(null);
  const [form, setForm] = useState({
    plan: "",
    mode: "none" as "none" | "code" | "pct" | "amount" | "free",
    code: "",
    value: "",
    reason: "",
    amount: "",
    due: "",
    exempt: "",
  });
  const [error, setError] = useState<string | null>(null);
  const reload = () => {
    void fees.reload();
    onChanged?.();
  };
  const d = fees.data;
  const activePlans = (plans.data ?? []).filter((p) => p.active);
  const enrolmentsWithoutPlan = enrolments.filter(
    (e) =>
      !(d?.fees ?? []).some(
        (f) => f.enrolment_id === e.id && f.instalment_no != null,
      ),
  );
  const selectedPlan: FeePlan | undefined = activePlans.find(
    (p) => p.id === form.plan,
  );

  const run = async (fn: () => Promise<unknown>) => {
    setError(null);
    try {
      await fn();
      setDlg(null);
      setForm({
        plan: "",
        mode: "none",
        code: "",
        value: "",
        reason: "",
        amount: "",
        due: "",
        exempt: "",
      });
      reload();
    } catch (e) {
      setError(t(feeErrorKey((e as Error).message)));
    }
  };

  return (
    <>
      <SectionTitle
        right={
          d && d.balance > 0 && deskPay ? (
            <Button
              compact
              mode="contained"
              icon="cash-plus"
              testID="fees-collect"
              onPress={() =>
                router.push({
                  pathname: "/payment/collect",
                  params: { studentId, name: studentName },
                })
              }
            >
              {t("fees.collect")}
            </Button>
          ) : undefined
        }
      >
        {t("students.fees")}
      </SectionTitle>
      {d?.block ? (
        <Card
          mode="outlined"
          testID="fees-block"
          style={{ borderColor: "#C62828" }}
        >
          <Card.Title
            title={t("fees.blocked_since", {
              date: formatDate(d.block.blocked_at),
            })}
            subtitle={`${d.block.scopes.map((s) => t(`fees.scope.${s}`)).join(", ")} · ${blockReason(t, d.block.reason)}`}
          />
          <Card.Actions>
            <Button
              disabled={!canFees}
              testID="fees-unblock"
              onPress={() => setDlg({ kind: "block", lift: true })}
            >
              {t("fees.unblock")}
            </Button>
          </Card.Actions>
        </Card>
      ) : null}
      {d?.next_due ? (
        <Text testID="fees-next">
          {t(d.next_due.due_date && d.next_due.due_date < new Date().toISOString().slice(0, 10) ? "fees.overdue_due" : "fees.next_due", {
            label: d.next_due.label ?? "",
            amount: formatXAF(d.next_due.balance),
            date: formatDate(d.next_due.due_date),
          })}
        </Text>
      ) : null}
      {d && d.fees.length === 0 ? <Text>{t("students.no_fees")}</Text> : null}
      {(d?.fees ?? []).map((f) => (
        <List.Item
          key={f.fee_id}
          testID={`fee-row-${f.fee_id}`}
          title={`${f.label ?? t(`fee.${f.type}`)} · ${formatXAF(f.amount)}`}
          description={[
            `${t("students.due")} ${formatDate(f.due_date)}`,
            `${t("payment.remaining")} ${formatXAF(f.balance)}`,
            f.original_amount != null
              ? `${t("fees.instead_of")} ${formatXAF(f.original_amount)}`
              : null,
            f.adjust_reason,
          ]
            .filter(Boolean)
            .join(" · ")}
          descriptionNumberOfLines={3}
          right={() => (
            <Row>
              <FeeStatusChip status={f.status} overdue={f.overdue} />
              {f.balance > 0 ? (
                <>
                  {deskPay ? <Button
                    testID={`pay-fee-${f.fee_id}`}
                    mode="contained-tonal"
                    compact
                    onPress={() =>
                      router.push(`/payment/new?feeId=${f.fee_id}`)
                    }
                  >
                    {t("payment.record")}
                  </Button> : null}
                  {canFees ? <IconButton
                    icon="pencil"
                    size={18}
                    testID={`fee-adjust-${f.fee_id}`}
                    accessibilityLabel={t("fees.adjust")}
                    onPress={() => setDlg({ kind: "adjust", fee: f })}
                  /> : null}
                </>
              ) : null}
            </Row>
          )}
        />
      ))}
      <Row style={{ flexWrap: "wrap", gap: 6 }}>
        {canFees && activePlans.length > 0
          ? enrolmentsWithoutPlan.map((e) => (
              <Button
                key={e.id}
                compact
                icon="file-document-edit-outline"
                testID={`fees-apply-${e.id}`}
                onPress={() => setDlg({ kind: "apply", enrolmentId: e.id })}
              >
                {t("fees.apply_plan", { course: e.label })}
              </Button>
            ))
          : null}
        {canFees && d && !d.block && d.overdue_amount > 0 ? (
          <Button
            compact
            icon="lock-outline"
            testID="fees-block-now"
            onPress={() => setDlg({ kind: "block", lift: false })}
          >
            {t("fees.block")}
          </Button>
        ) : null}
        {d?.exempt_until ? (
          <StatusChip
            label={t("fees.exempt_until", { date: formatDate(d.exempt_until) })}
            color="#6B7280"
          />
        ) : null}
      </Row>

      <Portal>
        <Dialog visible={dlg?.kind === "apply"} onDismiss={() => setDlg(null)}>
          <Dialog.Title>{t("fees.apply_title")}</Dialog.Title>
          <Dialog.Content style={{ gap: 8 }}>
            <Picker
              testID="apply-plan"
              label={t("fees.plan")}
              value={form.plan}
              onChange={(v) => setForm((f) => ({ ...f, plan: v, code: "" }))}
              options={activePlans.map((p) => ({
                value: p.id!,
                label: `${p.name} · ${formatXAF(p.total ?? 0)}`,
              }))}
            />
            <SegmentedButtons
              value={form.mode}
              onValueChange={(v) =>
                setForm((f) => ({ ...f, mode: v as typeof form.mode }))
              }
              buttons={[
                { value: "none", label: t("fees.no_discount") },
                ...(selectedPlan?.discounts.length
                  ? [{ value: "code", label: t("fees.offer") }]
                  : []),
                { value: "pct", label: "%" },
                { value: "free", label: t("fees.free"), testID: "apply-free" },
              ]}
            />
            {form.mode === "code" && selectedPlan ? (
              <Picker
                label={t("fees.offer")}
                value={form.code}
                onChange={(v) => setForm((f) => ({ ...f, code: v }))}
                options={selectedPlan.discounts.map((x) => ({
                  value: x.code,
                  label: `${x.label} (${x.pct ? `${x.pct} %` : formatXAF(x.amount ?? 0)})`,
                }))}
              />
            ) : null}
            {form.mode === "pct" ? (
              <TextInput
                mode="outlined"
                label="%"
                keyboardType="number-pad"
                value={form.value}
                onChangeText={(v) =>
                  setForm((f) => ({ ...f, value: v.replace(/\D/g, "") }))
                }
              />
            ) : null}
            {form.mode === "pct" || form.mode === "free" ? (
              <TextInput
                testID="apply-reason"
                mode="outlined"
                label={`${t("fees.reason")} *`}
                value={form.reason}
                onChangeText={(v) => setForm((f) => ({ ...f, reason: v }))}
              />
            ) : null}
            {error ? <Text style={{ color: "#C62828" }}>{error}</Text> : null}
          </Dialog.Content>
          <Dialog.Actions>
            <Button onPress={() => setDlg(null)}>{t("common.cancel")}</Button>
            <Button
              testID="apply-confirm"
              disabled={!form.plan}
              onPress={() =>
                dlg?.kind === "apply" &&
                void run(() =>
                  applyFeePlan(
                    dlg.enrolmentId,
                    form.plan,
                    form.mode === "code"
                      ? { discount_code: form.code }
                      : form.mode === "pct"
                        ? { discount_pct: Number(form.value) }
                        : form.mode === "free"
                          ? { free: true }
                          : {},
                    form.reason || undefined,
                  ),
                )
              }
            >
              {t("common.confirm")}
            </Button>
          </Dialog.Actions>
        </Dialog>

        <Dialog visible={dlg?.kind === "adjust"} onDismiss={() => setDlg(null)}>
          <Dialog.Title>{t("fees.adjust")}</Dialog.Title>
          <Dialog.Content style={{ gap: 8 }}>
            {dlg?.kind === "adjust" ? (
              <Text>{`${dlg.fee.label ?? ""} · ${formatXAF(dlg.fee.amount)} · ${formatDate(dlg.fee.due_date)}`}</Text>
            ) : null}
            <TextInput
              mode="outlined"
              label={t("payment.amount")}
              keyboardType="number-pad"
              value={form.amount}
              onChangeText={(v) =>
                setForm((f) => ({ ...f, amount: v.replace(/\D/g, "") }))
              }
            />
            <TextInput
              testID="adjust-due"
              mode="outlined"
              label={t("fees.new_due")}
              placeholder={t('common.date_iso')}
              value={form.due}
              onChangeText={(v) => setForm((f) => ({ ...f, due: v }))}
            />
            <TextInput
              testID="adjust-reason"
              mode="outlined"
              label={`${t("fees.reason")} *`}
              value={form.reason}
              onChangeText={(v) => setForm((f) => ({ ...f, reason: v }))}
            />
            {error ? <Text style={{ color: "#C62828" }}>{error}</Text> : null}
          </Dialog.Content>
          <Dialog.Actions>
            <Button onPress={() => setDlg(null)}>{t("common.cancel")}</Button>
            <Button
              testID="adjust-confirm"
              disabled={
                !form.reason.trim() ||
                (!form.amount && !/^\d{4}-\d{2}-\d{2}$/.test(form.due))
              }
              onPress={() =>
                dlg?.kind === "adjust" &&
                void run(() =>
                  adjustFee(
                    dlg.fee.fee_id,
                    form.reason.trim(),
                    form.amount ? Number(form.amount) : undefined,
                    /^\d{4}-\d{2}-\d{2}$/.test(form.due) ? form.due : undefined,
                  ),
                )
              }
            >
              {t("common.save")}
            </Button>
          </Dialog.Actions>
        </Dialog>

        <Dialog visible={dlg?.kind === "block"} onDismiss={() => setDlg(null)}>
          <Dialog.Title>
            {dlg?.kind === "block" && dlg.lift
              ? t("fees.unblock")
              : t("fees.block")}
          </Dialog.Title>
          <Dialog.Content style={{ gap: 8 }}>
            <Text>{t("fees.block_hint")}</Text>
            <TextInput
              testID="block-reason"
              mode="outlined"
              label={`${t("fees.reason")} *`}
              value={form.reason}
              onChangeText={(v) => setForm((f) => ({ ...f, reason: v }))}
            />
            {dlg?.kind === "block" && dlg.lift ? (
              <TextInput
                mode="outlined"
                label={t("fees.exempt_label")}
                placeholder={t('common.date_iso')}
                value={form.exempt}
                onChangeText={(v) => setForm((f) => ({ ...f, exempt: v }))}
              />
            ) : null}
            {error ? <Text style={{ color: "#C62828" }}>{error}</Text> : null}
          </Dialog.Content>
          <Dialog.Actions>
            <Button onPress={() => setDlg(null)}>{t("common.cancel")}</Button>
            <Button
              testID="block-confirm"
              disabled={!form.reason.trim()}
              onPress={() =>
                dlg?.kind === "block" &&
                void run(() =>
                  setPaymentBlock(
                    studentId,
                    centreId,
                    !dlg.lift,
                    form.reason.trim(),
                    dlg.lift && /^\d{4}-\d{2}-\d{2}$/.test(form.exempt)
                      ? form.exempt
                      : undefined,
                  ),
                )
              }
            >
              {t("common.confirm")}
            </Button>
          </Dialog.Actions>
        </Dialog>
      </Portal>
    </>
  );
}
