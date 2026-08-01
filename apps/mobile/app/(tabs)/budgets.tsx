// Legacy route — redirects to the Bills tab.
import { Redirect } from 'expo-router';
export default function BudgetsRedirect() {
  return <Redirect href="/(tabs)/bills" />;
}
