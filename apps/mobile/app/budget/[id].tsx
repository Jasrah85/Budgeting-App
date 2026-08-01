// Legacy route — redirects to the new bill detail screen.
import { Redirect, useLocalSearchParams } from 'expo-router';
export default function BudgetDetailRedirect() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return <Redirect href={`/bill/${id}` as any} />;
}
