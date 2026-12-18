import { Stack } from 'expo-router';
import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Button, Card, HelperText, IconButton, List, SegmentedButtons, Switch, Text, TextInput } from 'react-native-paper';

import {
  type CaseKind,
  type CaseProduct,
  caseError,
  checklistText,
  instalmentsText,
  listCaseProducts,
  listStages,
  parseChecklist,
  parseInstalments,
  planError,
  saveCaseProduct,
  saveStages,
  type Stage,
  stageLabel,
} from '@/api/cases';
import { useActive } from '@/auth/AuthProvider';
import { AsyncView, EmptyState, Row, Screen, SectionTitle } from '@/components/ui';
import { useAction } from '@/features/platform/useAction';
import { formatXAF } from '@/lib/format';
import { useAsync } from '@/lib/useAsync';

/** Owner: contract and visa products (price, instalments, checklist) and the pipeline stages. */
export default function CaseProductsScreen() {
  const { t } = useTranslation();
  const { centreId } = useActive();
  const list = useAsync(() => listCaseProducts(centreId!), [centreId], !!centreId);
  const [editing, setEditing] = useState<CaseProduct | 'new' | null>(null);
  const [pipeline, setPipeline] = useState<CaseKind>('contract');
  return (
    <Screen testID="case-products-screen" refreshing={list.loading} onRefresh={list.reload}>
      <Stack.Screen options={{ headerShown: true, title: t('cases.products_title') }} />
      <HelperText type="info">{t('cases.products_hint')}</HelperText>
      <AsyncView state={list}>
        {(products) => (
          <>
            {products.length === 0 ? <EmptyState title={t('cases.no_products')} /> : null}
            {products.map((p) => (
              <List.Item
                key={p.id}
                testID={`case-product-${p.name}`}
                title={p.name}
                description={[
                  t(`cases.kind.${p.kind}`),
                  formatXAF(p.price),
                  t('cases.n_instalments', { count: Math.max(1, p.instalments.length) }),
                  t('cases.n_docs', { count: p.checklist.length }),
                  p.active ? null : t('cases.inactive'),
                ]
                  .filter(Boolean)
                  .join(' · ')}
                left={(x) => <List.Icon {...x} icon={p.kind === 'visa' ? 'passport' : 'file-sign'} />}
                onPress={() => setEditing(p)}
              />
            ))}
            {editing ? (
              <ProductEditor
                key={editing === 'new' ? 'new' : editing.id}
                centreId={centreId!}
                product={editing === 'new' ? null : editing}
                onDone={() => {
                  setEditing(null);
                  void list.reload();
                }}
              />
            ) : (
              <Button mode="contained" icon="plus" onPress={() => setEditing('new')} testID="case-product-new">
                {t('cases.new_product')}
              </Button>
            )}
          </>
        )}
      </AsyncView>
      <SectionTitle>{t('cases.pipeline')}</SectionTitle>
      <SegmentedButtons
        value={pipeline}
        onValueChange={(v) => setPipeline(v as CaseKind)}
        buttons={[
          { value: 'contract', label: t('cases.kind.contract') },
          { value: 'visa', label: t('cases.kind.visa'), testID: 'pipeline-visa' },
        ]}
      />
      {centreId ? <PipelineEditor key={pipeline} centreId={centreId} kind={pipeline} /> : null}
    </Screen>
  );
}

