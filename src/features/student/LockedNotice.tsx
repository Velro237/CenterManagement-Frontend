import React from 'react';
import { useTranslation } from 'react-i18next';

import { useActive } from '@/auth/AuthProvider';
import { EmptyState } from '@/components/ui';
import { supabase } from '@/lib/supabase';
import { useAsync } from '@/lib/useAsync';

/** Open payment block of the signed-in student in the active centre (RLS: own rows only). */
export async function myPaymentBlock(centreId: string, profileId: string): Promise<{ id: string; scopes: string[] } | null> {
  const { data, error } = await supabase
    .from('payment_blocks')
    .select('id, scopes')
    .eq('centre_id', centreId)
    .eq('student_id', profileId)
    .is('lifted_at', null)
    .is('deleted_at', null)
    .limit(1);
  if (error) throw new Error(error.message);
  return (data?.[0] as { id: string; scopes: string[] } | undefined) ?? null;
}

export function useMyPaymentBlock() {
  const { centreId, profileId, role } = useActive();
  return useAsync(() => myPaymentBlock(centreId!, profileId!), [centreId, profileId], !!centreId && !!profileId && role === 'student');
}

/**
 * Locked content: a student blocked for non-payment is told so (and where to go), instead of being
 * asked to buy a level pass they already have.
 */
export function LockedNotice({ hintKey = 'learn.locked_hint' }: { hintKey?: string }) {
  const { t } = useTranslation();
  const block = useMyPaymentBlock();
  if (block.data) return <EmptyState icon="lock-alert" title={t('fees.blocked')} hint={t('fees.blocked_student_hint')} />;
  return <EmptyState icon="lock" title={t('learn.locked')} hint={t(hintKey)} />;
}
