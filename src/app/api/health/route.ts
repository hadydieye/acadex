import { NextResponse } from 'next/server';

/** Sonde publique (API_SPECIFICATION §3). Ne révèle aucune information interne. */
export const dynamic = 'force-dynamic';

export function GET() {
  return NextResponse.json({ status: 'ok', timestamp: new Date().toISOString() });
}
