import { NextResponse } from 'next/server';

export async function POST(request: Request) {
  const body = await request.json();

  // Supabase webhook handler (e.g., for sending notifications on new transactions)
  // Verify the webhook signature here in production using a shared secret.
  console.log('Webhook received:', body);

  return NextResponse.json({ received: true });
}
