/** Web build: no push (keeps expo-notifications out of the web bundle). Native: push.native.ts. */
export type PushResult = 'registered' | 'unsupported' | 'denied' | 'no_project' | 'error';
export function easProjectId(): string | null {
  return null;
}
export async function registerForPush(_ask: boolean): Promise<PushResult> {
  void _ask;
  return 'unsupported';
}
