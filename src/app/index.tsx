import { Redirect } from 'expo-router';

import { useAuth } from '@/auth/AuthProvider';
import { Loading } from '@/components/ui';

export default function Index() {
  const { ready, session } = useAuth();
  if (!ready) return <Loading />;
  return <Redirect href={session ? '/home' : '/login'} />;
}
