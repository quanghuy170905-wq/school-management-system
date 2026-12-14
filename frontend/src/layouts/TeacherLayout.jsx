import { useCallback, useEffect, useMemo, useState } from 'react';
import { Outlet, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '../app/AuthContext';
import { useLayoutLogout } from './useLayoutLogout';
import { handleLayoutFetchError } from './layoutErrorHandler';
import AppFooter from '../components/AppFooter';
import AppHeader from '../components/AppHeader';
import SidebarMenu from '../components/SidebarMenu';
import {
    ForbiddenScreen,
    LoadingStateScreen,
    NetworkErrorScreen,
    StatusStateCard,
} from '../components/status';
import { api } from '../services/api';
import { normalizePositiveIntegerId } from '../utils/id';

/**
 * Danh sách mục điều hướng cơ bản của mọi Giáo viên (`T-01` -> `T-03`).
 *
 * @type {Array<{ to: string, icon: string, label: string }>}
 */
const TEACHER_BASE_NAV_ITEMS = [
    { to: '/teacher/classes', icon: 'class', label: 'Lớp/môn' },
    { to: '/teacher/students', icon: 'school', label: 'Học sinh' },
    { to: '/teacher/grades', icon: 'assessment', label: 'Sổ điểm' },
];

/**
 * Danh sách mục điều hướng bổ sung dành riêng cho Giáo viên chủ nhiệm (`T-04` -> `T-06`).
 *
 * @type {Array<{ to: string, icon: string, label: string }>}
 */
const TEACHER_HOMEROOM_NAV_ITEMS = [
    { to: '/teacher/attendance', icon: 'fact_check', label: 'Điểm danh' },
    { to: '/teacher/leave-requests', icon: 'description', label: 'Duyệt đơn' },
    { to: '/teacher/announcements', icon: 'campaign', label: 'Thông báo' },
];

/**
 * Chuẩn hóa một bản ghi phân công lớp/môn từ `GET /api/teacher/classes`.
 *
 * @param {Record<string, unknown>} raw Dữ liệu phân công thô từ API.
 * @returns {{
 *   classId: string,
 *   className: string,
 *   subjectId: string | null,
 *   subjectName: string | null,
 *   isHomeroom: boolean,
 * }} Bản ghi phân công đã chuẩn hóa kiểu dữ liệu.
 */
function normalizeTeacherAssignment(raw) {
    return {
        classId: String(raw?.classId ?? raw?.id ?? ''),
        className: String(raw?.className ?? raw?.name ?? ''),
        subjectId: raw?.subjectId != null && String(raw.subjectId) !== '' ? String(raw.subjectId) : null,
        subjectName:
            raw?.subjectName != null && String(raw.subjectName) !== '' ? String(raw.subjectName) : null,
        isHomeroom: Boolean(raw?.isHomeroom),
    };
}

/**
 * Gộp danh sách phân công theo từng lớp học để dùng cho dropdown chọn lớp.
 */
function groupAssignmentsByClass(assignments) {
    const classMap = new Map();

    for (const item of assignments) {
        if (!item.classId) {
            continue;
        }

        if (!classMap.has(item.classId)) {
            classMap.set(item.classId, {
                classId: item.classId,
                className: item.className,
                isHomeroom: item.isHomeroom,
                subjects: [],
            });
        }

        const entry = classMap.get(item.classId);
        if (item.isHomeroom) {
            entry.isHomeroom = true;
        }
        if (item.subjectId && !entry.subjects.some((s) => s.subjectId === item.subjectId)) {
            entry.subjects.push({
                subjectId: item.subjectId,
                subjectName: item.subjectName || item.subjectId,
            });
        }
    }

    return Array.from(classMap.values());
}

/**
 * Layout cố định cho toàn bộ màn hình phân hệ Giáo viên (`/teacher/*`).
 *
 * Tải danh sách lớp/môn được phân công (`GET /api/teacher/classes`) 1 lần ở tầng layout,
 * tự động ẩn/hiện menu nghiệp vụ chủ nhiệm và truyền ngữ cảnh xuống `pages/teacher/*.jsx`
 * qua `<Outlet context={...} />`.
 *
 * @returns {import('react').JSX.Element} Khung giao diện phân hệ Giáo viên.
 */
export default function TeacherLayout() {
    const location = useLocation();
    const navigate = useNavigate();
    const [searchParams, setSearchParams] = useSearchParams();
    const { user, clearSession } = useAuth();

    const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
    const { isLoggingOut, handleLogout, handleSwitchAccount } = useLayoutLogout();

    const [assignments, setAssignments] = useState([]);
    const [isLoadingClasses, setIsLoadingClasses] = useState(true);
    const [classesError, setClassesError] = useState(null);
    const [reloadTick, setReloadTick] = useState(0);

    const requestedClassId = searchParams.get('classId') || '';

    // 1. Tải danh sách lớp/môn được phân công 1 lần ở layout (GET /api/teacher/classes)
    useEffect(() => {
        const controller = new AbortController();

        async function fetchTeacherClasses() {
            setIsLoadingClasses(true);
            setClassesError(null);

            try {
                const data = await api.get('/teacher/classes', { signal: controller.signal });
                if (controller.signal.aborted) {
                    return;
                }
                const rawList = Array.isArray(data?.items)
                    ? data.items
                    : Array.isArray(data)
                        ? data
                        : [];
                setAssignments(
                    rawList.map(normalizeTeacherAssignment).filter((item) => item.classId !== '')
                );
            } catch (err) {
                handleLayoutFetchError(err, {
                    signal: controller.signal,
                    clearSession,
                    setError: setClassesError,
                    notFoundMessage: 'Không tìm thấy danh sách lớp được phân công.',
                });
            } finally {
                if (!controller.signal.aborted) {
                    setIsLoadingClasses(false);
                }
            }
        }

        fetchTeacherClasses();
        return () => controller.abort();
    }, [reloadTick, clearSession]);

    // 2. Gom nhóm lớp & xác định lớp chủ nhiệm
    const classes = useMemo(() => groupAssignmentsByClass(assignments), [assignments]);
    const homeroomClasses = useMemo(
        () => classes.filter((item) => item.isHomeroom),
        [classes]
    );

    const { selectedClass, isUnauthorizedClass } = useMemo(() => {
        if (isLoadingClasses || classes.length === 0) {
            return { selectedClass: null, isUnauthorizedClass: false };
        }
        if (requestedClassId.trim() === '') {
            return { selectedClass: classes[0], isUnauthorizedClass: false };
        }
        const idCheck = normalizePositiveIntegerId(requestedClassId);
        const normalizedId = idCheck.isValid ? idCheck.value : requestedClassId.trim();
        const matched = classes.find((item) => item.classId === normalizedId);

        return matched
            ? { selectedClass: matched, isUnauthorizedClass: false }
            : { selectedClass: null, isUnauthorizedClass: true };
    }, [isLoadingClasses, classes, requestedClassId]);

    const selectedHomeroomClass = useMemo(() => {
        if (selectedClass?.isHomeroom) {
            return selectedClass;
        }
        return homeroomClasses[0] || null;
    }, [selectedClass, homeroomClasses]);

    const handleSelectClass = useCallback(
        (nextClassId) => {
            if (!nextClassId) {
                return;
            }
            const nextParams = new URLSearchParams(searchParams);
            nextParams.set('classId', nextClassId);
            setSearchParams(nextParams, { replace: true });
        },
        [searchParams, setSearchParams]
    );

    const handleReload = useCallback(() => {
        setReloadTick((prev) => prev + 1);
    }, []);

    const navItems = useMemo(() => {
        if (homeroomClasses.length > 0) {
            return [...TEACHER_BASE_NAV_ITEMS, ...TEACHER_HOMEROOM_NAV_ITEMS];
        }
        return TEACHER_BASE_NAV_ITEMS;
    }, [homeroomClasses.length]);

    const currentPageTitle = useMemo(() => {
        const allItems = [...TEACHER_BASE_NAV_ITEMS, ...TEACHER_HOMEROOM_NAV_ITEMS];
        const matched = allItems.find((item) => location.pathname.startsWith(item.to));
        return matched ? matched.label : 'Lớp/môn';
    }, [location.pathname]);

    const querySuffix = useMemo(() => {
        const id = selectedClass?.classId || requestedClassId;
        return id ? `?classId=${encodeURIComponent(id)}` : '';
    }, [selectedClass?.classId, requestedClassId]);

    const outletContext = useMemo(
        () => ({
            user,
            assignments,
            classes,
            homeroomClasses,
            selectedClass,
            selectedHomeroomClass,
            isLoadingClasses,
            onSelectClass: handleSelectClass,
            onReload: handleReload,
            onSwitchAccount: handleSwitchAccount,
        }),
        [
            user,
            assignments,
            classes,
            homeroomClasses,
            selectedClass,
            selectedHomeroomClass,
            isLoadingClasses,
            handleSelectClass,
            handleReload,
            handleSwitchAccount,
        ]
    );

    /**
     * Quyết định nội dung trong `<main>`: trạng thái tải/lỗi từ `components/status` hoặc `<Outlet />`.
     *
     * @returns {import('react').JSX.Element} Nội dung chính của trang.
     */
    function renderMainContent() {
        if (isLoadingClasses) {
            return (
                <LoadingStateScreen
                    title={currentPageTitle}
                    description="Đang đồng bộ danh sách lớp và môn được phân công..."
                    showFilters={false}
                    showKpis={false}
                    showTable={false}
                />
            );
        }

        if (isUnauthorizedClass || classesError?.kind === 'forbidden') {
            return (
                <ForbiddenScreen
                    userRole="Giáo viên"
                    userName={user?.fullName || 'Giáo viên'}
                    targetArea="Lớp học được phân công"
                    onGoHome={() => navigate('/teacher/classes', { replace: true })}
                    onSwitchAccount={handleSwitchAccount}
                />
            );
        }

        if (classesError?.kind === 'not_found') {
            return (
                <StatusStateCard
                    variant="warning"
                    icon={
                        <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor"
                            strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                            <circle cx="11" cy="11" r="8" /> <path d="m21 21-4.3-4.3" />
                            <path d="m9 9 4 4" /> <path d="m13 9-4 4" />
                        </svg>
                    }
                    badge="HTTP 404 · Not Found"
                    title="Không tìm thấy lớp được phân công"
                    description={classesError.message}
                    primaryAction={{
                        label: 'Quay về trang chính',
                        onClick: () => navigate('/teacher/classes', { replace: true }),
                    }}
                    secondaryAction={{
                        label: 'Thử lại',
                        onClick: handleReload,
                    }}
                />
            );
        }

        if (classesError?.kind === 'network') {
            return (
                <NetworkErrorScreen
                    onRetry={handleReload}
                    onGoHome={() => navigate('/teacher/classes')}
                />
            );
        }

        return <Outlet context={outletContext} />;
    }

    return (
        <div className="min-h-screen flex bg-background text-text-primary font-body antialiased">
            <SidebarMenu
                roleLabel="Giáo viên"
                items={navItems}
                querySuffix={querySuffix}
                isMobileOpen={isMobileMenuOpen}
                onCloseMobile={() => setIsMobileMenuOpen(false)}
                onLogout={handleLogout}
                isLoggingOut={isLoggingOut}
            />

            <div className="flex-1 min-w-0 flex flex-col">
                <AppHeader
                    roleLabel="Giáo viên"
                    pageTitle={currentPageTitle}
                    userName={user?.fullName || 'Giáo viên'}
                    onOpenMobileMenu={() => setIsMobileMenuOpen(true)}
                />

                <main className="flex-1 p-page-mobile lg:p-page-desktop flex flex-col gap-6">
                    {renderMainContent()}
                    <AppFooter />
                </main>
            </div>
        </div>
    );
}