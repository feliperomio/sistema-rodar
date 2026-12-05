import { withAuth } from "next-auth/middleware";

export default withAuth({
  pages: { signIn: "/login" }
});

export const config = {
  matcher: [
    "/dashboard/:path*",
    "/vehicles/:path*",
    "/drivers/:path*",
    "/usage/:path*",
    "/maintenance/:path*",
    "/reports/:path*",
    "/billing/:path*",
    "/settings/:path*",
    "/admin/:path*",
    "/api/agent/:path*",
    "/api/reports/:path*",
    "/api/vehicles/:path*",
    "/api/drivers/:path*",
    "/api/usage/:path*",
    "/api/maintenance/:path*"
  ]
};
