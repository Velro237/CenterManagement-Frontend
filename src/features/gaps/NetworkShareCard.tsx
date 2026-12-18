import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Button, Card, Checkbox, HelperText, List, SegmentedButtons, TextInput } from 'react-native-paper';

import { networkShare, type ShareResult, type ShareWhat } from '@/api/gaps';
import { Picker } from '@/features/common/Picker';
import { useAction } from '@/features/platform/useAction';

/** Network head: copy price lists or message templates from one branch to others; preview first, then apply with a reason. */
export function NetworkShareCard({ orgId, branches }: { orgId: string; branches: { id: string; name: string }[] }) {
  const { t } = useTranslation();
  const [what, setWhat] = useState<ShareWhat>('fee_plans');
  const [source, setSource] = useState(branches[0]?.id ?? '');
  const [targets, setTargets] = useState<string[]>([]);
  const [preview, setPreview] = useState<ShareResult | null>(null);
  const [reason, setReason] = useState('');
  const [done, setDone] = useState<ShareResult | null>(null);
  const a = useAction();
  const reset = () => {
    setPreview(null);
    setDone(null);
  };
  return (
    <Card mode="outlined" testID="network-share">
      <Card.Title title={t('share.title')} subtitle={t('share.hint')} subtitleNumberOfLines={3} />
      <Card.Content style={{ gap: 8 }}>
        <SegmentedButtons
          value={what}
          onValueChange={(v) => (setWhat(v as ShareWhat), reset())}
          buttons={[
            { value: 'fee_plans', label: t('share.fee_plans'), testID: 'share-what-fee_plans' },
            { value: 'templates', label: t('share.templates'), testID: 'share-what-templates' },
          ]}
        />
        <Picker
          label={t('share.source')}
          value={source}
          onChange={(v) => (setSource(v), setTargets((x) => x.filter((y) => y !== v)), reset())}
          testID="share-source"
          options={branches.map((b) => ({ value: b.id, label: b.name }))}
        />
        {branches
          .filter((b) => b.id !== source)
          .map((b) => (
            <Checkbox.Item
              key={b.id}
              testID={`share-target-${b.id}`}
              label={b.name}
              status={targets.includes(b.id) ? 'checked' : 'unchecked'}
              onPress={() => (setTargets((x) => (x.includes(b.id) ? x.filter((y) => y !== b.id) : [...x, b.id])), reset())}
            />
          ))}
        <Button
          mode="outlined"
          icon="eye-outline"
          testID="share-preview"
          disabled={!source || !targets.length || a.busy}
          onPress={async () => {
            const r = await a.run(() => networkShare(orgId, source, what, targets));
            if (r) setPreview(r);
          }}
        >
          {t('share.preview')}
        </Button>
        {(done ?? preview)?.targets.map((x) => (
          <List.Item
            key={x.centre_id}
            testID={`share-result-${x.centre_id}`}
            title={x.centre}
            description={[
              t('share.new', { count: x.new }),
              t('share.replaced', { count: x.replaced }),
              x.unmatched.length ? t('share.unmatched', { names: x.unmatched.join(', ') }) : null,
            ]
              .filter(Boolean)
              .join(' · ')}
            descriptionNumberOfLines={3}
            left={(p) => <List.Icon {...p} icon={done ? 'check-circle' : 'eye-outline'} />}
          />
        ))}
        {preview && !done ? (
          <>
            <HelperText type="info">{t('share.forward_hint')}</HelperText>
            <TextInput dense mode="outlined" label={t('share.reason')} value={reason} onChangeText={setReason} testID="share-reason" />
            <Button
              mode="contained"
              icon="share-variant"
              testID="share-apply"
              disabled={reason.trim().length < 3 || a.busy}
              loading={a.busy}
              onPress={async () => {
                const r = await a.run(() => networkShare(orgId, source, what, targets, true, reason));
                if (r) setDone(r);
              }}
            >
              {t('share.apply')}
            </Button>
          </>
        ) : null}
        {done ? <HelperText type="info">{t('share.done')}</HelperText> : null}
        {a.error ? <HelperText type="error">{a.error}</HelperText> : null}
      </Card.Content>
    </Card>
  );
}
