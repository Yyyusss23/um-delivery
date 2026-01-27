import { NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';

export async function GET() {
    return NextResponse.json({
        commit: process.env.VERCEL_GIT_COMMIT_SHA || 'dev',
        timestamp: new Date().toISOString(),
        env: process.env.NODE_ENV
    });
}
