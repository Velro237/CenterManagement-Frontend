import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Button, Card, Dialog, HelperText, Portal, Text, TextInput } from 'react-native-paper';

import type { CertificateRow, CertStatus } from '@/api/certificates';
import { StatusChip } from '@/components/ui';
import { formatDate } from '@/lib/format';
import { errorText } from '@/lib/errors';

export const STATUS_COLOR: Record<CertStatus, string> = { draft: '#F9A825', issued: '#0F9D58', replaced: '#757575', revoked: '#C62828' };

const PASS_PCT = 60;
const SKILLS = ['lesen', 'horen', 'schreiben', 'sprechen'] as const;

/** Results below the usual pass mark (60 %) that the owner should see before signing a certificate. */
export function certWeakness(c: Pick<CertificateRow, 'data'>): { total: number | null; skills: (typeof SKILLS)[number][] } | null {
  const total = c.data.final_grade_pct ?? null;
  const mods = c.data.modules ?? {};
  const skills = SKILLS.filter((k) => mods[k] != null && Number(mods[k]) < PASS_PCT);
  const lowTotal = total != null && total < PASS_PCT;
  return lowTotal || skills.length ? { total: lowTotal ? total : null, skills } : null;
}

export interface CertActions {
  approve?: (c: CertificateRow) => Promise<unknown>;
  pdf?: (c: CertificateRow) => Promise<unknown>;
  reissue?: (c: CertificateRow, studentName: string, reason: string) => Promise<unknown>;
  revoke?: (c: CertificateRow, reason: string) => Promise<unknown>;
  share?: (c: CertificateRow) => void;
}

/** One certificate with the actions the current role may take (the server re-checks every one). */
export function CertificateCard({ c, actions, onChanged }: { c: CertificateRow; actions: CertActions; onChanged?: () => void }) {
  const { t } = useTranslation();
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [dialog, setDialog] = useState<'revoke' | 'reissue' | null>(null);
  const [reason, setReason] = useState('');
  const [name, setName] = useState(c.data.student_name ?? c.student_name);
  const weak = c.status === 'draft' ? certWeakness(c) : null;
  const [confirmWeak, setConfirmWeak] = useState(false);

  const run = async (key: string, fn: () => Promise<unknown>) => {
    setBusy(key);
    setError(null);
    try {
      await fn();
      setDialog(null);
      onChanged?.();
    } catch (e) {
      setError(errorText(t, e));
    } finally {
      setBusy(null);
    }
  };

  return (
    <Card mode="outlined" testID={`cert-${c.id}`}>
      <Card.Title
        title={`${c.student_name} · ${c.level}`}
        subtitle={[c.status === 'draft' ? t('certs.not_numbered') : c.number, c.class_name, c.issued_at ? formatDate(c.issued_at) : null].filter(Boolean).join(' · ')}
        right={() => <StatusChip label={t(`certs.status.${c.status}`)} color={STATUS_COLOR[c.status]} />}
        rightStyle={{ marginRight: 12 }}
      />
      {c.revoked_reason ? (
        <Card.Content>
          <Text variant="bodySmall">{t('certs.revoked_reason', { reason: c.revoked_reason })}</Text>
        </Card.Content>
      ) : null}
      {weak ? (
        <Card.Content>
          <HelperText type="error" testID="cert-weak">
            {[
              weak.total != null ? t('certs.weak_total', { pct: weak.total }) : null,
              weak.skills.length ? t('certs.weak_skills', { list: weak.skills.map((k) => t(`certs.skill_${k}`)).join(', ') }) : null,
            ]
              .filter(Boolean)
              .join(' ')}{' '}
            {t('certs.weak_check')}
          </HelperText>
        </Card.Content>
      ) : null}
      {error ? <HelperText type="error">{error}</HelperText> : null}
      <Card.Actions style={{ flexWrap: 'wrap' }}>
        {actions.pdf ? (
          <Button icon="file-pdf-box" onPress={() => run('pdf', () => actions.pdf!(c))} loading={busy === 'pdf'} disabled={!!busy} testID="cert-pdf">
            {c.status === 'draft' ? t('certs.preview') : t('certs.pdf')}
          </Button>
        ) : null}
        {actions.share && c.status === 'issued' ? (
          <Button icon="share-variant" onPress={() => actions.share!(c)} testID="cert-share">
            {t('certs.share')}
          </Button>
        ) : null}
        {actions.approve && c.status === 'draft' ? (
          <Button
            mode="contained"
            icon="check-decagram"
            buttonColor={weak && confirmWeak ? '#C62828' : undefined}
            onPress={() => (weak && !confirmWeak ? setConfirmWeak(true) : run('approve', () => actions.approve!(c)))}
            loading={busy === 'approve'}
            disabled={!!busy}
            testID={weak && confirmWeak ? 'cert-approve-confirm' : 'cert-approve'}
          >
            {weak && confirmWeak ? t('certs.approve_anyway') : t('certs.approve')}
          </Button>
        ) : null}
        {actions.reissue && c.status === 'issued' ? (
          <Button icon="file-replace-outline" onPress={() => setDialog('reissue')} disabled={!!busy} testID="cert-reissue">
            {t('certs.reissue')}
          </Button>
        ) : null}
        {actions.revoke && c.status === 'issued' ? (
          <Button icon="cancel" textColor="#C62828" onPress={() => setDialog('revoke')} disabled={!!busy} testID="cert-revoke">
            {t('certs.revoke')}
          </Button>
        ) : null}
      </Card.Actions>
      <Portal>
        <Dialog visible={dialog !== null} onDismiss={() => setDialog(null)}>
          <Dialog.Title>{dialog === 'revoke' ? t('certs.revoke_title') : t('certs.reissue_title')}</Dialog.Title>
          <Dialog.Content style={{ gap: 8 }}>
            <Text variant="bodySmall">{dialog === 'revoke' ? t('certs.revoke_hint') : t('certs.reissue_hint')}</Text>
            {dialog === 'reissue' ? <TextInput mode="outlined" dense label={t('certs.student_name')} value={name} onChangeText={setName} testID="cert-reissue-name" /> : null}
            <TextInput mode="outlined" dense label={t('certs.reason')} value={reason} onChangeText={setReason} testID="cert-reason" />
            {error ? <HelperText type="error">{error}</HelperText> : null}
          </Dialog.Content>
          <Dialog.Actions>
            <Button onPress={() => setDialog(null)}>{t('common.cancel')}</Button>
            <Button
              mode="contained"
              disabled={reason.trim().length < 3 || !!busy}
              loading={!!busy}
              testID="cert-dialog-confirm"
              onPress={() => (dialog === 'revoke' ? run('revoke', () => actions.revoke!(c, reason.trim())) : run('reissue', () => actions.reissue!(c, name.trim(), reason.trim())))}
            >
              {dialog === 'revoke' ? t('certs.revoke') : t('certs.reissue')}
            </Button>
          </Dialog.Actions>
        </Dialog>
      </Portal>
    </Card>
  );
}
