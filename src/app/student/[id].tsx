import { router, Stack, useLocalSearchParams, useFocusEffect } from "expo-router";
import React, { useState } from "react";
import { useTranslation } from "react-i18next";
import {
  Button,
  Card,
  Dialog,
  List,
  Portal,
  Text,
  TextInput,
} from "react-native-paper";
import { View } from "react-native";

import { listClasses } from "@/api/classes";
import { generateReceipt } from "@/api/finance";
import { addFee, enrolStudent, getStudent } from "@/api/students";
import { useActive, useModule, useSetting } from "@/auth/AuthProvider";
import {
  AsyncView,
  Screen,
  SectionTitle,
  StatCard,
  StatGrid,
} from "@/components/ui";
import { Picker } from "@/features/common/Picker";
import { FeeStatusChip } from "@/components/finance";
import { FeesSection } from "@/features/finance/FeesSection";
import { NoSmartphoneToggle } from "@/features/settings/NoSmartphoneToggle";
import { DocumentsSection } from "@/features/students/DocumentsSection";
import { StudentCasesSection } from "@/features/cases/StudentCasesSection";
import { TransferCard } from "@/features/gaps/TransferCard";
import { GuardiansSection } from "@/features/students/GuardiansSection";
import { LoginAccessButton } from "@/features/access/LoginAccess";
import { HistorySection } from "@/features/students/HistorySection";
import { AvatarPicker } from "@/features/profile/AvatarPicker";
import { useRight } from "@/features/staff/useRights";
import { formatDate, formatXAF, isoDate } from "@/lib/format";
import { openUrlFrom } from "@/lib/open";
import { useAsync, useReloadOnReturn } from "@/lib/useAsync";
import { levelLabel, withLevel } from "@/lib/levels";

