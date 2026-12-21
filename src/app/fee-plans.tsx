import { router, Stack } from "expo-router";
import React, { useState } from "react";
import { useTranslation } from "react-i18next";
import {
  Button,
  Card,
  Chip,
  HelperText,
  IconButton,
  Switch,
  Text,
  TextInput,
} from "react-native-paper";

import { listLevels } from "@/api/classes";
import {
  deleteFeePlan,
  emptyPlan,
  type FeePlan,
  type FeeScheme,
  FEE_SCHEMES,
  listFeePlans,
  parseDue,
  planTotal,
  saveFeePlan,
  validatePlan,
} from "@/api/fees";
import { useActive } from "@/auth/AuthProvider";
import {
  AsyncView,
  EmptyState,
  Row,
  Screen,
  SectionTitle,
} from "@/components/ui";
import { Picker } from "@/features/common/Picker";
import { dateToInput, formatXAF, maskDateInput } from "@/lib/format";
import { levelLabel } from "@/lib/levels";
import { useAsync } from "@/lib/useAsync";
import { errorText } from '@/lib/errors';

const num = (v: string) => (v === "" ? 0 : Number(v.replace(/\D/g, "")));

/** Owner: fee plans per level. Changes apply to the next enrolments only; existing fees stay as they are. */
export default function FeePlansScreen() {
  const { t } = useTranslation();
  const { centreId } = useActive();
  const plans = useAsync(() => listFeePlans(centreId!), [centreId], !!centreId);
  const levels = useAsync(() => listLevels(centreId!), [centreId], !!centreId);
  const [edit, setEdit] = useState<FeePlan | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const levelOptions = (levels.data ?? []).map((l) => ({
    value: l.id,
    label: levelLabel(t, l),
  }));
  const set = (patch: Partial<FeePlan>) =>
    setEdit((e) => (e ? { ...e, ...patch } : e));
  const invalid = edit ? validatePlan(edit) : null;

  return (
    <Screen
      testID="fee-plans-screen"
      refreshing={plans.loading}
      onRefresh={plans.reload}
    >
      <Stack.Screen options={{ headerShown: true, title: t("fees.plans") }} />
      <Text variant="bodySmall">{t("fees.plans_hint")}</Text>
      <Button
        compact
        icon="tag-multiple-outline"
        testID="fee-plans-level-prices"
        style={{ alignSelf: "flex-start" }}
        onPress={() => router.push("/level-prices")}
      >
        {t("prices.open")}
      </Button>
      {edit ? (
        <Card mode="outlined" testID="plan-editor">
          <Card.Content style={{ gap: 8 }}>
            <TextInput
              testID="plan-name"
              mode="outlined"
              label={t("fees.plan_name")}
              value={edit.name}
              onChangeText={(v) => set({ name: v })}
            />
            <Picker
              testID="plan-scheme"
              label={t("fees.scheme_label")}
              value={edit.scheme}
              onChange={(v: FeeScheme) =>
                set({
                  ...emptyPlan(v),
                  id: edit.id,
                  name: edit.name,
                  level_id: edit.level_id,
                  is_default: edit.is_default,
                  registration_fee: edit.registration_fee,
                })
              }
              options={FEE_SCHEMES.map((s) => ({
                value: s,
                label: t(`fees.scheme.${s}`),
              }))}
            />
            <Picker
              testID="plan-level"
              label={t("common.level")}
              value={edit.level_id ?? ""}
              onChange={(v) => set({ level_id: v || null })}
              options={[
                { value: "", label: t("fees.all_levels") },
                ...levelOptions,
              ]}
            />
            {edit.scheme !== "free" ? (
              <TextInput
                testID="plan-registration"
                mode="outlined"
                label={t("fees.registration_fee")}
                keyboardType="number-pad"
                value={String(edit.registration_fee || "")}
                onChangeText={(v) => set({ registration_fee: num(v) })}
                right={<TextInput.Affix text="FCFA" />}
              />
            ) : null}
            {edit.scheme === "monthly" ? (
              <Row style={{ gap: 8 }}>
                <TextInput
                  style={{ flex: 1 }}
                  mode="outlined"
                  label={t("fees.monthly_amount")}
                  keyboardType="number-pad"
                  value={String(edit.monthly_amount ?? "")}
                  onChangeText={(v) => set({ monthly_amount: num(v) })}
                />
                <TextInput
                  style={{ width: 110 }}
                  mode="outlined"
                  label={t("fees.months")}
                  keyboardType="number-pad"
                  value={String(edit.months ?? "")}
                  onChangeText={(v) => set({ months: num(v) })}
                />
              </Row>
            ) : null}
            {edit.scheme === "hourly" ? (
              <Row style={{ gap: 8 }}>
                <TextInput
                  style={{ flex: 1 }}
                  mode="outlined"
                  label={t("fees.hourly_rate")}
                  keyboardType="number-pad"
                  value={String(edit.hourly_rate ?? "")}
                  onChangeText={(v) => set({ hourly_rate: num(v) })}
                />
                <TextInput
                  style={{ width: 110 }}
                  mode="outlined"
                  label={t("fees.hours")}
                  keyboardType="number-pad"
                  value={String(edit.hours ?? "")}
                  onChangeText={(v) => set({ hours: v ? num(v) : null })}
                />
              </Row>
            ) : null}
            {edit.scheme === "single" ||
            edit.scheme === "instalments" ||
            edit.scheme === "package" ? (
              <>
                <Text variant="labelLarge">{t("fees.lines")}</Text>
                {edit.instalments.map((l, i) => (
                  <Row key={i} style={{ gap: 6 }}>
                    <TextInput
                      testID={`plan-line-amount-${i}`}
                      style={{ flex: 1 }}
                      mode="outlined"
                      dense
                      label={t("payment.amount")}
                      keyboardType="number-pad"
                      value={String(l.amount || "")}
                      onChangeText={(v) =>
                        set({
                          instalments: edit.instalments.map((x, j) =>
                            j === i ? { ...x, amount: num(v) } : x,
                          ),
                        })
                      }
                    />
                    <DueInput
                      testID={`plan-line-due-${i}`}
                      label={t("fees.due_short")}
                      dueDate={l.due_date}
                      dueDays={l.due_days}
                      onChange={(v) =>
                        set({
                          instalments: edit.instalments.map((x, j) =>
                            j === i
                              ? {
                                  label: x.label,
                                  amount: x.amount,
                                  ...parseDue(v),
                                }
                              : x,
                          ),
                        })
                      }
                    />
                    {edit.scheme === "instalments" &&
                    edit.instalments.length > 2 ? (
                      <IconButton
                        icon="close"
                        size={18}
                        onPress={() =>
                          set({
                            instalments: edit.instalments.filter(
                              (_, j) => j !== i,
                            ),
                          })
                        }
                      />
                    ) : null}
                  </Row>
                ))}
                <HelperText type="info">{t("fees.due_help")}</HelperText>
                {edit.scheme === "instalments" ? (
                  <Button
                    compact
                    icon="plus"
                    testID="plan-add-line"
                    style={{ alignSelf: "flex-start" }}
                    onPress={() =>
                      set({
                        instalments: [
                          ...edit.instalments,
                          { amount: 0, due_days: 30 * edit.instalments.length },
                        ],
                      })
                    }
                  >
                    {t("fees.add_line")}
                  </Button>
                ) : null}
              </>
            ) : null}
            {edit.scheme === "package" ? (
              <>
                <Text variant="labelLarge">{t("fees.package_levels")}</Text>
                <Row style={{ flexWrap: "wrap", gap: 6 }}>
                  {levelOptions
                    .filter((o) => o.value !== edit.level_id)
                    .map((o) => (
                      <Chip
                        key={o.value}
                        selected={edit.package_level_ids.includes(o.value)}
                        onPress={() =>
                          set({
                            package_level_ids: edit.package_level_ids.includes(
                              o.value,
                            )
                              ? edit.package_level_ids.filter(
                                  (x) => x !== o.value,
                                )
                              : [...edit.package_level_ids, o.value],
                          })
                        }
                      >
                        {o.label}
                      </Chip>
                    ))}
                </Row>
              </>
            ) : null}
            {edit.scheme !== "free" ? (
              <>
                <Picker
                  label={t("fees.book")}
                  value={edit.book_mode}
                  onChange={(v) => set({ book_mode: v })}
                  options={(["none", "included", "separate"] as const).map(
                    (v) => ({ value: v, label: t(`fees.book_mode.${v}`) }),
                  )}
                />
                {edit.book_mode === "separate" ? (
                  <TextInput
                    mode="outlined"
                    label={t("fees.book_fee")}
                    keyboardType="number-pad"
                    value={String(edit.book_fee || "")}
                    onChangeText={(v) => set({ book_fee: num(v) })}
                  />
                ) : null}
                <Text variant="labelLarge">{t("fees.discounts")}</Text>
                {edit.discounts.map((d, i) => (
                  <Row key={i} style={{ gap: 6 }}>
                    <TextInput
                      style={{ flex: 1 }}
                      mode="outlined"
                      dense
                      label={t("fees.discount_label")}
                      value={d.label}
                      onChangeText={(v) =>
                        set({
                          discounts: edit.discounts.map((x, j) =>
                            j === i
                              ? {
                                  ...x,
                                  label: v,
                                  code:
                                    v
                                      .toLowerCase()
                                      .normalize("NFD")
                                      .replace(/[^a-z0-9]+/g, "_")
                                      .replace(/^_|_$/g, "")
                                      .slice(0, 30) || "remise",
                                }
                              : x,
                          ),
                        })
                      }
                    />
                    <TextInput
                      style={{ width: 80 }}
                      mode="outlined"
                      dense
                      label="%"
                      keyboardType="number-pad"
                      value={String(d.pct ?? "")}
                      onChangeText={(v) =>
                        set({
                          discounts: edit.discounts.map((x, j) =>
                            j === i ? { ...x, pct: num(v) } : x,
                          ),
                        })
                      }
                    />
                    <IconButton
                      icon="close"
                      size={18}
                      onPress={() =>
                        set({
                          discounts: edit.discounts.filter((_, j) => j !== i),
                        })
                      }
                    />
                  </Row>
                ))}
                <Button
                  compact
                  icon="plus"
                  style={{ alignSelf: "flex-start" }}
                  onPress={() =>
                    set({
                      discounts: [
                        ...edit.discounts,
                        { code: "remise", label: "", pct: 10 },
                      ],
                    })
                  }
                >
                  {t("fees.add_discount")}
                </Button>
              </>
            ) : null}
            <Row style={{ justifyContent: "space-between" }}>
              <Text>{t("fees.default_for_level")}</Text>
              <Switch
                value={edit.is_default}
                onValueChange={(v) => set({ is_default: v })}
              />
            </Row>
            <Text variant="titleMedium" testID="plan-total">
              {t("fees.total")} :{" "}
              {formatXAF(
                planTotal(
                  edit,
                  levels.data?.find((l) => l.id === edit.level_id)?.hours_total,
                ),
              )}
            </Text>
            {invalid ? (
              <HelperText type="error">{t(invalid)}</HelperText>
            ) : null}
            {error ? <HelperText type="error">{error}</HelperText> : null}
          </Card.Content>
          <Card.Actions>
            <Button onPress={() => setEdit(null)}>{t("common.cancel")}</Button>
            <Button
              testID="plan-save"
              mode="contained"
              loading={busy}
              disabled={!!invalid || busy}
              onPress={async () => {
                setBusy(true);
                setError(null);
                try {
                  await saveFeePlan(centreId!, edit);
                  setEdit(null);
                  await plans.reload();
                } catch (e) {
                  setError(errorText(t, e));
                } finally {
                  setBusy(false);
                }
              }}
            >
              {t("common.save")}
            </Button>
          </Card.Actions>
        </Card>
      ) : (
        <Button
          mode="contained"
          icon="plus"
          testID="plan-new"
          onPress={() => setEdit(emptyPlan("single"))}
          style={{ alignSelf: "flex-start" }}
        >
          {t("fees.new_plan")}
        </Button>
      )}
      <SectionTitle>{t("fees.plans")}</SectionTitle>
      <AsyncView state={plans}>
        {(rows) =>
          rows.length === 0 ? (
            <EmptyState
              icon="cash-multiple"
              title={t("fees.no_plans")}
              hint={t("fees.no_plans_hint")}
            />
          ) : (
            <>
              {rows.map((p) => (
                <Card key={p.id} mode="outlined" testID="plan-card">
                  <Card.Title
                    title={`${p.name}${p.is_default ? " ★" : ""}`}
                    subtitle={`${p.level ?? t("fees.all_levels")} · ${t(`fees.scheme.${p.scheme}`)} · ${formatXAF(p.total ?? 0)}${p.active ? "" : ` · ${t("fees.inactive")}`}`}
                  />
                  <Card.Actions>
                    <Button compact onPress={() => setEdit({ ...p })}>
                      {t("common.edit")}
                    </Button>
                    <Button
                      compact
                      onPress={async () => {
                        await deleteFeePlan(p.id!);
                        await plans.reload();
                      }}
                    >
                      {t("common.delete")}
                    </Button>
                  </Card.Actions>
                </Card>
              ))}
            </>
          )
        }
      </AsyncView>
    </Screen>
  );
}

/** Instalment due: days after the course start (14) or a date typed and shown as dd-mm-yyyy. */
function DueInput({
  testID,
  label,
  dueDate,
  dueDays,
  onChange,
}: {
  testID: string;
  label: string;
  dueDate?: string | null;
  dueDays?: number | null;
  onChange: (text: string) => void;
}) {
  const shown = dueDate ? dateToInput(dueDate) : String(dueDays ?? 0);
  const [text, setText] = useState(shown);
  const [prev, setPrev] = useState(shown);
  if (shown !== prev) {
    setPrev(shown);
    if (parseDue(text).due_date !== dueDate || (!dueDate && parseDue(text).due_days !== dueDays)) setText(shown);
  }
  return (
    <TextInput
      testID={testID}
      style={{ width: 130 }}
      mode="outlined"
      dense
      label={label}
      value={text}
      keyboardType="numbers-and-punctuation"
      onChangeText={(raw) => {
        // a short number stays a day count; longer input is a date and gets its dashes
        const next = raw.replace(/\D/g, "").length > 3 ? maskDateInput(raw, text) : raw;
        setText(next);
        onChange(next);
      }}
    />
  );
}
