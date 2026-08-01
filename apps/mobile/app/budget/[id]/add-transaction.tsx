// Legacy route — redirects to the new add-bill screen.
import { Redirect } from 'expo-router';
export default function AddTransactionRedirect() {
  return <Redirect href="/bill/add" />;
}