export default function StudentDetailScreen() {
  const { t } = useTranslation();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { centreId, role } = useActive();
  const state = useAsync(
    () => getStudent(centreId!, id),
    [centreId, id],
    !!centreId && !!id,
  );
  useReloadOnReturn(state.reload, useFocusEffect);
  const classes = useAsync(
    () => listClasses(centreId!),
    [centreId],
    !!centreId,
  );
  const [enrolOpen, setEnrolOpen] = useState(false);
  const [classId, setClassId] = useState<string>("");
  const [feeOpen, setFeeOpen] = useState(false);
  const [fee, setFee] = useState({ type: "exam", amount: "", label: "" });
  const isStaff = role === "owner" || role === "front_desk";
  const parentsModule = useModule("parents");
  const parentsPolicy = useSetting<string>("parents", "none");
  const casesOn = useModule("contracts");
  const canEditStudents = useRight("students");
  // remount the fee list after an enrolment or an added fee
  const [feesKey, setFeesKey] = useState(0);

  return (
    <Screen
      refreshing={state.loading}
      onRefresh={state.reload}
      testID="student-detail"
    >
      <Stack.Screen
        options={{
          headerShown: true,
          title: state.data?.profile.full_name ?? t("students.profile"),
        }}
      />
      <AsyncView state={state}>
        {(d) => (
          <>
            <Card mode="outlined">
              <Card.Title
                title={d.profile.full_name}
                subtitle={[
                  d.membership?.student_number,
                  d.profile.phone,
                  d.profile.email,
                ]
                  .filter(Boolean)
                  .join(" · ")}
              />
              <Card.Content style={{ gap: 8 }}>
                <AvatarPicker
                  profileId={d.profile.id}
                  name={d.profile.full_name}
                  path={d.profile.avatar_path}
                  size={72}
                  editable={isStaff && canEditStudents}
                  onChanged={() => state.reload()}
                  testID="student-avatar"
                />
              {d.profile.date_of_birth ? (
                  <Text>
                    {t("students.dob").split(" (")[0]} :{" "}
                    {formatDate(d.profile.date_of_birth)}
                    {d.profile.place_of_birth
                      ? ` · ${d.profile.place_of_birth}`
                      : ""}
                  </Text>
              ) : null}
              </Card.Content>
            </Card>
            {isStaff && d.balance && d.balance.total_due > 0 ? (
              <View style={{ alignSelf: "flex-start" }} testID="student-pay-status">
                <FeeStatusChip
                  status={
                    d.balance.balance <= 0
                      ? "paid"
                      : d.balance.total_paid > 0
                        ? "partial"
                        : "unpaid"
                  }
                  overdue={d.balance.overdue_amount > 0}
                />
              </View>
            ) : null}
            {isStaff ? (
              <StatGrid>
                <StatCard
                  label={t("students.total_due")}
                  value={formatXAF(d.balance?.total_due ?? 0)}
                />
                <StatCard
                  label={t("students.total_paid")}
                  value={formatXAF(d.balance?.total_paid ?? 0)}
                  tone="good"
                />
                <StatCard
                  testID="student-balance"
                  label={t("students.balance")}
                  value={formatXAF(d.balance?.balance ?? 0)}
                  tone={
                    (d.balance?.overdue_amount ?? 0) > 0 ? "bad" : undefined
                  }
                />
              </StatGrid>
            ) : null}

            <SectionTitle
              right={
                isStaff ? (
                  <Button
                    compact
                    icon="plus"
                    onPress={() => setEnrolOpen(true)}
                    testID="student-enrol"
                  >
                    {t("students.enrol")}
                  </Button>
                ) : undefined
              }
            >
              {t("students.enrolments")}
            </SectionTitle>
            {d.enrolments.map((e) => (
              <List.Item
                key={e.id}
                title={`${levelLabel(t, e.class?.level)} · ${e.class?.name ?? ""}`}
                description={`${t(`students.enrolment_status.${e.status}`, { defaultValue: e.status })} · ${formatDate(e.enrolled_at)}`}
                left={(p) => <List.Icon {...p} icon="google-classroom" />}
                onPress={() => e.class && router.push(`/class/${e.class.id}`)}
              />
            ))}

            {isStaff ? <NoSmartphoneToggle studentId={d.profile.id} centreId={centreId!} /> : null}
            {isStaff && (d.profile.phone || d.profile.email) ? (
              <View style={{ alignSelf: "flex-start" }}>
                <LoginAccessButton
                  profileId={d.profile.id}
                  centreId={centreId!}
                  name={d.profile.full_name}
                  phone={d.profile.phone}
                  hasLogin={!!d.profile.user_id}
                  onDone={() => void state.reload()}
                  testID="student-access"
                />
              </View>
            ) : null}
            {isStaff ? (
              <>
                <FeesSection
                  key={feesKey}
                  studentId={d.profile.id}
                  studentName={d.profile.full_name}
                  centreId={centreId!}
                  enrolments={d.enrolments.map((e) => ({
                    id: e.id,
                    label: `${levelLabel(t, e.class?.level)} · ${e.class?.name ?? ""}`,
                  }))}
                  onChanged={() => void state.reload()}
                />
                <Button
                  compact
                  icon="plus"
                  style={{ alignSelf: "flex-start" }}
                  onPress={() => setFeeOpen(true)}
                >
                  {t("students.add_fee")}
                </Button>
                <SectionTitle>{t("students.payments")}</SectionTitle>
                {d.payments.length === 0 ? (
                  <Text>{t("students.no_payments")}</Text>
                ) : null}
                {d.payments.map((p) => {
                  const receipt = Array.isArray(p.receipt)
                    ? p.receipt[0]
                    : p.receipt;
                  return (
                    <List.Item
                      key={p.id}
                      title={`${formatXAF(p.amount)} · ${t(`payment.method_${p.method}`, { defaultValue: p.method })}`}
                      description={`${formatDate(p.paid_at)} · ${p.fee?.label ?? ""}${receipt ? ` · ${receipt.number}` : ""}`}
                      left={(pp) => <List.Icon {...pp} icon="cash-check" />}
                      right={() => (
                        <Button
                          compact
                          icon="file-pdf-box"
                          onPress={() =>
                            openUrlFrom(
                              async () => (await generateReceipt(p.id)).url,
                            )
                          }
                        >
                          {t("payment.receipt")}
                        </Button>
                      )}
                    />
                  );
                })}
              </>
            ) : null}

            {isStaff && parentsModule && parentsPolicy !== "none" ? (
              <GuardiansSection centreId={centreId!} studentId={d.profile.id} />
            ) : null}

            {role === "owner" ? (
              <TransferCard centreId={centreId!} studentId={d.profile.id} onDone={() => void state.reload()} />
            ) : null}

            {isStaff && casesOn ? (
              <StudentCasesSection centreId={centreId!} studentId={d.profile.id} />
            ) : null}

            {isStaff ? <HistorySection centreId={centreId!} studentId={d.profile.id} /> : null}

            <DocumentsSection
              centreId={centreId!}
              ownerProfileId={d.profile.id}
              documents={d.documents}
              onChanged={state.reload}
            />

            <Portal>
              <Dialog visible={enrolOpen} onDismiss={() => setEnrolOpen(false)}>
                <Dialog.Title>{t("students.enrol")}</Dialog.Title>
                <Dialog.Content>
                  <Picker
                    testID="enrol-class"
                    label={t("common.class")}
                    value={classId}
                    onChange={setClassId}
                    options={(classes.data ?? []).map((c) => ({
                      value: c.id,
                      label: withLevel(levelLabel(t, c.level), c.name),
                    }))}
                  />
                </Dialog.Content>
                <Dialog.Actions>
                  <Button onPress={() => setEnrolOpen(false)}>
                    {t("common.cancel")}
                  </Button>
                  <Button
                    testID="enrol-confirm"
                    disabled={!classId}
                    onPress={async () => {
                      await enrolStudent(d.profile.id, classId);
                      setEnrolOpen(false);
                      setFeesKey((k) => k + 1);
                      void state.reload();
                    }}
                  >
                    {t("common.confirm")}
                  </Button>
                </Dialog.Actions>
              </Dialog>
              <Dialog visible={feeOpen} onDismiss={() => setFeeOpen(false)}>
                <Dialog.Title>{t("students.add_fee")}</Dialog.Title>
                <Dialog.Content style={{ gap: 8 }}>
                  <Picker
                    label={t("students.document_type")}
                    value={fee.type}
                    onChange={(v) => setFee((f) => ({ ...f, type: v }))}
                    options={[
                      "exam",
                      "registration",
                      "book",
                      "course",
                      "other",
                    ].map((v) => ({ value: v, label: t(`fee.${v}`) }))}
                  />
                  <TextInput
                    mode="outlined"
                    label={t("payment.amount")}
                    keyboardType="number-pad"
                    value={fee.amount}
                    onChangeText={(v) =>
                      setFee((f) => ({ ...f, amount: v.replace(/\D/g, "") }))
                    }
                  />
                  <TextInput
                    mode="outlined"
                    label={t('common.label')}
                    value={fee.label}
                    onChangeText={(v) => setFee((f) => ({ ...f, label: v }))}
                  />
                </Dialog.Content>
                <Dialog.Actions>
                  <Button onPress={() => setFeeOpen(false)}>
                    {t("common.cancel")}
                  </Button>
                  <Button
                    disabled={!fee.amount}
                    onPress={async () => {
                      await addFee(
                        centreId!,
                        d.profile.id,
                        fee.type,
                        Number(fee.amount),
                        fee.label || t(`fee.${fee.type}`),
                        isoDate(),
                      );
                      setFeeOpen(false);
                      setFee({ type: "exam", amount: "", label: "" });
                      setFeesKey((k) => k + 1);
                      void state.reload();
                    }}
                  >
                    {t("common.save")}
                  </Button>
                </Dialog.Actions>
              </Dialog>
            </Portal>
          </>
        )}
      </AsyncView>
    </Screen>
  );
}
