"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useAuthStore } from "@/store/authStore";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useTranslations } from "next-intl";
import LanguagePicker from "@/components/LanguagePicker";
import DarkModeToggle from "@/components/DarkModeToggle";

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const t = useTranslations("admin");
  const tCommon = useTranslations("common");
  const router = useRouter();
  const pathname = usePathname();
  const user = useAuthStore((state) => state.user);
  const logout = useAuthStore((state) => state.logout);
  const hasHydrated = useAuthStore((state) => state._hasHydrated);
  const [isChecking, setIsChecking] = useState(true);
  const [isSidebarOpen, setIsSidebarOpen] = useState(true); // Open by default on desktop

  useEffect(() => {
    // Wait for hydration before checking auth
    if (hasHydrated) {
      setIsChecking(false);
      if (!user) {
        router.push("/login");
      }
    }
  }, [user, router, hasHydrated]);

  // Show loading while waiting for hydration
  if (isChecking || !hasHydrated) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-gray-600">{tCommon("loading")}</div>
      </div>
    );
  }

  if (!user) {
    return null;
  }

  const handleLogout = () => {
    logout();
    router.push("/login");
  };

  const navLinks = [
    { href: "/admin", label: t("dashboard") },
    { href: "/admin/categories", label: t("categories") },
    { href: "/admin/menu", label: t("menuItems") },
    { href: "/admin/sub-items", label: "Sub-Items" },
    { href: "/admin/taxes", label: "Taxes" },
    { href: "/admin/tables", label: t("tables") },
    { href: "/admin/users", label: t("users") },
    { href: "/admin/settings", label: t("settings") },
  ];

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900">
      <nav className="bg-white dark:bg-gray-800 shadow-sm sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-3 sm:px-4">
          <div className="flex justify-between items-center h-16">
            {/* Logo/Restaurant Name */}
            <div className="flex items-center">
              <h1 className="text-base sm:text-lg lg:text-xl font-bold text-gray-800 dark:text-gray-100 truncate max-w-[150px] sm:max-w-none">
                {user.restaurant?.name || "Admin"}
              </h1>
            </div>

            {/* Desktop Navigation */}
            <div className="hidden md:flex items-center flex-1 mx-4 relative">
              {/* Left scroll indicator */}
              {showLeftScroll && (
                <div className="absolute left-0 top-0 bottom-0 w-8 bg-gradient-to-r from-white dark:from-gray-800 to-transparent pointer-events-none z-10" />
              )}
              
              <div
                id="desktop-nav"
                onScroll={handleNavScroll}
                className="flex items-center overflow-x-auto scrollbar-hide w-full"
              >
                <div className="flex items-center space-x-3 lg:space-x-4 whitespace-nowrap px-1">
                  {navLinks.map((link) => (
                    <Link
                      key={link.href}
                      href={link.href}
                      className={`text-sm transition px-2 py-1 rounded ${
                        pathname === link.href
                          ? "text-primary-600 dark:text-primary-400 font-semibold bg-primary-50 dark:bg-primary-900/20"
                          : "text-gray-600 dark:text-gray-300 hover:text-gray-800 dark:hover:text-gray-100 hover:bg-gray-100 dark:hover:bg-gray-700"
                      }`}
                    >
                      {link.label}
                    </Link>
                  ))}
                </div>
              </div>

              {/* Right scroll indicator */}
              {showRightScroll && (
                <div className="absolute right-0 top-0 bottom-0 w-8 bg-gradient-to-l from-white dark:from-gray-800 to-transparent pointer-events-none z-10" />
              )}
            </div>

            {/* Desktop User Info & Logout */}
            <div className="hidden md:flex items-center space-x-3 lg:space-x-4">
              <DarkModeToggle />
              <LanguagePicker />
              <span className="text-xs lg:text-sm text-gray-600 dark:text-gray-300 truncate max-w-[120px] lg:max-w-none">
                {user.name} ({user.role})
              </span>
              <button
                onClick={handleLogout}
                className="text-xs lg:text-sm text-red-600 hover:text-red-700 active:text-red-800 px-2 py-1"
              >
                {tCommon("logout")}
              </button>
            </div>

            {/* Mobile Menu Button */}
            <button
              onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
              className="md:hidden p-2 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700 active:bg-gray-200 dark:active:bg-gray-600"
              aria-label="Toggle menu"
            >
              {isMobileMenuOpen ? (
                <svg
                  className="w-6 h-6 dark:text-gray-200"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M6 18L18 6M6 6l12 12"
                  />
                </svg>
              ) : (
                <svg
                  className="w-6 h-6 dark:text-gray-200"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M4 6h16M4 12h16M4 18h16"
                  />
                </svg>
              )}
            </button>
          </div>

          {/* Mobile Menu */}
          {isMobileMenuOpen && (
            <div className="md:hidden border-t dark:border-gray-700 py-3 space-y-1">
              {navLinks.map((link) => (
                <Link
                  key={link.href}
                  href={link.href}
                  onClick={() => setIsMobileMenuOpen(false)}
                  className={`block px-3 py-2.5 rounded-lg text-base transition ${
                    pathname === link.href
                      ? "bg-primary-50 dark:bg-primary-900/30 text-primary-600 dark:text-primary-400 font-semibold"
                      : "text-gray-600 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700 active:bg-gray-100 dark:active:bg-gray-600"
                  }`}
                >
                  {link.label}
                </Link>
              ))}
              <div className="border-t dark:border-gray-700 pt-3 mt-3">
                <div className="px-3 py-2 mb-2 flex items-center gap-2">
                  <DarkModeToggle />
                  <LanguagePicker />
                </div>
                <div className="px-3 py-2 text-sm text-gray-600 dark:text-gray-300">
                  {user.name} ({user.role})
                </div>
                <button
                  onClick={handleLogout}
                  className="w-full text-left px-3 py-2.5 text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-900/30 active:bg-red-100 dark:active:bg-red-900/50 rounded-lg text-base"
                >
                  {tCommon("logout")}
                </button>
              </div>
            </div>
          )}
        </div>
      </nav>
      {children}
    </div>
  );
}
