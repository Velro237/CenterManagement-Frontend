import React from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';
import { Card, Icon, Text } from 'react-native-paper';

import type { ReceiptVerification, Verification } from '@/api/certificates';
import { formatDate, formatXAF } from '@/lib/format';

const LOOK = {
  valid: { icon: 'check-decagram', color: '#0F9D58' },
  revoked: { icon: 'close-octagon', color: '#C62828' },
  replaced: { icon: 'file-replace-outline', color: '#F57C00' },
  not_found: { icon: 'help-circle-outline', color: '#757575' },
} as const;

/** Public verification result (QR target). Shows only what is printed on the certificate. */
export function VerifyView({ v }: { v: Verification }) {
  const { t } = useTranslation();
  const look = LOOK[v.status] ?? LOOK.not_found;
  return (
    <Card mode="outlined" style={{ borderColor: look.color, borderWidth: 2 }} testID="verify-result">
      <Card.Content style={{ gap: 10 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
          <Icon source={look.icon} size={40} color={look.color} />
          <Text variant="headlineSmall" style={{ color: look.color, fontWeight: '700' }} testID="verify-status">
            {t(`verify.status.${v.status}`)}
          </Text>
        </View>
        {v.status === 'not_found' ? (
          <Text>{t('verify.not_found_hint')}</Text>
        ) : (
          <>
            <Text variant="titleLarge" testID="verify-name">
              {v.student_name}
            </Text>
            <Text>{t('verify.line', { type: t(`verify.type.${v.type ?? 'course_certificate'}`), level: v.level })}</Text>
            <Text>{t('verify.centre', { centre: v.centre_name, city: v.centre_city })}</Text>
            {v.issued_at ? <Text>{t('verify.issued', { date: formatDate(v.issued_at), number: v.number })}</Text> : null}
            {v.course_start && v.course_end ? <Text variant="bodySmall">{t('verify.course', { from: formatDate(v.course_start), to: formatDate(v.course_end) })}</Text> : null}
            {v.status === 'replaced' && v.replaced_by_number ? <Text testID="verify-replaced">{t('verify.replaced_by', { number: v.replaced_by_number })}</Text> : null}
            {v.status === 'revoked' ? <Text testID="verify-revoked">{t('verify.revoked', { reason: v.revoked_reason ?? '' })}</Text> : null}
          </>
        )}
        <Text variant="bodySmall" style={{ color: '#757575' }}>
          {t('verify.disclaimer')}
        </Text>
      </Card.Content>
    </Card>
  );
}

const RECEIPT_LOOK = {
  valid: { icon: 'check-decagram', color: '#0F9D58' },
  voided: { icon: 'close-octagon', color: '#C62828' },
  not_found: { icon: 'help-circle-outline', color: '#757575' },
} as const;

/** Public result for a receipt: only what is printed on it. */
export function ReceiptVerifyView({ v }: { v: ReceiptVerification }) {
  const { t } = useTranslation();
  const look = RECEIPT_LOOK[v.status] ?? RECEIPT_LOOK.not_found;
  return (
    <Card mode="outlined" style={{ borderColor: look.color, borderWidth: 2 }} testID="verify-result">
      <Card.Content style={{ gap: 10 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
          <Icon source={look.icon} size={40} color={look.color} />
          <Text variant="headlineSmall" style={{ color: look.color, fontWeight: '700', flexShrink: 1 }} testID="verify-status">
            {t(`verify.receipt.status.${v.status}`)}
          </Text>
        </View>
        {v.status === 'not_found' ? (
          <Text>{t('verify.receipt.not_found_hint')}</Text>
        ) : (
          <>
            <Text variant="titleLarge" testID="verify-amount">
              {formatXAF(v.amount ?? 0)}
            </Text>
            <Text testID="verify-name">{v.student_name}</Text>
            <Text>{t('verify.receipt.line', { number: v.number, date: formatDate(v.paid_at ?? ''), method: t(`payment.method_${v.method}`, { defaultValue: v.method }) })}</Text>
            <Text>{t('verify.centre', { centre: v.centre_name, city: v.centre_city })}</Text>
            {v.status === 'voided' ? <Text testID="verify-voided">{t('verify.receipt.voided', { date: formatDate(v.voided_at ?? '') })}</Text> : null}
          </>
        )}
      </Card.Content>
    </Card>
  );
}
