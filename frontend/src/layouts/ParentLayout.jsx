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
import { listClassAnnouncements } from '../services/announcementService';
import {
    getReadAnnouncementIds,
    getSeenAnnouncementIds,
    markAnnouncementsRead,
    markAnnouncementsSeen,
} from '../utils/announcementReadStorage';
import { normalizePositiveIntegerId } from '../utils/id';

/**
 * Danh sách mục điều hướng chuẩn của phân hệ Phụ huynh (`P-01` -> `P-07`).
 *
 * @type {Array<{ to: string, icon: string, label: string, isAnnouncementTab?: boolean }>}
 */
const PARENT_NAV_ITEMS = [
    { to: '/parent/students', icon: 'school', label: 'Học sinh' },
    { to: '/parent/grades', icon: 'assessment', label: 'Kết quả học tập' },
    { to: '/parent/attendance', icon: 'fact_check', label: 'Điểm danh' },
    { to: '/parent/leave-requests', icon: 'description', label: 'Đơn xin nghỉ' },
    { to: '/parent/timetable', icon: 'calendar_month', label: 'Thời khóa biểu' },
    {
        to: '/parent/announcements',
        icon: 'campaign',
        label: 'Thông báo lớp',
        isAnnouncementTab: true,
    },
];

/**
 * Chuẩn hóa bản ghi học sinh liên kết từ `GET /api/students`.
 *
 * @param {Record<string, unknown>} raw Dữ liệu học sinh thô từ API.
 * @returns {{
 *   id: string,
 *   studentCode: string,
 *   fullName: string,
 *   dateOfBirth?: string,
 *   classId: string,
 *   className: string,
 *   classCode: string,
 *   schoolYear?: string,
 * }} Đối tượng học sinh đã chuẩn hóa.
 */
function normalizeLinkedStudent(raw) {
    const nestedClass =
        raw?.class && typeof raw.class === 'object'
            ? /** @type {Record<string, unknown>} */ (raw.class)
            : null;

    return {
        id: String(raw?.id ?? raw?.studentId ?? ''),
        studentCode: String(raw?.studentCode ?? raw?.code ?? ''),
        fullName: String(raw?.fullName ?? raw?.name ?? 'Học sinh'),
        dateOfBirth: raw?.dateOfBirth ? String(raw.dateOfBirth) : undefined,
        classId: String(nestedClass?.id ?? raw?.classId ?? raw?.classroomId ?? ''),
        className: String(nestedClass?.name ?? raw?.className ?? ''),
        classCode: String(nestedClass?.classCode ?? raw?.classCode ?? ''),
        schoolYear: nestedClass?.schoolYear ? String(nestedClass.schoolYear) : undefined,
    };
}

/**
 * Sắp xếp danh sách thông báo theo thời gian đăng mới nhất lên đầu (`createdAt` giảm dần).
 *
 * @param {Array<Record<string, any>>} list Danh sách thông báo từ API.
 * @returns {Array<Record<string, any>>} Mảng thông báo đã sắp xếp.
 */
function sortAnnouncementsNewestFirst(list) {
    return [...list].sort((a, b) => {
        const timeA = a?.createdAt ? new Date(a.createdAt).getTime() : 0;
        const timeB = b?.createdAt ? new Date(b.createdAt).getTime() : 0;
        return Number.isNaN(timeA) || Number.isNaN(timeB) ? 0 : timeB - timeA;
    });
}

/**
 * Layout cố định cho toàn bộ màn hình phân hệ Phụ huynh (`/parent/*`).
 *
 * Kết hợp `SidebarMenu`, `AppHeader`, `AppFooter` và render các trang `pages/parent/*.jsx`
 * thông qua `<Outlet context={...} />`, đồng thời xử lý trạng thái tải/lỗi bằng `components/status`.
 *
 * @returns {import('react').JSX.Element} Khung giao diện phân hệ Phụ huynh.
 */
