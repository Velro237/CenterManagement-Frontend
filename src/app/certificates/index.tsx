import { router, Stack, useLocalSearchParams } from 'expo-router';
import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Share } from 'react-native';
import { Button, HelperText, SegmentedButtons, Text } from 'react-native-paper';

import { ChipFilter, countActive, FilterBar } from '@/components/filters';
import { distinctOptions, matchesSearch } from '@/lib/filters';
import {
  approveCertificate,
  type CertificateRow,
  type CertStatus,
  generateCertificatePdf,
  issueClass,
  listCertificates,
  prepareClass,
  reissueCertificate,
  revokeCertificate,
} from '@/api/certificates';
import { useActive } from '@/auth/AuthProvider';
import { AsyncView, EmptyState, Row, Screen } from '@/components/ui';
import { APP_PUBLIC_URL } from '@/config';
import { type CertActions, CertificateCard } from '@/features/certificates/CertificateCard';
import { openUrl, openUrlFrom } from '@/lib/open';
import { useAsync } from '@/lib/useAsync';
import { errorText } from '@/lib/errors';

export function verifyLink(token: string) {
  return `${APP_PUBLIC_URL.replace(/\/$/, '')}/verify/${token}`;
}

/** Owner: approve / batch issue / reissue / revoke. Front desk: prepare + preview. Student: own certificates. */
export default function CertificatesScreen() {
  const { t } = useTranslation();
  const { classId, className } = useLocalSearchParams<{ classId?: string; className?: string }>();
  const { centreId, role, profileId } = useActive();
  const isOwner = role === 'owner';
  const isStaff = isOwner || role === 'front_desk';
  const [filter, setFilter] = useState<'draft' | 'issued' | 'all'>(isStaff ? 'draft' : 'all');
  const [msg, setMsg] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [q, setQ] = useState('');
  const [level, setLevel] = useState<string | null>(null);
  const list = useAsync(
    () => listCertificates({ centreId: isStaff ? centreId : null, classId: classId ?? null, studentId: isStaff ? null : profileId, status: filter === 'all' ? null : (filter as CertStatus) }),
    [centreId, classId, filter, profileId, isStaff],
    !!centreId,
  );

  const pdf = async (c: CertificateRow) => {
    await openUrlFrom(async () => (await generateCertificatePdf(c.id)).url);
  };
  const actions: CertActions = isStaff
    ? {
        pdf,
        approve: isOwner ? (c) => approveCertificate(c.id).then(() => pdf({ ...c, status: 'issued' })) : undefined,
        reissue: isOwner ? (c, name, reason) => reissueCertificate(c.id, name && name !== (c.data.student_name ?? c.student_name) ? { student_name: name } : {}, reason) : undefined,
        revoke: isOwner ? (c, reason) => revokeCertificate(c.id, reason) : undefined,
      }
    : {
        pdf,
        share: (c) => {
          const url = verifyLink(c.verification_token);
          Share.share({ message: t('certs.share_message', { level: c.level, url }) }).catch(() => openUrl(url));
        },
      };

  const batch = async (fn: () => Promise<string>) => {
    setBusy(true);
    setMsg(null);
    try {
      setMsg(await fn());
      await list.reload();
    } catch (e) {
      setMsg(errorText(t, e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Screen testID="certificates-screen" refreshing={list.loading} onRefresh={list.reload}>
      <Stack.Screen options={{ headerShown: true, title: isStaff ? t('certs.title') : t('certs.mine') }} />
      {isStaff ? (
        <>
          {classId ? <Text variant="titleSmall">{t('certs.for_class', { name: className ?? '' })}</Text> : null}
          <SegmentedButtons
            value={filter}
            onValueChange={(v) => setFilter(v as typeof filter)}
            buttons={[
              { value: 'draft', label: t('certs.status.draft'), testID: 'certs-filter-draft' },
              { value: 'issued', label: t('certs.status.issued'), testID: 'certs-filter-issued' },
              { value: 'all', label: t('common.all'), testID: 'certs-filter-all' },
            ]}
          />
          <Row style={{ flexWrap: 'wrap' }}>
            {classId ? (
              <Button icon="file-document-multiple-outline" mode="outlined" disabled={busy} testID="certs-prepare-class" onPress={() => batch(async () => t('certs.prepared', { count: (await prepareClass(classId)).drafts }))}>
                {t('certs.prepare_class')}
              </Button>
            ) : null}
            {classId && isOwner ? (
              <Button icon="check-all" mode="contained" disabled={busy} testID="certs-issue-class" onPress={() => batch(async () => t('certs.issued_count', { count: (await issueClass(classId)).length }))}>
                {t('certs.issue_class')}
              </Button>
            ) : null}
            {isOwner ? (
              <Button icon="palette-outline" onPress={() => router.push('/certificates/template')} testID="certs-template">
                {t('certs.template')}
              </Button>
            ) : null}
          </Row>
          {msg ? <HelperText type="info" testID="certs-msg">{msg}</HelperText> : null}
        </>
      ) : null}
      <AsyncView state={list}>
        {(rows) =>
          rows.length === 0 ? (
            <EmptyState icon="certificate-outline" title={t('certs.none')} hint={isStaff ? t('certs.none_hint_staff') : t('certs.none_hint_student')} />
          ) : (
            <>
              {isStaff ? (
                <FilterBar
                  testID="certs-filters"
                  placeholder={t('filters.search_certs')}
                  search={q}
                  onSearch={setQ}
                  active={countActive(level)}
                  onReset={() => {
                    setLevel(null);
                    setQ('');
                  }}
                  resultText={t('filters.results', { count: rows.filter((c) => (!level || c.level === level) && matchesSearch(q, c.student_name, c.number, c.class_name)).length, total: rows.length })}
                >
                  <ChipFilter label={t('common.level')} testID="certs-filter-level" value={level} onChange={setLevel} options={distinctOptions(rows, (c) => ({ value: c.level, label: c.level }))} />
                </FilterBar>
              ) : null}
              {rows.filter((c) => (!level || c.level === level) && matchesSearch(q, c.student_name, c.number, c.class_name)).map((c) => (
                <CertificateCard key={c.id} c={c} actions={actions} onChanged={list.reload} />
              ))}
            </>
          )
        }
      </AsyncView>
    </Screen>
  );
}
