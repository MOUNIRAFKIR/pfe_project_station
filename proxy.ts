import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import { jwtVerify } from 'jose';
import { getSecretKey } from '@/lib/jwt-secret';

export async function proxy(request: NextRequest) {
    const { pathname } = request.nextUrl;

    const token = request.cookies.get('session')?.value;

    let isVerified = false;
    if (token) {
        try {
            await jwtVerify(token, getSecretKey());
            isVerified = true;
        } catch {
            isVerified = false;
        }
    }

    const isAuthPage = pathname === '/' || pathname === '/signUp';

    if (!isVerified && !isAuthPage) {
        return NextResponse.redirect(new URL('/', request.url));
    }

    if (isVerified && isAuthPage) {
        return NextResponse.redirect(new URL('/home', request.url));
    }

    return NextResponse.next();
}

export const config = {
    matcher: [
        '/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)',
    ],
};