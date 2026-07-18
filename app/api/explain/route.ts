import { NextRequest, NextResponse } from 'next/server';
import { routeRequest } from '@/lib/ai/router';

export async function POST(req: NextRequest) {
  try {
    const payload = await req.json();
    const result = await routeRequest(payload, 'Cleaning Decision');
    return NextResponse.json(result);
  } catch (error: any) {
    console.error('Error in legacy explain forwarder:', error);
    return NextResponse.json(
      { success: false, error: error.message || 'Internal Server Error' },
      { status: 500 }
    );
  }
}
