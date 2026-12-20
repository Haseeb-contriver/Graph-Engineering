"use client";

import {
  Bell,
  BookHeart,
  Compass,
  LayoutDashboard,
  LineChart,
  LogOut,
  Menu,
  Settings,
  Target,
  Users,
  X,
} from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState, type ReactNode } from "react";
import { useAuth } from "@/hooks/useAuth";
import { useUnreadNotificationCount } from "@/hooks/useNotifications";
import { env } from "@/lib/env";
import { cn } from "@/lib/utils";
import { AuthGuard } from "./AuthGuard";
import { WellnessDisclaimer } from "./WellnessDisclaimer";

const NAV_ITEMS = [
  { href: "/", label: "Dashboard", icon: LayoutDashboard },
  { href: "/onboarding", label: "Onboarding", icon: Compass },
  { href: "/observations", label: "Observations", icon: BookHeart },
  { href: "/insights", label: "Insights", icon: LineChart },
  { href: "/goals", label: "Goals", icon: Target },
  { href: "/care-circle", label: "Care Circle", icon: Users },
  { href: "/settings", label: "Profile & Settings", icon: Settings },
] as const;

export function AppShell({
  title,
  subtitle,
  actions,
  children,
}: {
  title: string;
  subtitle?: string;
  actions?: ReactNode;
  children: ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const { user, logout, isAuthenticated } = useAuth();
  const { data: unreadData } = useUnreadNotificationCount(isAuthenticated);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const unreadCount = unreadData?.unread_count ?? 0;

  async function handleLogout() {
    await logout();
    router.replace("/login");
  }

  const navContent = (
    <nav aria-label="Main navigation" className="flex flex-1 flex-col gap-1">
      {NAV_ITEMS.map(({ href, label, icon: Icon }) => {
        const isActive =
          href === "/" ? pathname === "/" : pathname?.startsWith(href);
        return (
          <Link
            key={href}
            href={href}
            onClick={() => setMobileMenuOpen(false)}
            className={cn(
              "flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors",
              isActive
                ? "bg-[#e3f1ed] text-[#155248]"
                : "text-[#3d524b] hover:bg-[#edf3f0] hover:text-[#14221e]"
            )}
          >
            <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{label}</span>
          </Link>
        );
      })}
    </nav>
  );

  return (
    <AuthGuard>
      <div className="flex min-h-screen bg-[#f6f8f7]">
        {/* Desktop Sidebar */}
        <aside className="hidden w-64 shrink-0 flex-col border-r border-[#dfe7e3] bg-white lg:flex">
          <div className="flex items-center gap-2.5 border-b border-[#edf2ef] px-5 py-4">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#1f6f62] text-sm font-bold text-white">
              MW
            </div>
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold text-[#14221e]">
                {env.appName}
              </p>
              <p className="text-[11px] text-[#5a6d66]">Personal Wellness</p>
            </div>
          </div>

          <div className="flex flex-1 flex-col justify-between gap-4 p-4">
            {navContent}

            <div className="space-y-3">
              <WellnessDisclaimer compact />
              <div className="rounded-lg border border-[#e3ebe7] bg-[#fafcfb] p-3">
                <p className="truncate text-xs font-semibold text-[#14221e]">
                  {user?.full_name || "Personal Account"}
                </p>
                <p className="truncate text-xs text-[#5a6d66]">{user?.email}</p>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="mt-2.5 inline-flex w-full items-center justify-center gap-1.5 rounded-md border border-[#d1ddd8] bg-white px-2.5 py-1.5 text-xs font-medium text-[#2b3f39] hover:bg-[#f0f4f2]"
                >
                  <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
                  Sign out
                </button>
              </div>
            </div>
          </div>
        </aside>

        {/* Mobile Drawer */}
        {mobileMenuOpen ? (
          <div className="fixed inset-0 z-50 flex lg:hidden">
            <div
              className="fixed inset-0 bg-black/40"
              onClick={() => setMobileMenuOpen(false)}
              aria-hidden="true"
            />
            <div className="relative z-10 flex w-72 max-w-full flex-col bg-white p-4 shadow-xl">
              <div className="mb-4 flex items-center justify-between border-b border-[#edf2ef] pb-3">
                <span className="text-sm font-semibold text-[#14221e]">
                  {env.appName}
                </span>
                <button
                  type="button"
                  onClick={() => setMobileMenuOpen(false)}
                  aria-label="Close navigation menu"
                  className="rounded-lg p-1 text-[#5a6d66] hover:bg-[#f0f4f2]"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
              {navContent}
              <div className="mt-4 space-y-3 border-t border-[#edf2ef] pt-4">
                <WellnessDisclaimer compact />
                <button
                  type="button"
                  onClick={handleLogout}
                  className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg border border-[#d1ddd8] px-3 py-2 text-xs font-medium text-[#2b3f39] hover:bg-[#f0f4f2]"
                >
                  <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
                  Sign out
                </button>
              </div>
            </div>
          </div>
        ) : null}

        {/* Main Column */}
        <div className="flex min-w-0 flex-1 flex-col">
          <header className="sticky top-0 z-30 border-b border-[#dfe7e3] bg-white/95 backdrop-blur-xs">
            <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3.5 sm:px-6">
              <div className="flex min-w-0 items-center gap-3">
                <button
                  type="button"
                  onClick={() => setMobileMenuOpen(true)}
                  aria-label="Open navigation menu"
                  className="rounded-lg border border-[#d7e2dd] p-2 text-[#2b3f39] hover:bg-[#f1f5f3] lg:hidden"
                >
                  <Menu className="h-4 w-4" />
                </button>
                <div className="min-w-0">
                  <h1 className="truncate text-lg font-semibold text-[#14221e] sm:text-xl">
                    {title}
                  </h1>
                  {subtitle ? (
                    <p className="truncate text-xs text-[#5a6d66] sm:text-sm">
                      {subtitle}
                    </p>
                  ) : null}
                </div>
              </div>

              <div className="flex items-center gap-2.5">
                {actions}
                <Link
                  href="/settings#notifications"
                  aria-label={
                    unreadCount > 0
                      ? `Notifications (${unreadCount} unread)`
                      : "Notifications"
                  }
                  className="relative inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[#d7e2dd] bg-white text-[#354b44] hover:bg-[#f1f5f3]"
                >
                  <Bell className="h-4 w-4" aria-hidden="true" />
                  {unreadCount > 0 ? (
                    <span
                      data-testid="unread-notification-badge"
                      className="absolute -top-1.5 -right-1.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-[#1f6f62] px-1 text-[10px] font-bold text-white"
                    >
                      {unreadCount > 99 ? "99+" : unreadCount}
                    </span>
                  ) : null}
                </Link>
              </div>
            </div>
          </header>

          <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 sm:px-6">
            <div className="mb-5">
              <WellnessDisclaimer />
            </div>
            {children}
          </main>
        </div>
      </div>
    </AuthGuard>
  );
}
