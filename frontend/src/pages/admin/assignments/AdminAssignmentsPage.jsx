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
import { getSubjects } from '../../../services/subjectService';
import {
    createTeachingAssignment,
    deleteTeachingAssignment,
    getAdminTeachingAssignments,
} from '../../../services/teachingAssignmentService';
import { getUsers } from '../../../services/userService';
import AdminAssignmentsView from './AdminAssignmentsView';

const ASSIGNMENT_COLUMNS = ['Giáo viên', 'Lớp', 'Môn học', 'Thao tác'];

export default function AdminAssignmentsPage() {
    const navigate = useNavigate();
    const { user, onSwitchAccount } = useOutletContext() || {};
    const { clearSession } = useAuth();
    const [searchParams, setSearchParams] = useSearchParams();

    const teacherFilter = searchParams.get('teacherId') || '';
    const classFilter = searchParams.get('classId') || '';

    const [assignments, setAssignments] = useState([]);
    const [teachers, setTeachers] = useState([]);
    const [classes, setClasses] = useState([]);
    const [subjects, setSubjects] = useState([]);
    const [isInitialLoading, setIsInitialLoading] = useState(true);
    const [isRefetching, setIsRefetching] = useState(false);
    const [error, setError] = useState(null);
    const [reloadTick, setReloadTick] = useState(0);

    const [activeModal, setActiveModal] = useState(null);
    const [selectedAssignment, setSelectedAssignment] = useState(null);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [toastMessage, setToastMessage] = useState('');

    const hasLoadedOnceRef = useRef(false);
    const refetch = useCallback(() => setReloadTick((n) => n + 1), []);

    // Tải danh sách phân công và danh mục giáo viên, lớp, môn học
    useEffect(() => {
        const controller = new AbortController();
        setError(null);
        if (!hasLoadedOnceRef.current) setIsInitialLoading(true);
        else setIsRefetching(true);

        Promise.all([
            getAdminTeachingAssignments(
                { teacherId: teacherFilter, classId: classFilter },
                { signal: controller.signal }
            ),
            getUsers({ role: 'TEACHER' }, { signal: controller.signal }),
            getAdminClasses({}, { signal: controller.signal }),
            getSubjects({ signal: controller.signal }),
        ])
            .then(([assignRes, teacherRes, classRes, subjectRes]) => {
                if (controller.signal.aborted) return;
                const pickItems = (res) =>
                    Array.isArray(res?.items) ? res.items : Array.isArray(res) ? res : [];

                setAssignments(pickItems(assignRes));
                setTeachers(pickItems(teacherRes));
                setClasses(pickItems(classRes));
                setSubjects(pickItems(subjectRes));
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
    }, [teacherFilter, classFilter, reloadTick, clearSession]);

    const teacherMap = useMemo(() => {
        const map = new Map();
        teachers.forEach((t) => {
            if (t?.id != null) map.set(String(t.id), t);
        });
        return map;
    }, [teachers]);

    const classMap = useMemo(() => {
        const map = new Map();
        classes.forEach((c) => {
            if (c?.id != null) map.set(String(c.id), c);
        });
        return map;
    }, [classes]);

    const subjectMap = useMemo(() => {
        const map = new Map();
        subjects.forEach((s) => {
            if (s?.id != null) map.set(String(s.id), s);
        });
        return map;
    }, [subjects]);

    // Chuẩn hóa tên hiển thị từ ID nếu API trả về dạng rút gọn
    const normalizedAssignments = useMemo(
        () =>
            assignments.map((item) => {
                const tId = item.teacherId != null ? String(item.teacherId) : '';
                const cId = item.classId != null ? String(item.classId) : '';
                const sId = item.subjectId != null ? String(item.subjectId) : '';
                const tInfo = tId ? teacherMap.get(tId) : null;
                const cInfo = cId ? classMap.get(cId) : null;
                const sInfo = sId ? subjectMap.get(sId) : null;

                return {
                    ...item,
                    rowKey: item.id != null ? String(item.id) : `${tId}-${cId}-${sId}`,
                    teacherId: tId,
                    teacherName: item.teacherName || tInfo?.fullName || '—',
                    classId: cId,
                    className: item.className || cInfo?.name || cInfo?.classCode || '—',
                    subjectId: sId,
                    subjectName: item.subjectName || sInfo?.name || '—',
                };
            }),
        [assignments, teacherMap, classMap, subjectMap]
    );

    const handleTeacherFilterChange = useCallback(
        (nextTeacherId) => {
            const next = new URLSearchParams(searchParams);
            if (nextTeacherId) next.set('teacherId', nextTeacherId);
            else next.delete('teacherId');
            setSearchParams(next, { replace: true });
        },
        [searchParams, setSearchParams]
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
        setSearchParams({}, { replace: true });
    }, [setSearchParams]);

    const handleGoHome = useCallback(() => {
        navigate('/admin/users', { replace: true });
    }, [navigate]);

    const handleCreate = async (payload, helpers) => {
        setIsSubmitting(true);
        try {
            await createTeachingAssignment(payload);
            setActiveModal(null);
            setSelectedAssignment(null);
            setToastMessage('Đã tạo phân công giảng dạy.');
            refetch();
        } catch (err) {
            const code = err?.code || err?.error?.code;
            if (err?.status === 409 || code === 'CONFLICT') {
                helpers?.setConflictError?.('Phân công này đã tồn tại. Vui lòng chọn tổ hợp khác.');
            } else if (err?.status === 401 || code === 'UNAUTHENTICATED') {
                clearSession?.();
            } else {
                helpers?.setFormError?.(
                    err?.message || err?.error?.message || 'Không thể tạo phân công. Vui lòng thử lại.'
                );
            }
        } finally {
            setIsSubmitting(false);
        }
    };

    const handleConfirmRemove = async (helpers) => {
        if (!selectedAssignment) return;
        setIsSubmitting(true);
        try {
            await deleteTeachingAssignment(
                selectedAssignment.teacherId,
                selectedAssignment.classId,
                selectedAssignment.subjectId
            );
            setActiveModal(null);
            setSelectedAssignment(null);
            setToastMessage('Đã gỡ phân công giảng dạy.');
            refetch();
        } catch (err) {
            const code = err?.code || err?.error?.code;
            if (err?.status === 401 || code === 'UNAUTHENTICATED') {
                clearSession?.();
            } else {
                helpers?.setFormError?.(
                    err?.message || err?.error?.message || 'Không thể gỡ phân công. Vui lòng thử lại.'
                );
            }
        } finally {
            setIsSubmitting(false);
        }
    };

    const errKind = error?.kind || error?.type;
    if (errKind === 'forbidden') {
        return (
            <ForbiddenScreen
                userRole="Quản trị viên"
                userName={user?.fullName || 'Quản trị viên'}
                targetArea="Phân công giảng dạy"
                onGoHome={handleGoHome}
                onSwitchAccount={onSwitchAccount}
            />
        );
    }
    if (errKind === 'not_found') {
        return (
            <StatusStateCard
                variant="warning"
                title={error.message || 'Không tìm thấy dữ liệu phân công giảng dạy.'}
            />
        );
    }
    if (errKind === 'network' || errKind === 'server') {
        return <NetworkErrorScreen onRetry={refetch} onGoHome={handleGoHome} />;
    }
    if (isInitialLoading) {
        return (
            <LoadingStateScreen
                title="Phân công giảng dạy"
                description="Đang tải danh sách phân công giảng dạy..."
                columns={ASSIGNMENT_COLUMNS}
                rowsCount={5}
                showKpis={false}
            />
        );
    }

    return (
        <AdminAssignmentsView
            assignments={normalizedAssignments}
            teachers={teachers}
            classes={classes}
            subjects={subjects}
            teacherFilter={teacherFilter}
            classFilter={classFilter}
            onTeacherFilterChange={handleTeacherFilterChange}
            onClassFilterChange={handleClassFilterChange}
            onResetFilters={handleResetFilters}
            onReload={refetch}
            isRefetching={isRefetching}
            toastMessage={toastMessage}
            onClearToast={() => setToastMessage('')}
            activeModal={activeModal}
            selectedAssignment={selectedAssignment}
            isSubmitting={isSubmitting}
            onOpenCreate={() => {
                setSelectedAssignment(null);
                setActiveModal('create');
            }}
            onOpenRemove={(item) => {
                setSelectedAssignment(item);
                setActiveModal('remove');
            }}
            onCloseModal={() => {
                if (!isSubmitting) {
                    setActiveModal(null);
                    setSelectedAssignment(null);
                }
            }}
            onCreate={handleCreate}
            onConfirmRemove={handleConfirmRemove}
        />
    );
}