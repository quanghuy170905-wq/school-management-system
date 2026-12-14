import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate, useOutletContext, useSearchParams } from 'react-router-dom';
import { useAuth } from '../../../app/AuthContext';
import {
    ForbiddenScreen,
    LoadingStateScreen,
    NetworkErrorScreen,
    StatusStateCard,
} from '../../../components/status';
import { handleLayoutFetchError } from '../../../layouts/layoutErrorHandler';
import { getAdminClasses } from '../../../services/classroomService';
import { createStudent, getAdminStudents, updateStudent } from '../../../services/studentService';
import AdminStudentsView from './AdminStudentsView';

const STUDENT_COLUMNS = ['Mã học sinh', 'Họ và tên', 'Ngày sinh', 'Lớp', 'Thao tác'];

/**
 * Chuẩn hóa chuỗi ngày sinh từ API (`YYYY-MM-DD` hoặc `DD/MM/YYYY`) sang `DD/MM/YYYY`.
 *
 * @param {string | null | undefined} rawDate Chuỗi ngày sinh từ API.
 * @returns {string} Ngày sinh định dạng `DD/MM/YYYY` hoặc `—`.
 */
function formatDobForDisplay(rawDate) {
    if (!rawDate) return '—';
    const isoMatch = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(rawDate).trim());
    if (isoMatch) {
        return `${isoMatch[3]}/${isoMatch[2]}/${isoMatch[1]}`;
    }
    return String(rawDate).trim();
}

/**
 * Container điều phối dữ liệu, tìm kiếm, lọc theo lớp, lỗi layout và thao tác tạo/sửa
 * cho màn hình `A-04 · Hồ sơ học sinh`.
 *
 * @returns {import('react').JSX.Element} Màn hình trạng thái hoặc giao diện `AdminStudentsView`.
 */
