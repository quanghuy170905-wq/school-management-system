import { useCallback, useMemo, useState } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '../app/AuthContext';
import { useLayoutLogout } from './useLayoutLogout';
import AppFooter from '../components/AppFooter';
import AppHeader from '../components/AppHeader';
import SidebarMenu from '../components/SidebarMenu';

/**
 * Danh sách mục điều hướng chuẩn của phân hệ Quản trị viên (`A-02` -> `A-07`).
 *
 * @type {Array<{ to: string, icon: string, label: string }>}
 */
const ADMIN_NAV_ITEMS = [
    { to: '/admin/users', icon: 'manage_accounts', label: 'Tài khoản' },
    { to: '/admin/classes', icon: 'class', label: 'Lớp' },
    { to: '/admin/students', icon: 'school', label: 'Học sinh' },
    { to: '/admin/parent-students', icon: 'link', label: 'Liên kết' },
    { to: '/admin/teaching-assignments', icon: 'assignment_ind', label: 'Phân công' },
    { to: '/admin/audit-logs', icon: 'history', label: 'Nhật ký' },
];

/**
 * Layout cố định cho toàn bộ màn hình phân hệ Quản trị viên (`/admin/*`).
 *
 * Kết hợp `SidebarMenu`, `AppHeader`, `AppFooter` và render các trang `pages/admin/*.jsx`
 * thông qua `<Outlet context={...} />`.
 *
 * @returns {import('react').JSX.Element} Khung giao diện phân hệ Quản trị viên.
 */
export default function AdminLayout() {
    const location = useLocation();
    const { user } = useAuth();

    const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
    const { isLoggingOut, handleLogout, handleSwitchAccount } = useLayoutLogout();

    const currentPageTitle = useMemo(() => {
        const matched = ADMIN_NAV_ITEMS.find((item) => location.pathname.startsWith(item.to));
        return matched ? matched.label : 'Tài khoản';
    }, [location.pathname]);

    const outletContext = useMemo(
        () => ({
            user,
            onSwitchAccount: handleSwitchAccount,
        }),
        [user, handleSwitchAccount]
    );

    return (
        <div className="min-h-screen flex bg-background text-text-primary font-body antialiased">
            <SidebarMenu
                roleLabel="Quản trị viên"
                items={ADMIN_NAV_ITEMS}
                isMobileOpen={isMobileMenuOpen}
                onCloseMobile={() => setIsMobileMenuOpen(false)}
                onLogout={handleLogout}
                isLoggingOut={isLoggingOut}
            />

            <div className="flex-1 min-w-0 flex flex-col">
                <AppHeader
                    roleLabel="Quản trị viên"
                    pageTitle={currentPageTitle}
                    userName={user?.fullName || 'Quản trị viên'}
                    onOpenMobileMenu={() => setIsMobileMenuOpen(true)}
                />

                <main className="flex-1 p-page-mobile lg:p-page-desktop flex flex-col gap-6">
                    <Outlet context={outletContext} />
                    <AppFooter />
                </main>
            </div>
        </div>
    );
}