import {getSessionCookie} from "better-auth/cookies";
import {NextRequest, NextResponse} from "next/server";

const authRoutes = ["/sign-in", "/sign-up", "/forgot-password", "/password-reset", "/two-factor", "/user-account-creation"];
const onboardingRoute = "/onboarding";
const protectedRoutes = [
    "/", "/expenses", "/inventory", "/invoices",
    "/sales", "/suppliers", "/bookings", "/expenditures",
    "/payments", "/rooms", "/audit", "/profile", "/reports",
    "/roles", "/settings", "/staff"
];
export async function proxy(request: NextRequest) {
    const { pathname } = request.nextUrl;
    const session = getSessionCookie(request);

    const isAccountCreationRoute = pathname.startsWith("/user-account-creation");
    const isAuthRoute = authRoutes.some(route => pathname.startsWith(route));
    const isProtectedRoute = protectedRoutes.some(route => route === "/" ? pathname === "/" : pathname.startsWith(route));
    const isOnboardingRoute = pathname.startsWith(onboardingRoute);

    if (session && isAccountCreationRoute) {
        return NextResponse.redirect(new URL("/profile", request.url));
    }

    if (session && isAuthRoute) {
        return NextResponse.redirect(new URL("/", request.url));
    }

    if (!session && (isProtectedRoute || isOnboardingRoute) && !isAuthRoute) {
        return NextResponse.redirect(new URL("/sign-in", request.url));
    }

    return NextResponse.next();
}

export const config = {
    matcher: [
        /*
         * Match all request paths except for the ones starting with:
         * - api (API routes)
         * - _next/static (static files)
         * - _next/image (image optimization files)
         * - _next/assets (static assets)
         * - favicon.ico (favicon file)
         * - (any file with an extension)
         */
        "/((?!api|_next/static|_next/image|_next/assets|favicon.ico|.*\\..*).*)",
    ],
};