export default function AdminStudentsPage() {
    const navigate = useNavigate();
    const { user, onSwitchAccount } = useOutletContext() || {};
    const { clearSession } = useAuth();
    const [searchParams, setSearchParams] = useSearchParams();

    const searchQuery = searchParams.get('search') || '';
    const classFilter = searchParams.get('classId') || '';

    const [searchInput, setSearchInput] = useState(searchQuery);
    const [students, setStudents] = useState([]);
    const [classes, setClasses] = useState([]);
    const [isInitialLoading, setIsInitialLoading] = useState(true);
    const [isRefetching, setIsRefetching] = useState(false);
    const [error, setError] = useState(null);
    const [reloadTick, setReloadTick] = useState(0);

    const [activeModal, setActiveModal] = useState(null);
    const [selectedStudent, setSelectedStudent] = useState(null);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [toastMessage, setToastMessage] = useState('');

    const hasLoadedOnceRef = useRef(false);
    const refetch = useCallback(() => setReloadTick((n) => n + 1), []);

    useEffect(() => {
        setSearchInput(searchQuery);
    }, [searchQuery]);

    useEffect(() => {
        const timer = setTimeout(() => {
            const trimmed = searchInput.trim();
            if (trimmed === searchQuery) return;
            const next = new URLSearchParams(searchParams);
            if (trimmed) next.set('search', trimmed);
            else next.delete('search');
            setSearchParams(next, { replace: true });
        }, 300);
        return () => clearTimeout(timer);
    }, [searchInput, searchQuery, searchParams, setSearchParams]);

    useEffect(() => {
        const controller = new AbortController();
        setError(null);
        if (!hasLoadedOnceRef.current) setIsInitialLoading(true);
        else setIsRefetching(true);

        Promise.all([
            getAdminStudents({ classId: classFilter, search: searchQuery }, { signal: controller.signal }),
            getAdminClasses({}, { signal: controller.signal }),
        ])
            .then(([studentRes, classRes]) => {
                if (controller.signal.aborted) return;
                const rawStudents = Array.isArray(studentRes?.items)
                    ? studentRes.items
                    : Array.isArray(studentRes)
                        ? studentRes
                        : [];
                const rawClasses = Array.isArray(classRes?.items)
                    ? classRes.items
                    : Array.isArray(classRes)
                        ? classRes
                        : [];
                setStudents(rawStudents);
                setClasses(rawClasses);
                hasLoadedOnceRef.current = true;
            })
            .catch((err) => {
                handleLayoutFetchError(err, { signal: controller.signal, clearSession, setError });
            })
            .finally(() => {
                if (!controller.signal.aborted) {
                    setIsInitialLoading(false);
                    setIsRefetching(false);
                }
            });

        return () => controller.abort();
    }, [classFilter, searchQuery, reloadTick, clearSession]);

    const classMap = useMemo(() => {
        const map = new Map();
        classes.forEach((c) => {
            if (c?.id != null) {
                map.set(String(c.id), {
                    classCode: c.classCode ?? c.code ?? '',
                    name: c.name ?? '',
                });
            }
        });
        return map;
    }, [classes]);

    const normalizedStudents = useMemo(
        () =>
            students.map((item) => {
                const cId = item.classId != null ? String(item.classId) : '';
                const classInfo = cId ? classMap.get(cId) : null;
                const dobDisplay = formatDobForDisplay(item.dateOfBirth ?? item.dob);
                return {
                    ...item,
                    classId: cId,
                    classCode: item.classCode || classInfo?.classCode || '—',
                    className: item.className || classInfo?.name || '',
                    dobDisplay,
                };
            }),
        [students, classMap]
    );

    const handleClassFilterChange = useCallback(
        (nextClassId) => {
            const next = new URLSearchParams(searchParams);
            if (nextClassId) next.set('classId', nextClassId);
            else next.delete('classId');
            setSearchParams(next, { replace: true });
        },
        [searchParams, setSearchParams]
    );

    const handleResetFilters = useCallback(() => {
        setSearchInput('');
        setSearchParams({}, { replace: true });
    }, [setSearchParams]);

    const handleGoHome = useCallback(() => {
        navigate('/admin/users', { replace: true });
    }, [navigate]);

    const handleConflictError = (err, helpers) => {
        const rawMsg = (err?.message || err?.error?.message || '').toLowerCase();
        if (rawMsg.includes('mã') || rawMsg.includes('code') || rawMsg.includes('student')) {
            helpers.setFieldErrors((prev) => ({
                ...prev,
                studentCode: 'Mã học sinh này đã tồn tại trong hệ thống.',
            }));
        } else {
            helpers.setFormError(
                err?.message || err?.error?.message || 'Dữ liệu học sinh bị trùng lặp. Vui lòng kiểm tra lại.'
            );
        }
    };

    const runMutation = async (fn, successMsg, helpers) => {
        setIsSubmitting(true);
        try {
            await fn();
            setActiveModal(null);
            setSelectedStudent(null);
            setToastMessage(successMsg);
            refetch();
        } catch (err) {
            const code = err?.code || err?.error?.code;
            if (err?.status === 409 || code === 'CONFLICT') {
                handleConflictError(err, helpers);
            } else if (err?.status === 401 || code === 'UNAUTHENTICATED') {
                clearSession?.();
            } else {
                helpers?.setFormError?.(
                    err?.message || err?.error?.message || 'Thao tác thất bại. Vui lòng thử lại.'
                );
            }
        } finally {
            setIsSubmitting(false);
        }
    };

    const handleCreate = (payload, helpers) =>
        runMutation(() => createStudent(payload), 'Đã tạo hồ sơ học sinh.', helpers);

    const handleUpdate = (payload, helpers) => {
        if (!selectedStudent) return;
        runMutation(
            () => updateStudent(selectedStudent.id, payload),
            'Đã cập nhật hồ sơ học sinh.',
            helpers
        );
    };

    const errKind = error?.kind || error?.type;
    if (errKind === 'forbidden') {
        return (
            <ForbiddenScreen
                userRole="Quản trị viên"
                userName={user?.fullName || 'Quản trị viên'}
                targetArea="Hồ sơ học sinh"
                onGoHome={handleGoHome}
                onSwitchAccount={onSwitchAccount}
            />
        );
    }
    if (errKind === 'not_found') {
        return (
            <StatusStateCard
                variant="warning"
                title={error.message || 'Không tìm thấy dữ liệu hồ sơ học sinh.'}
            />
        );
    }
    if (errKind === 'network' || errKind === 'server') {
        return <NetworkErrorScreen onRetry={refetch} onGoHome={handleGoHome} />;
    }
    if (isInitialLoading) {
        return (
            <LoadingStateScreen
                title="Hồ sơ học sinh"
                description="Đang tải danh sách học sinh và lớp học..."
                columns={STUDENT_COLUMNS}
                rowsCount={5}
                showKpis={false}
            />
        );
    }

    return (
        <AdminStudentsView
            students={normalizedStudents}
            classes={classes}
            searchInput={searchInput}
            classFilter={classFilter}
            onSearchInputChange={setSearchInput}
            onClassFilterChange={handleClassFilterChange}
            onResetFilters={handleResetFilters}
            onReload={refetch}
            isRefetching={isRefetching}
            toastMessage={toastMessage}
            onClearToast={() => setToastMessage('')}
            activeModal={activeModal}
            selectedStudent={selectedStudent}
            isSubmitting={isSubmitting}
            onOpenCreate={() => {
                setSelectedStudent(null);
                setActiveModal('create');
            }}
            onOpenEdit={(item) => {
                setSelectedStudent(item);
                setActiveModal('edit');
            }}
            onCloseModal={() => {
                if (!isSubmitting) {
                    setActiveModal(null);
                    setSelectedStudent(null);
                }
            }}
            onCreate={handleCreate}
            onUpdate={handleUpdate}
        />
    );
}