import { RecordingPresets, requestRecordingPermissionsAsync, setAudioModeAsync, useAudioRecorder } from 'expo-audio';
import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Button, HelperText } from 'react-native-paper';
import { errorText } from '@/lib/errors';

/** Record a voice answer (expo-audio). Calls onRecorded with the local file URI. */
export function AudioRecorder({ onRecorded, disabled }: { onRecorded: (uri: string) => void; disabled?: boolean }) {
  const { t } = useTranslation();
  const recorder = useAudioRecorder(RecordingPresets.HIGH_QUALITY);
  const [recording, setRecording] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const start = async () => {
    setError(null);
    try {
      const perm = await requestRecordingPermissionsAsync();
      if (!perm.granted) {
        setError(t('student.mic_denied'));
        return;
      }
      await setAudioModeAsync({ playsInSilentMode: true, allowsRecording: true });
      await recorder.prepareToRecordAsync();
      recorder.record();
      setRecording(true);
    } catch (e) {
      setError(errorText(t, e));
    }
  };
  const stop = async () => {
    try {
      await recorder.stop();
      setRecording(false);
      if (recorder.uri) onRecorded(recorder.uri);
    } catch (e) {
      setError(errorText(t, e));
    }
  };

  return (
    <>
      {recording ? (
        <Button mode="contained" buttonColor="#C62828" icon="stop" testID="audio-stop" onPress={stop}>
          {t('student.stop_recording')}
        </Button>
      ) : (
        <Button mode="outlined" icon="microphone" testID="audio-record" onPress={start} disabled={disabled}>
          {t('student.record')}
        </Button>
      )}
      {error ? <HelperText type="error">{error}</HelperText> : null}
    </>
  );
}