function ProductEditor({ centreId, product, onDone }: { centreId: string; product: CaseProduct | null; onDone: () => void }) {
  const { t } = useTranslation();
  const a = useAction();
  const [kind, setKind] = useState<CaseKind>(product?.kind ?? 'contract');
  const [name, setName] = useState(product?.name ?? '');
  const [price, setPrice] = useState(product ? String(product.price) : '');
  const [plan, setPlan] = useState(product ? instalmentsText(product.instalments) : '');
  const [docs, setDocs] = useState(product ? checklistText(product.checklist) : '');
  const [active, setActive] = useState(product?.active ?? true);
  const parsed = parseInstalments(plan);
  const priceN = Number(price.replace(/\s/g, ''));
  const sumErr = Number.isInteger(priceN) ? planError(priceN, parsed.items) : null;
  const valid = name.trim().length > 0 && Number.isInteger(priceN) && priceN >= 0 && !parsed.bad.length && !sumErr;
  return (
    <Card mode="outlined" testID="case-product-editor">
      <Card.Title title={product ? product.name : t('cases.new_product')} />
      <Card.Content style={{ gap: 8 }}>
        {product?.open_files ? <HelperText type="info">{t('cases.forward_hint', { count: product.open_files })}</HelperText> : null}
        <SegmentedButtons
          value={kind}
          onValueChange={(v) => setKind(v as CaseKind)}
          buttons={[
            { value: 'contract', label: t('cases.kind.contract') },
            { value: 'visa', label: t('cases.kind.visa'), testID: 'case-product-kind-visa' },
          ]}
        />
        <TextInput dense mode="outlined" label={t('cases.product_name')} value={name} onChangeText={setName} testID="case-product-name" />
        <TextInput dense mode="outlined" label={t('cases.price')} value={price} onChangeText={setPrice} keyboardType="numeric" testID="case-product-price" />
        <TextInput
          mode="outlined"
          multiline
          label={t('cases.instalments')}
          placeholder={'Acompte; 100000; 0\nSolde; 100000; 30'}
          value={plan}
          onChangeText={setPlan}
          testID="case-product-plan"
        />
        <HelperText type={parsed.bad.length || sumErr ? 'error' : 'info'}>
          {parsed.bad.length
            ? t('cases.bad_lines', { lines: parsed.bad.join(', ') })
            : sumErr
              ? t('cases.err.sum', { sum: sumErr.sum, price: priceN })
              : t('cases.instalments_hint')}
        </HelperText>
        <TextInput mode="outlined" multiline label={t('cases.checklist')} value={docs} onChangeText={setDocs} testID="case-product-docs" />
        <HelperText type="info">{t('cases.checklist_hint')}</HelperText>
        <Row>
          <Text>{t('cases.active')}</Text>
          <Switch value={active} onValueChange={setActive} />
        </Row>
        {a.error ? <HelperText type="error">{caseError(t, a.error)}</HelperText> : null}
        <Row>
          <Button onPress={onDone}>{t('common.cancel')}</Button>
          <Button
            mode="contained"
            testID="case-product-save"
            disabled={!valid || a.busy}
            loading={a.busy}
            onPress={async () => {
              const id = await a.run(() =>
                saveCaseProduct(centreId, { id: product?.id, kind, name, price: priceN, instalments: parsed.items, checklist: parseChecklist(docs), active }),
              );
              if (id) onDone();
            }}
          >
            {t('common.save')}
          </Button>
        </Row>
      </Card.Content>
    </Card>
  );
}

function PipelineEditor({ centreId, kind }: { centreId: string; kind: CaseKind }) {
  const state = useAsync(() => listStages(centreId, kind), [centreId, kind]);
  return <AsyncView state={state}>{(stages) => <StageList key={stages.map((s) => s.id).join()} centreId={centreId} kind={kind} initial={stages} />}</AsyncView>;
}

function StageList({ centreId, kind, initial }: { centreId: string; kind: CaseKind; initial: Stage[] }) {
  const { t } = useTranslation();
  const a = useAction();
  const [stages, setStages] = useState<Stage[]>(initial);
  const [added, setAdded] = useState('');
  const [saved, setSaved] = useState(false);
  const move = (i: number, d: number) =>
    setStages((s) => {
      const n = [...s];
      [n[i], n[i + d]] = [n[i + d], n[i]];
      return n;
    });
  return (
    <Card mode="outlined" testID="pipeline-editor">
      <Card.Content style={{ gap: 4 }}>
        {stages.map((s, i) => (
          <Row key={s.id ?? `new-${i}`}>
            <TextInput
              dense
              mode="outlined"
              style={{ flex: 1, minWidth: 140 }}
              label={s.code && !s.name ? stageLabel(t, s) : t('cases.stage_name')}
              value={s.name ?? ''}
              placeholder={stageLabel(t, s)}
              onChangeText={(v) => setStages((x) => x.map((y, j) => (j === i ? { ...y, name: v || null } : y)))}
            />
            {s.closes ? <List.Icon icon="flag-checkered" /> : null}
            <IconButton icon="arrow-up" disabled={i === 0} onPress={() => move(i, -1)} />
            <IconButton icon="arrow-down" disabled={i === stages.length - 1} onPress={() => move(i, 1)} />
            <IconButton icon="delete-outline" disabled={!!s.files || s.closes} onPress={() => setStages((x) => x.filter((_, j) => j !== i))} />
          </Row>
        ))}
        <Row>
          <TextInput
            dense
            mode="outlined"
            style={{ flex: 1, minWidth: 160 }}
            label={t('cases.new_stage')}
            value={added}
            onChangeText={setAdded}
            testID="pipeline-new"
          />
          <Button
            icon="plus"
            disabled={!added.trim()}
            testID="pipeline-add"
            onPress={() => {
              // new stages go before the closing stage
              setStages((x) => {
                const at = x.findIndex((s) => s.closes);
                const n = [...x];
                n.splice(at < 0 ? n.length : at, 0, { code: null, name: added.trim(), closes: false });
                return n;
              });
              setAdded('');
            }}
          >
            {t('common.add')}
          </Button>
        </Row>
        {a.error ? <HelperText type="error">{caseError(t, a.error)}</HelperText> : null}
        {saved ? <HelperText type="info">{t('cases.pipeline_saved')}</HelperText> : null}
        <Button
          mode="contained"
          testID="pipeline-save"
          disabled={a.busy}
          onPress={async () => {
            const r = await a.run(() => saveStages(centreId, kind, stages));
            if (r) {
              setStages(r);
              setSaved(true);
            }
          }}
        >
          {t('common.save')}
        </Button>
      </Card.Content>
    </Card>
  );
}
