import { router, Stack, useLocalSearchParams } from "expo-router";
import React, { Suspense, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, HelperText } from "react-native-paper";

import {
  addPriorCertificate,
  detailsToForm,
  detailsValid,
  getStudentFile,
  type PriorCertificate,
  saveStudentDetails,
  type StudentDetails,
  type StudentFile,
} from "@/api/studentFile";
import { useStudentStrings } from "@/i18n/student";
import { useActive } from "@/auth/AuthProvider";
import { AsyncView, EmptyState, Loading, Screen } from "@/components/ui";
import { useRight } from "@/features/staff/useRights";
import { errorText } from "@/lib/errors";
import { useAsync } from "@/lib/useAsync";

// loaded on demand: keeps the first download small
const StudentDetailsForm = React.lazy(
  () => import("@/features/students/StudentDetailsForm"),
);

/** Edit the registration details of a student (address, contact person, goal, certificates already held, notes). */
export default function StudentDetailsScreen() {
  const { t } = useTranslation();
  const strings = useStudentStrings();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { centreId } = useActive();
  const allowed = useRight("students");
  const file = useAsync(
    () => getStudentFile(centreId!, id),
    [centreId, id],
    !!centreId && !!id,
  );
  return (
    <Screen testID="student-details-edit">
      <Stack.Screen
        options={{
          headerShown: true,
          title: file.data
            ? `${t("sdetails.edit")} · ${file.data.student.full_name}`
            : t("sdetails.edit"),
        }}
      />
      {!allowed ? (
        <EmptyState icon="lock-outline" title={t("errors.right_missing")} />
      ) : (
        <AsyncView state={file}>
          {(f) =>
            !strings ? (
              <Loading />
            ) : (
              <Editor f={f} centreId={centreId!} id={id} />
            )
          }
        </AsyncView>
      )}
    </Screen>
  );
}

function Editor({
  f,
  centreId,
  id,
}: {
  f: StudentFile;
  centreId: string;
  id: string;
}) {
  const { t } = useTranslation();
  const [d, setD] = useState<StudentDetails>(() => detailsToForm(f.details));
  const [certs, setCerts] = useState<PriorCertificate[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  return (
    <>
      <Suspense fallback={<Loading />}>
        <StudentDetailsForm
          value={d}
          onChange={setD}
          certs={certs}
          onCertsChange={setCerts}
        />
      </Suspense>
      {error ? <HelperText type="error">{error}</HelperText> : null}
      <Button
        mode="contained"
        testID="details-save"
        loading={busy}
        disabled={busy || !detailsValid(d, certs)}
        onPress={async () => {
          setBusy(true);
          setError(null);
          try {
            await saveStudentDetails(centreId, id, d);
            for (const c of certs) await addPriorCertificate(centreId, id, c);
            router.back();
          } catch (e) {
            setError(errorText(t, e));
          } finally {
            setBusy(false);
          }
        }}
      >
        {t("common.save")}
      </Button>
    </>
  );
}
