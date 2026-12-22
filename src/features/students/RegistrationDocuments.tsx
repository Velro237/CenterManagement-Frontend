import * as DocumentPicker from 'expo-document-picker';
import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Linking, Platform, View } from 'react-native';
import { Button, HelperText, IconButton, Text } from 'react-native-paper';

import { STUDENT_DOCUMENT_LIMIT, type StudentDocument } from '@/api/studentDocuments';
import { Panel, Row } from '@/components/ui';
import { Picker } from '@/features/common/Picker';
import { errorText } from '@/lib/errors';
import { downloadUrlFrom, saveBlob } from '@/lib/open';
import { palette } from '@/theme';

const TYPES = ['id_card', 'passport', 'birth_certificate', 'certificate', 'other'];

export function RegistrationDocuments({
  files,
  onChange,
  disabled,
}: {
  files: StudentDocument[];
  onChange: React.Dispatch<React.SetStateAction<StudentDocument[]>>;
  disabled: boolean;
}) {
  const { t } = useTranslation();
  const [type, setType] = useState('id_card');
  const [error, setError] = useState<string>();
  const label = (value: string) => t(`students.doc_type.${value}`);

  async function pick() {
    setError(undefined);
    try {
      const result = await DocumentPicker.getDocumentAsync({
        type: ['application/pdf', 'image/*'],
        copyToCacheDirectory: true,
        base64: false,
      });
      if (result.canceled) return;
      const asset = result.assets[0];
      if ((asset.size ?? asset.file?.size ?? 0) > STUDENT_DOCUMENT_LIMIT) {
        setError(t('students.doc_too_large', { mb: 10 }));
        return;
      }
      const mimeType = asset.mimeType || asset.file?.type ||
        (/\.pdf$/i.test(asset.name) ? 'application/pdf' : '');
      if (mimeType !== 'application/pdf' && !mimeType.startsWith('image/')) {
        setError(t('errors.invalid'));
        return;
      }
      onChange((previous) => [...previous, {
        type,
        title: label(type),
        file: { uri: asset.uri, name: asset.name, mimeType, isImage: mimeType.startsWith('image/'), file: asset.file },
      }]);
    } catch (e) {
      setError(errorText(t, e));
    }
  }

  async function download(file: StudentDocument['file']) {
    setError(undefined);
    try {
      if (Platform.OS === 'web') {
        if (file.file) {
          saveBlob(file.name, file.file);
        } else {
          await downloadUrlFrom(async () => file.uri, file.name);
        }
      } else {
        const { isAvailableAsync, shareAsync } = await import('expo-sharing');
        if (await isAvailableAsync()) await shareAsync(file.uri, { mimeType: file.mimeType });
        else await Linking.openURL(file.uri);
      }
    } catch (e) {
      setError(errorText(t, e));
    }
  }

  return (
    <Panel title={t('sdetails.registration_docs')} icon="file-document-outline" testID="new-student-documents">
      <Text variant="bodySmall" style={{ color: palette.muted }}>{t('sdetails.registration_docs_hint')}</Text>
      {!disabled && (
        <Row>
          <Picker label={t('students.document_type')} testID="registration-doc-type" value={type} onChange={setType}
            options={TYPES.map((value) => ({ value, label: label(value) }))} />
          <Button icon="paperclip" mode="outlined" testID="registration-doc-pick" onPress={() => void pick()}>
            {t('students.upload_file')}
          </Button>
        </Row>
      )}
      {files.map((document, index) => (
        <Row key={index}>
          <View style={{ flex: 1, minWidth: 0 }}>
            <Text variant="labelLarge">{label(document.type)}</Text>
            <Text numberOfLines={2} style={{ color: palette.muted }}>{document.file.name}</Text>
          </View>
          <Button compact icon="download" testID={`registration-doc-download-${index}`} onPress={() => void download(document.file)}>
            {t('students.doc_download')}
          </Button>
          {!disabled && (
            <IconButton icon="close" accessibilityLabel={t('common.delete')} testID={`registration-doc-remove-${index}`}
              onPress={() => onChange((previous) => previous.filter((_, position) => position !== index))} />
          )}
        </Row>
      ))}
      {error && <HelperText type="error">{error}</HelperText>}
    </Panel>
  );
}
