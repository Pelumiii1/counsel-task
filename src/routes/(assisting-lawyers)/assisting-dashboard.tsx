import { useEffect, useRef, useState } from 'react'
import {
  createFileRoute,
  Outlet,
  Link,
  useLocation,
  redirect,
  useNavigate,
} from '@tanstack/react-router'
import { useQueryClient } from '@tanstack/react-query'
import { requireAuthGuard, storeSessionToken, useRequireAuth } from '#/lib/authGuard'
import { useRegistrationStore } from '#/store/useRegistrationStore'
import { Bell, ChevronsUpDown, LogOut, Menu, X } from 'lucide-react'
import { toast } from 'sonner'
import LogoWhite from '#/assets/logo-white.png'
import { useAssistingProfile } from '#/hooks/useProfile'
import { useConversations } from '#/hooks/useMessages'
import { useNotifications } from '#/hooks/useNotifications'
import { VerificationGate } from '#/components/engaging-lawyers/VerificationGate'

export const Route = createFileRoute(
  '/(assisting-lawyers)/assisting-dashboard',
)({
  beforeLoad: () => {
    requireAuthGuard()
  },
  component: AssistingDashboardLayout,
})

function AssistingDashboardLayout() {
  const location = useLocation()
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const { isAuthorized } = useRequireAuth()
  const resetRegistration = useRegistrationStore((state) => state.resetRegistration)
  const { data: profile, isLoading: isProfileLoading, refetch: refetchProfile } = useAssistingProfile()

  const [showLogoutModal, setShowLogoutModal] = useState(false)
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false)

  useEffect(() => {
    setIsMobileMenuOpen(false)
  }, [location.pathname])

  const handleLogout = () => {
    setShowLogoutModal(true)
  }

  const confirmLogout = () => {
    setShowLogoutModal(false)
    resetRegistration()
    storeSessionToken(null)
    queryClient.clear()
    navigate({ to: '/auth/login', replace: true })
  }

  const { data: conversations } = useConversations('assisting')
  const { data: notifications } = useNotifications('assisting')
  const prevUnreadNotifsRef = useRef<number | null>(null)

  const unreadMessagesCount = (conversations || [])
    .filter((c) => !c.taskStatus || c.taskStatus.toLowerCase() !== 'completed')
    .reduce((sum, c) => sum + (c.unreadCount || 0), 0)
  const unreadNotificationsCount = (notifications || []).filter((n) => !n.isRead).length
  const hasUnreadNotifications = unreadNotificationsCount > 0 || unreadMessagesCount > 0

  useEffect(() => {
    if (prevUnreadNotifsRef.current !== null && unreadNotificationsCount > prevUnreadNotifsRef.current) {
      const latestNotif = (notifications || []).find((n) => !n.isRead)
      if (latestNotif) {
        toast.info(latestNotif.title, {
          description: latestNotif.content,
        })
      }
    }
    prevUnreadNotifsRef.current = unreadNotificationsCount
  }, [unreadNotificationsCount, notifications])

  if (!isAuthorized) {
    return null
  }

  // Gate unverified lawyers (PENDING_OTP, OTP_VERIFIED, PENDING_REVIEW, REJECTED)
  const isVerifiedAccount =
    profile?.role === 'ROLE_ADMIN' ||
    (profile?.status && profile.status.toUpperCase() === 'VERIFIED')

  if (isProfileLoading || !isVerifiedAccount) {
    return (
      <VerificationGate
        profile={profile}
        isLoading={isProfileLoading}
        onRefresh={() => refetchProfile()}
        onLogout={confirmLogout}
      />
    )
  }

  const fullName = profile?.fullName?.trim() || 'Funke Akindele'
  const roleName = 'Assisting Lawyer'

  const getInitials = (name: string) => {
    return name
      .split(' ')
      .filter(Boolean)
      .map((n) => n[0])
      .join('')
      .substring(0, 2)
      .toUpperCase()
  }

  const initials = getInitials(fullName)

  // Helper check for active menu link styling
  const isActive = (path: string) => {
    return location.pathname === path
  }

  const menuItems = [
    { label: 'Task', path: '/assisting-dashboard' },
    { label: 'Proposals', path: '/assisting-dashboard/proposals' },
    { label: 'Messages', path: '/assisting-dashboard/messages', badge: unreadMessagesCount > 0 ? unreadMessagesCount : undefined },
    { label: 'Payments', path: '/assisting-dashboard/payments' },
    { label: 'Notifications', path: '/assisting-dashboard/notifications', badge: unreadNotificationsCount > 0 ? unreadNotificationsCount : undefined, hasDot: unreadNotificationsCount > 0 },
    { label: 'Profile', path: '/assisting-dashboard/profile' },
  ]

  return (
    <div className="min-h-screen bg-[#f9fafb] flex font-secondary overflow-hidden">
      {/* Mobile Sidebar Backdrop */}
      {isMobileMenuOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/50 backdrop-blur-xs lg:hidden"
          onClick={() => setIsMobileMenuOpen(false)}
        />
      )}

      {/* Left Sidebar (slide-over drawer on mobile, fixed sidebar on desktop) */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 w-65 h-screen bg-[#031625] text-white flex flex-col justify-between shrink-0 select-none border-r border-[#0d2235] transition-transform duration-200 ease-in-out lg:static lg:translate-x-0 ${
          isMobileMenuOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        {/* Top Section */}
        <div className="flex flex-col">
          {/* Organization Switcher Header */}
          <div className="p-4 flex items-center justify-between border-b border-[#0d2235] hover:bg-[#071f32] transition cursor-pointer">
            <div className="flex items-center gap-3">
              <img
                src={LogoWhite}
                alt="Counsel Task Logo"
                className="h-9 w-auto object-contain select-none"
              />
              <span className="text-[14px] font-normal font-secondary text-white select-none">
                Counsel Task
              </span>
            </div>
            <button
              type="button"
              onClick={() => setIsMobileMenuOpen(false)}
              className="lg:hidden p-1.5 rounded-lg text-gray-400 hover:text-white hover:bg-white/10 transition cursor-pointer"
              aria-label="Close navigation menu"
            >
              <X className="w-4.5 h-4.5" />
            </button>
            <ChevronsUpDown className="hidden lg:block w-4 h-4 text-gray-400" />
          </div>

          {/* Nav List */}
          <nav className="mt-6 px-3 flex flex-col gap-1.5">
            {menuItems.map((item) => {
              // Exact matches or falls back to active status
              const active =
                item.path === '/assisting-dashboard'
                  ? location.pathname === '/assisting-dashboard' ||
                  location.pathname === '/assisting-dashboard/'
                  : isActive(item.path)

              return (
                <Link
                  key={item.label}
                  to={item.path}
                  className={`flex items-center justify-between w-full h-10 px-3 rounded-lg text-sm font-medium transition duration-100 cursor-pointer ${active
                      ? 'text-white font-semibold bg-white/10'
                      : 'text-gray-400 hover:bg-white/5 hover:text-white'
                    }`}
                >
                  <span>{item.label}</span>
                  {item.badge !== undefined && item.badge > 0 && (
                    <span className="inline-flex items-center justify-center h-5 min-w-5 px-1.5 text-[11px] font-bold rounded-full bg-[#00726D] text-white">
                      {item.badge}
                    </span>
                  )}
                  {item.hasDot && !item.badge && (
                    <span className="w-2 h-2 rounded-full bg-[#e05e5e]" />
                  )}
                </Link>
              )
            })}
          </nav>
        </div>

        {/* Bottom Section: Profile Footer + Log Out */}
        <div className="flex flex-col border-t border-[#0d2235]">
          {/* Profile Footer */}
          <Link
            to="/assisting-dashboard/profile"
            className="p-4 flex items-center justify-between hover:bg-[#071f32] transition cursor-pointer no-underline text-inherit"
          >
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-lg bg-[#00726d] flex items-center justify-center text-xs font-bold text-white uppercase tracking-wider select-none shadow-xs">
                {initials}
              </div>
              <div className="flex flex-col text-left">
                <span className="text-xs font-semibold leading-tight text-white truncate max-w-30">
                  {fullName}
                </span>
                <span className="text-[10px] text-gray-400 font-normal leading-tight">
                  {roleName}
                </span>
              </div>
            </div>
            <ChevronsUpDown className="w-4 h-4 text-gray-400" />
          </Link>

          {/* Log Out Button */}
          <div className="px-3 pt-1 pb-3">
            <button
              type="button"
              onClick={handleLogout}
              className="flex items-center gap-2.5 w-full h-10 px-3 rounded-lg text-sm font-medium text-gray-400 hover:bg-white/5 hover:text-red-400 transition duration-100 cursor-pointer group"
            >
              <LogOut className="w-4 h-4 stroke-[1.8] group-hover:text-red-400 transition" />
              <span>Log Out</span>
            </button>
          </div>
        </div>
      </aside>

      {/* Right Side: Navbar + Viewport Scroll Area */}
      <div className="flex-1 min-w-0 h-screen flex flex-col overflow-hidden">
        {/* Constant Top Header Navbar */}
        <header className="h-17.5 w-full border-b border-gray-100 bg-white px-4 sm:px-8 lg:px-12 flex items-center justify-between lg:justify-end shrink-0 select-none">
          {/* Mobile Menu Toggle Button */}
          <button
            type="button"
            onClick={() => setIsMobileMenuOpen(true)}
            className="lg:hidden p-2 -ml-1 rounded-lg text-gray-700 hover:bg-gray-100 transition cursor-pointer"
            aria-label="Open navigation menu"
          >
            <Menu className="w-5.5 h-5.5" />
          </button>

          {/* Right Side: Switcher Pill Button, Notification & Avatar */}
          <div className="flex items-center gap-3 sm:gap-5 lg:gap-6">
            <Link
              to="/engaging-dashboard"
              className="h-9 sm:h-9.5 px-3 sm:px-5 rounded-full border border-[#96D2CD] bg-[#E8F5F3] hover:bg-[#D8EFEA] hover:border-[#00726D]/50 text-[#00726D] text-xs sm:text-[13.5px] font-medium transition-all duration-200 cursor-pointer flex items-center justify-center whitespace-nowrap shadow-2xs no-underline"
            >
              Switch to Engaging Lawyer
            </Link>

            <Link
              to="/assisting-dashboard/notifications"
              className="text-gray-500 hover:text-gray-700 transition relative focus:outline-none cursor-pointer p-1.5 rounded-lg hover:bg-gray-100"
              aria-label="Notifications"
            >
              <Bell className="w-5.5 h-5.5 stroke-[1.8]" />
              {hasUnreadNotifications && (
                <span className="absolute top-1 right-1 flex h-2.5 w-2.5">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-400 opacity-75" />
                  <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-red-500 ring-2 ring-white" />
                </span>
              )}
            </Link>

            <Link
              to="/assisting-dashboard/profile"
              className="w-10 h-10 rounded-full bg-[#00726d]/10 text-[#00726d] border border-[#00726d]/20 flex items-center justify-center font-bold text-xs cursor-pointer select-none hover:bg-[#00726d]/20 transition"
              aria-label="Profile"
            >
              {initials}
            </Link>
          </div>
        </header>

        {/* Scrollable Main Viewport Area */}
        <div className="flex-1 w-full overflow-y-auto">
          <Outlet />
        </div>
      </div>

      {/* Logout Confirmation Modal */}
      {showLogoutModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm"
          onClick={() => setShowLogoutModal(false)}
        >
          <div
            className="bg-white rounded-2xl shadow-2xl p-8 w-full max-w-sm mx-4 flex flex-col gap-5"
            onClick={(e) => e.stopPropagation()}
          >
            <div>
              <h2 className="font-primary text-xl font-semibold text-[#00726D]">Log out?</h2>
              <p className="mt-2 font-secondary text-sm text-gray-500 leading-relaxed">
                Are you sure you want to log out of your account? You'll need to sign in again to access your account.
              </p>
            </div>
            <div className="flex items-center justify-end gap-3">
              <button
                type="button"
                onClick={() => setShowLogoutModal(false)}
                className="h-10 px-5 rounded-xl border border-gray-200 bg-gray-50 hover:bg-gray-100 text-gray-700 text-sm font-medium transition cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={confirmLogout}
                className="h-10 px-5 rounded-xl bg-[#00726D] hover:bg-[#005c58] text-white text-sm font-medium transition cursor-pointer active:scale-[0.98]"
              >
                Log Out
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
