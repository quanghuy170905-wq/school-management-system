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
import { createClass, getAdminClasses, updateClass } from '../../../services/classroomService';
import { getUsers } from '../../../services/userService';
import AdminClassesView from './AdminClassesView';

const CLASS_COLUMNS = ['Tên lớp', 'Mã lớp', 'Khóa học', 'Giáo viên chủ nhiệm', 'Thao tác'];

/**
 * Container điều phối dữ liệu, tìm kiếm, lỗi layout và thao tác tạo/sửa cho màn hình `A-03 · Lớp học`.
 *
 * @returns {import('react').JSX.Element} Màn hình trạng thái hoặc giao diện `AdminClassesView`.
 */
export default function AdminClassesPage() {
    const navigate = useNavigate();
    const { user, onSwitchAccount } = useOutletContext() || {};
    const { clearSession } = useAuth();
    const [searchParams, setSearchParams] = useSearchParams();

    const searchQuery = searchParams.get('search') || '';

    const [searchInput, setSearchInput] = useState(searchQuery);
    const [classes, setClasses] = useState([]);
    const [teachers, setTeachers] = useState([]);
    const [isInitialLoading, setIsInitialLoading] = useState(true);
    const [isRefetching, setIsRefetching] = useState(false);
    const [error, setError] = useState(null);
    const [reloadTick, setReloadTick] = useState(0);

    const [activeModal, setActiveModal] = useState(null);
    const [selectedClass, setSelectedClass] = useState(null);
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
            getAdminClasses({ search: searchQuery }, { signal: controller.signal }),
            getUsers({ role: 'TEACHER' }, { signal: controller.signal }),
        ])
            .then(([classRes, teacherRes]) => {
                if (controller.signal.aborted) return;
                const rawClasses = Array.isArray(classRes?.items)
                    ? classRes.items
                    : Array.isArray(classRes)
                        ? classRes
                        : [];
                const rawTeachers = Array.isArray(teacherRes?.items)
                    ? teacherRes.items
                    : Array.isArray(teacherRes)
                        ? teacherRes
                        : [];
                setClasses(rawClasses);
                setTeachers(rawTeachers);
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
    }, [searchQuery, reloadTick, clearSession]);

    const teacherNameById = useMemo(() => {
        const map = new Map();
        teachers.forEach((t) => {
            if (t?.id != null) map.set(String(t.id), t.fullName);
        });
        return map;
    }, [teachers]);

    const normalizedClasses = useMemo(
        () =>
            classes.map((item) => {
                const teacherId = item.homeroomTeacherId != null ? String(item.homeroomTeacherId) : '';
                return {
                    ...item,
                    classCode: item.classCode ?? item.code ?? '',
                    schoolYear: item.schoolYear ?? item.cohort ?? '',
                    homeroomTeacherId: teacherId,
                    homeroomTeacherName:
                        item.homeroomTeacherName || (teacherId ? teacherNameById.get(teacherId) : '') || '—',
                };
            }),
        [classes, teacherNameById]
    );

    const handleResetSearch = useCallback(() => {
        setSearchInput('');
        setSearchParams({}, { replace: true });
    }, [setSearchParams]);

    const handleGoHome = useCallback(() => {
        navigate('/admin/users', { replace: true });
    }, [navigate]);

    const handleConflictError = (err, helpers) => {
        const rawMsg = (err?.message || err?.error?.message || '').toLowerCase();
        if (rawMsg.includes('giáo viên') || rawMsg.includes('chủ nhiệm') || rawMsg.includes('teacher')) {
            helpers.setFieldErrors((prev) => ({
                ...prev,
                homeroomTeacherId: 'Giáo viên này đã chủ nhiệm một lớp khác trong cùng khóa học.',
            }));
        } else if (rawMsg.includes('mã') || rawMsg.includes('code')) {
            helpers.setFieldErrors((prev) => ({
                ...prev,
                classCode: 'Mã lớp này đã tồn tại trong hệ thống.',
            }));
        } else if (rawMsg.includes('tên') || rawMsg.includes('name')) {
            helpers.setFieldErrors((prev) => ({
                ...prev,
                name: 'Tên lớp đã tồn tại trong cùng khóa học.',
            }));
        } else {
            helpers.setFormError(
                err?.message || err?.error?.message || 'Dữ liệu lớp học bị trùng lặp. Vui lòng kiểm tra lại.'
            );
        }
    };

    const runMutation = async (fn, successMsg, helpers) => {
        setIsSubmitting(true);
        try {
            await fn();
            setActiveModal(null);
            setSelectedClass(null);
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
        runMutation(() => createClass(payload), 'Đã tạo lớp học thành công.', helpers);

    const handleUpdate = (payload, helpers) => {
        if (!selectedClass) return;
        runMutation(
            () => updateClass(selectedClass.id, payload),
            'Đã cập nhật thông tin lớp học.',
            helpers
        );
    };

    const errKind = error?.kind || error?.type;
    if (errKind === 'forbidden') {
        return (
            <ForbiddenScreen
                userRole="Quản trị viên"
                userName={user?.fullName || 'Quản trị viên'}
                targetArea="Quản lý lớp học"
                onGoHome={handleGoHome}
                onSwitchAccount={onSwitchAccount}
            />
        );
    }
    if (errKind === 'not_found') {
        return (
            <StatusStateCard variant="warning" title={error.message || 'Không tìm thấy dữ liệu lớp học.'} />
        );
    }
    if (errKind === 'network' || errKind === 'server') {
        return <NetworkErrorScreen onRetry={refetch} onGoHome={handleGoHome} />;
    }
    if (isInitialLoading) {
        return (
            <LoadingStateScreen
                title="Lớp học"
                description="Đang tải danh sách lớp học và giáo viên..."
                columns={CLASS_COLUMNS}
                rowsCount={5}
                showKpis={false}
            />
        );
    }

    return (
        <AdminClassesView
            classes={normalizedClasses}
            teachers={teachers}
            searchInput={searchInput}
            onSearchInputChange={setSearchInput}
            onResetSearch={handleResetSearch}
            onReload={refetch}
            isRefetching={isRefetching}
            toastMessage={toastMessage}
            onClearToast={() => setToastMessage('')}
            activeModal={activeModal}
            selectedClass={selectedClass}
            isSubmitting={isSubmitting}
            onOpenCreate={() => {
                setSelectedClass(null);
                setActiveModal('create');
            }}
            onOpenEdit={(item) => {
                setSelectedClass(item);
                setActiveModal('edit');
            }}
            onCloseModal={() => {
                if (!isSubmitting) {
                    setActiveModal(null);
                    setSelectedClass(null);
                }
            }}
            onCreate={handleCreate}
            onUpdate={handleUpdate}
        />
    );
}