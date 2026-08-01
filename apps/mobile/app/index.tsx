import { Redirect } from 'expo-router';

import { useAuth } from '../components/providers/AuthProvider';

export default function Index() {
  const { session, loading } = useAuth();

  if (loading) return null;

  return <Redirect href={session ? '/(tabs)' : '/(auth)/sign-in'} />;
}
