import * as ImagePicker from 'expo-image-picker';
import { Stack } from 'expo-router';
import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Button, Card, HelperText, SegmentedButtons, Text, TextInput } from 'react-native-paper';

import { getCentreLogo, getDefaultTemplate, saveTemplate, setCentreLogo, type Template } from '@/api/certificates';
import { useActive } from '@/auth/AuthProvider';
import { AsyncView, Row, Screen } from '@/components/ui';
import { uploadFile } from '@/lib/upload';
import { useAsync } from '@/lib/useAsync';
import { errorText } from '@/lib/errors';

export function isHexColor(s: string): boolean {
  return /^#[0-9a-fA-F]{6}$/.test(s);
}

function Editor({ initial, centreId, initialLogo }: { initial: Template; centreId: string; initialLogo: string | null }) {
  const { t } = useTranslation();
  const [tpl, setTpl] = useState<Template>(initial);
  const [busy, setBusy] = useState(false);
  const [logo, setLogo] = useState<string | null>(initialLogo);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const set = (patch: Partial<Template['layout']>) => setTpl((x) => ({ ...x, layout: { ...x.layout, ...patch } }));
  const lang = tpl.language;

  const pickImage = async (field: 'signature_image_path' | 'stamp_image_path' | 'logo') => {
    const r = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], quality: 1 });
    if (r.canceled || !r.assets[0]) return;
    const a = r.assets[0];
    setBusy(true);
    try {
      const path = await uploadFile('branding', `${centreId}/${field === 'logo' ? 'logo' : 'certificates'}`, { uri: a.uri, name: a.fileName ?? 'image.png', mimeType: a.mimeType ?? 'image/png', isImage: true }, { transparent: true, width: 800 });
      if (field === 'logo') {
        // the logo belongs to the centre, not to the template: saved at once
        await setCentreLogo(centreId, path);
        setLogo(path);
        setMsg({ ok: true, text: t('common.saved') });
      } else {
        setTpl((x) => ({ ...x, [field]: path }));
      }
    } catch (e) {
      setMsg({ ok: false, text: errorText(t, e) });
    } finally {
      setBusy(false);
    }
  };

  const save = async () => {
    if (tpl.layout.primary_color && !isHexColor(tpl.layout.primary_color)) {
      setMsg({ ok: false, text: t('certs.tpl.bad_color') });
      return;
    }
    setBusy(true);
    try {
      await saveTemplate(tpl);
      setMsg({ ok: true, text: t('common.saved') });
    } catch (e) {
      setMsg({ ok: false, text: errorText(t, e) });
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <Text variant="bodySmall">{t('certs.tpl.hint')}</Text>
      <TextInput mode="outlined" label={t('certs.tpl.name')} value={tpl.name} onChangeText={(v) => setTpl((x) => ({ ...x, name: v }))} />
      <SegmentedButtons
        value={tpl.type}
        onValueChange={(v) => setTpl((x) => ({ ...x, type: v as Template['type'] }))}
        buttons={[
          { value: 'attestation_de_niveau', label: t('verify.type.attestation_de_niveau') },
          { value: 'course_certificate', label: t('verify.type.course_certificate') },
        ]}
      />
      <SegmentedButtons
        value={lang}
        onValueChange={(v) => setTpl((x) => ({ ...x, language: v as Template['language'] }))}
        buttons={[
          { value: 'fr', label: 'Français' },
          { value: 'en', label: 'English' },
          { value: 'de', label: 'Deutsch' },
        ]}
      />
      <TextInput mode="outlined" label={t('certs.tpl.color')} value={tpl.layout.primary_color ?? ''} onChangeText={(v) => set({ primary_color: v })} testID="tpl-color" />
      <TextInput mode="outlined" label={t('certs.tpl.title')} value={tpl.layout[`title_${lang}`] ?? ''} onChangeText={(v) => set({ [`title_${lang}`]: v })} testID="tpl-title" />
      <TextInput mode="outlined" label={t('certs.tpl.note')} value={tpl.layout[`note_${lang}`] ?? ''} onChangeText={(v) => set({ [`note_${lang}`]: v })} maxLength={120} />
      <Card mode="outlined">
        <Card.Content style={{ gap: 6 }}>
          <Text testID="tpl-logo-state">{t('certs.tpl.logo')}: {logo ? '✓' : '–'}</Text>
          <Text>{t('certs.tpl.signature')}: {tpl.signature_image_path ? '✓' : '–'}</Text>
          <Text>{t('certs.tpl.stamp')}: {tpl.stamp_image_path ? '✓' : '–'}</Text>
          <Row>
            <Button icon="image" onPress={() => pickImage('logo')} disabled={busy} testID="tpl-upload-logo">
              {t('certs.tpl.upload_logo')}
            </Button>
            <Button icon="draw" onPress={() => pickImage('signature_image_path')} disabled={busy}>
              {t('certs.tpl.upload_signature')}
            </Button>
            <Button icon="stamper" onPress={() => pickImage('stamp_image_path')} disabled={busy}>
              {t('certs.tpl.upload_stamp')}
            </Button>
          </Row>
        </Card.Content>
      </Card>
      {msg ? <HelperText type={msg.ok ? 'info' : 'error'} testID="tpl-msg">{msg.text}</HelperText> : null}
      <Button mode="contained" icon="content-save" onPress={save} loading={busy} disabled={busy} testID="tpl-save">
        {t('common.save')}
      </Button>
    </>
  );
}

export default function TemplateScreen() {
  const { t } = useTranslation();
  const { centreId } = useActive();
  const tpl = useAsync(async () => ({ tpl: await getDefaultTemplate(centreId!), logo: await getCentreLogo(centreId!) }), [centreId], !!centreId);
  return (
    <Screen testID="template-screen">
      <Stack.Screen options={{ headerShown: true, title: t('certs.template') }} />
      <AsyncView state={tpl}>
        {({ tpl: x, logo }) => (
          <Editor
            centreId={centreId!}
            initialLogo={logo}
            initial={x ?? { id: '', centre_id: centreId!, name: 'Attestation', type: 'attestation_de_niveau', language: 'fr', layout: {}, signature_image_path: null, stamp_image_path: null, is_default: true }}
          />
        )}
      </AsyncView>
    </Screen>
  );
}
