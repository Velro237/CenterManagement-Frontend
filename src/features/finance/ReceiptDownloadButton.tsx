import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';
import { Button, HelperText } from 'react-native-paper';

import { generateReceipt } from '@/api/finance';
import { downloadPdf } from '@/lib/open';

export function ReceiptDownloadButton({ paymentId, testID, compact }: { paymentId: string; testID: string; compact?: boolean }) {
  const { t } = useTranslation();
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);

  async function download() {
    setBusy(true);
    setFailed(false);
    try {
      const receipt = await generateReceipt(paymentId);
      const number = receipt.number.replace(/[^a-zA-Z0-9_-]/g, '-');
      await downloadPdf(receipt.url, `Recu-${number}.pdf`);
    } catch {
      setFailed(true);
    } finally {
      setBusy(false);
    }
  }

  return (
    <View style={{ flexShrink: 1 }}>
      <Button
        mode={compact ? 'text' : 'outlined'}
        compact={compact}
        icon="file-pdf-box"
        loading={busy}
        disabled={busy}
        onPress={() => void download()}
        testID={testID}
      >
        {t('payment.receipt_pdf')}
      </Button>
      {failed && <HelperText type="error" accessibilityLiveRegion="polite" testID={`${testID}-error`}>
        {t('payment.receipt_download_error')}
      </HelperText>}
    </View>
  );
}
