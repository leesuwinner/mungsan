import {NextResponse} from 'next/server';
import {googleAvailable} from '@/lib/auth-config';
// Public provider availability only; never includes identity, cookies or credentials.
export async function GET(){return NextResponse.json({google:await googleAvailable()},{headers:{'Cache-Control':'public, max-age=60'}});}
