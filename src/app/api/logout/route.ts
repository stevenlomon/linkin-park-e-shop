import { NextResponse } from 'next/server';
import { destroySession } from '@/lib/auth';

export async function POST() {
  // Utloggning raderar sessionsraden och cookien, så det sparade värdet inte går att återanvända
  await destroySession();
  return NextResponse.json({ success: 'ok' });
}