export default function ParentLayout() {
    const location = useLocation();
    const navigate = useNavigate();
    const [searchParams, setSearchParams] = useSearchParams();
    const { user, logout, clearSession } = useAuth();

    const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
    const { isLoggingOut, handleLogout, handleSwitchAccount } = useLayoutLogout();

    const [students, setStudents] = useState([]);
    const [isLoadingStudents, setIsLoadingStudents] = useState(true);
    const [studentsError, setStudentsError] = useState(null);

    const [announcements, setAnnouncements] = useState([]);
    const [isLoadingAnnouncements, setIsLoadingAnnouncements] = useState(false);
    const [announcementsError, setAnnouncementsError] = useState(null);

    const [seenIds, setSeenIds] = useState(() => new Set());
    const [readIds, setReadIds] = useState(() => new Set());
    const [reloadTick, setReloadTick] = useState(0);

    const requestedStudentId = searchParams.get('studentId') || '';

    // 1. Tải danh sách học sinh liên kết 1 lần ở layout (GET /api/students)
    useEffect(() => {
        const controller = new AbortController();

        async function fetchStudents() {
            setIsLoadingStudents(true);
            setStudentsError(null);

            try {
                const data = await api.get('/students', { signal: controller.signal });
                if (controller.signal.aborted) {
                    return;
                }
                const rawList = Array.isArray(data?.items)
                    ? data.items
                    : Array.isArray(data)
                        ? data
                        : [];
                setStudents(rawList.map(normalizeLinkedStudent).filter((s) => s.id !== ''));
            } catch (err) {
                handleLayoutFetchError(err, {
                    signal: controller.signal,
                    clearSession,
                    setError: setClassesError,
                    notFoundMessage: 'Không tìm thấy danh sách lớp được phân công.',
                });
            } finally {
                if (!controller.signal.aborted) {
                    setIsLoadingStudents(false);
                }
            }
        }

        fetchStudents();
        return () => controller.abort();
    }, [reloadTick, clearSession]);

    // 2. Xác định học sinh đang theo dõi theo query ?studentId=...
    const { selectedStudent, isUnauthorizedStudent } = useMemo(() => {
        if (isLoadingStudents || students.length === 0) {
            return { selectedStudent: null, isUnauthorizedStudent: false };
        }
        if (requestedStudentId.trim() === '') {
            return { selectedStudent: students[0], isUnauthorizedStudent: false };
        }
        const idCheck = normalizePositiveIntegerId(requestedStudentId);
        const normalizedId = idCheck.isValid ? idCheck.value : requestedStudentId.trim();
        const matched = students.find((s) => s.id === normalizedId);

        return matched
            ? { selectedStudent: matched, isUnauthorizedStudent: false }
            : { selectedStudent: null, isUnauthorizedStudent: true };
    }, [isLoadingStudents, students, requestedStudentId]);

    const activeClassId = selectedStudent?.classId || '';

    // Nạp trạng thái đã thấy / đã đọc thông báo từ localStorage theo tài khoản & lớp
    useEffect(() => {
        if (!user?.id || !activeClassId) {
            setSeenIds(new Set());
            setReadIds(new Set());
            return;
        }
        setSeenIds(getSeenAnnouncementIds(user.id, activeClassId));
        setReadIds(getReadAnnouncementIds(user.id, activeClassId));
    }, [user?.id, activeClassId]);

    // 3. Tải thông báo lớp của con đang chọn để đếm badge đỏ & truyền xuống P-07
    useEffect(() => {
        if (isLoadingStudents || isUnauthorizedStudent || !activeClassId) {
            setAnnouncements([]);
            setIsLoadingAnnouncements(false);
            setAnnouncementsError(null);
            return undefined;
        }

        const controller = new AbortController();

        async function fetchAnnouncements() {
            setIsLoadingAnnouncements(true);
            setAnnouncementsError(null);

            try {
                const data = await listClassAnnouncements(activeClassId, { signal: controller.signal });
                if (controller.signal.aborted) {
                    return;
                }
                const rawItems = Array.isArray(data?.items)
                    ? data.items
                    : Array.isArray(data)
                        ? data
                        : [];
                setAnnouncements(sortAnnouncementsNewestFirst(rawItems));
            } catch (err) {
                handleLayoutFetchError(err, {
                    signal: controller.signal,
                    clearSession,
                    setError: setClassesError,
                    notFoundMessage: 'Không tìm thấy danh sách lớp được phân công.',
                });
            } finally {
                if (!controller.signal.aborted) {
                    setIsLoadingAnnouncements(false);
                }
            }
        }

        fetchAnnouncements();
        return () => controller.abort();
    }, [isLoadingStudents, isUnauthorizedStudent, activeClassId, reloadTick, clearSession]);

    const handleSelectStudent = useCallback(
        (nextStudentId) => {
            if (!nextStudentId) {
                return;
            }
            const nextParams = new URLSearchParams(searchParams);
            nextParams.set('studentId', nextStudentId);
            setSearchParams(nextParams, { replace: true });
        },
        [searchParams, setSearchParams]
    );

    const handleReload = useCallback(() => {
        setReloadTick((prev) => prev + 1);
    }, []);

    const handleMarkAnnouncementsSeen = useCallback(
        (targetClassId, ids) => {
            if (!user?.id || !targetClassId || !Array.isArray(ids) || ids.length === 0) {
                return;
            }
            const updated = markAnnouncementsSeen(user.id, targetClassId, ids);
            if (targetClassId === activeClassId) {
                setSeenIds(new Set(updated));
            }
        },
        [user?.id, activeClassId]
    );

    const handleMarkAnnouncementsRead = useCallback(
        (targetClassId, ids) => {
            if (!user?.id || !targetClassId || !Array.isArray(ids) || ids.length === 0) {
                return;
            }
            const updated = markAnnouncementsRead(user.id, targetClassId, ids);
            if (targetClassId === activeClassId) {
                setReadIds(new Set(updated));
            }
        },
        [user?.id, activeClassId]
    );

    const unseenCount = useMemo(() => {
        if (!activeClassId || announcements.length === 0) {
            return 0;
        }
        return announcements.reduce((count, item) => {
            const id = String(item?.id ?? '');
            return id && !seenIds.has(id) ? count + 1 : count;
        }, 0);
    }, [activeClassId, announcements, seenIds]);

    const navItems = useMemo(
        () =>
            PARENT_NAV_ITEMS.map((item) =>
                item.isAnnouncementTab ? { ...item, badgeCount: unseenCount } : item
            ),
        [unseenCount]
    );

    const currentPageTitle = useMemo(() => {
        const matched = PARENT_NAV_ITEMS.find((item) => location.pathname.startsWith(item.to));
        return matched ? matched.label : 'Học sinh';
    }, [location.pathname]);

    const querySuffix = useMemo(() => {
        const id = selectedStudent?.id || requestedStudentId;
        return id ? `?studentId=${encodeURIComponent(id)}` : '';
    }, [selectedStudent?.id, requestedStudentId]);

    const outletContext = useMemo(
        () => ({
            user,
            students,
            selectedStudent,
            isLoadingStudents,
            announcements,
            isLoadingAnnouncements,
            announcementsError,
            readIds,
            onSelectStudent: handleSelectStudent,
            onReload: handleReload,
            onMarkAnnouncementsSeen: handleMarkAnnouncementsSeen,
            onMarkAnnouncementsRead: handleMarkAnnouncementsRead,
            onSwitchAccount: handleSwitchAccount,
        }),
        [
            user,
            students,
            selectedStudent,
            isLoadingStudents,
            announcements,
            isLoadingAnnouncements,
            announcementsError,
            readIds,
            handleSelectStudent,
            handleReload,
            handleMarkAnnouncementsSeen,
            handleMarkAnnouncementsRead,
            handleSwitchAccount,
        ]
    );

    /**
     * Quyết định nội dung trong `<main>`: trạng thái tải/lỗi từ `components/status` hoặc `<Outlet />`.
     *
     * @returns {import('react').JSX.Element} Nội dung chính của trang.
     */
    function renderMainContent() {
        if (isLoadingStudents) {
            return (
                <LoadingStateScreen
                    title={currentPageTitle}
                    description="Đang đồng bộ danh sách học sinh liên kết..."
                    showFilters={false}
                    showKpis={false}
                    showTable={false}
                />
            );
        }

        if (isUnauthorizedStudent || studentsError?.kind === 'forbidden') {
            return (
                <ForbiddenScreen
                    userRole="Phụ huynh"
                    userName={user?.fullName || 'Phụ huynh'}
                    targetArea="Hồ sơ học sinh liên kết"
                    onGoHome={() => navigate('/parent/students', { replace: true })}
                    onSwitchAccount={handleSwitchAccount}
                />
            );
        }

        if (studentsError?.kind === 'not_found') {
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
                    title="Không tìm thấy học sinh liên kết"
                    description={studentsError.message}
                    primaryAction={{
                        label: 'Quay về trang chính',
                        onClick: () => navigate('/parent/students', { replace: true }),
                    }}
                    secondaryAction={{
                        label: 'Thử lại',
                        onClick: handleReload,
                    }}
                />
            );
        }

        if (studentsError?.kind === 'network') {
            return (
                <NetworkErrorScreen
                    onRetry={handleReload}
                    onGoHome={() => navigate('/parent/students')}
                />
            );
        }

        return <Outlet context={outletContext} />;
    }

    return (
        <div className="min-h-screen flex bg-background text-text-primary font-body antialiased">
            <SidebarMenu
                roleLabel="Phụ huynh"
                items={navItems}
                querySuffix={querySuffix}
                isMobileOpen={isMobileMenuOpen}
                onCloseMobile={() => setIsMobileMenuOpen(false)}
                onLogout={handleLogout}
                isLoggingOut={isLoggingOut}
            />

            <div className="flex-1 min-w-0 flex flex-col">
                <AppHeader
                    roleLabel="Phụ huynh"
                    pageTitle={currentPageTitle}
                    userName={user?.fullName || 'Phụ huynh'}
                    mobileBadgeCount={unseenCount}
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