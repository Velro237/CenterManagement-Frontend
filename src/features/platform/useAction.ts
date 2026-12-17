import { useState } from 'react';
import { useTranslation } from 'react-i18next';

import { adminErrorKey } from '@/api/admin';
import { planErrorText } from '@/lib/planError';

/** busy/error state for a button action; known server errors are translated. */
export function useAction() {
  const { t } = useTranslation();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const run = async <T,>(fn: () => Promise<T>): Promise<T | undefined> => {
    setBusy(true);
    setError(null);
    try {
      return await fn();
    } catch (e) {
      const msg = (e as Error).message ?? String(e);
      const key = adminErrorKey(msg);
      setError(key ? t(key) : (planErrorText(t, msg) ?? msg));
      return undefined;
    } finally {
      setBusy(false);
    }
  };
  return { busy, error, setError, run };
}
