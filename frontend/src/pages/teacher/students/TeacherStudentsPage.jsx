import { useCallback, useEffect, useMemo, useState, useRef } from 'react';
import { useNavigate, useOutletContext, useSearchParams } from 'react-router-dom';
import { useAuth } from '../../../app/AuthContext';
import { getClassStudents, getTeacherClasses } from '../../../services/classroomService';
import { groupAssignmentsByClass } from '../../../utils/assignmentUtils';
import { getValidId } from '../../../utils/id';
import TeacherStudentsView from './TeacherStudentsView';

export default function TeacherStudentsPage() {
    const navigate = useNavigate();
    const [searchParams, setSearchParams] = useSearchParams();
    const outletContext = useOutletContext() || {};
    const { user, clearSession } = useAuth();

    const [localAssignments, setLocalAssignments] = useState([]);
    const [isLoadingClasses, setIsLoadingClasses] = useState(false);

    const [students, setStudents] = useState([]);
    const [searchQuery, setSearchQuery] = useState('');
    const [isLoadingStudents, setIsLoadingStudents] = useState(true);
    const [pageError, setPageError] = useState(null);
    const [reloadTick, setReloadTick] = useState(0);

    const hasLoadedOnceRef = useRef(false);

    const contextAssignments = Array.isArray(outletContext.assignments)
        ? outletContext.assignments
        : [];
    const rawAssignments =
        contextAssignments.length > 0 ? contextAssignments : localAssignments;

    const availableClasses = useMemo(
        () => groupAssignmentsByClass(rawAssignments),
        [rawAssignments]
    );

    const urlClassId = getValidId(searchParams.get('classId'));
    const contextClassId = getValidId(outletContext.selectedClassId);
    const firstClassId = availableClasses[0]?.classId || '';
    const activeClassId = urlClassId || contextClassId || firstClassId;

    const selectedClass = useMemo(
        () => availableClasses.find((cls) => cls.classId === activeClassId) || null,
        [availableClasses, activeClassId]
    );

    useEffect(() => {
        if (contextAssignments.length > 0) {
            return undefined;
        }

        const controller = new AbortController();
        setIsLoadingClasses(true);

        getTeacherClasses({ signal: controller.signal })
            .then((data) => {
                const list = Array.isArray(data?.items) ? data.items : [];
                setLocalAssignments(list);
                outletContext.setAssignments?.(list);
            })
            .catch((err) => {
                if (err?.name === 'AbortError') {
                    return;
                }
                if (err?.status === 401 || err?.code === 'UNAUTHENTICATED') {
                    clearSession?.();
                    navigate('/login', { replace: true });
                    return;
                }
                if (err?.status === 403 || err?.code === 'FORBIDDEN') {
                    setPageError({ kind: 'forbidden' });
                    setIsLoadingStudents(false);
                    return;
                }
                setPageError({ kind: 'network' });
                setIsLoadingStudents(false);
            })
            .finally(() => {
                if (!controller.signal.aborted) {
                    setIsLoadingClasses(false);
                }
            });

        return () => controller.abort();
    }, [contextAssignments.length, reloadTick]);

    useEffect(() => {
        if (!activeClassId && availableClasses.length > 0) {
            const first = availableClasses[0];
            const nextParams = new URLSearchParams(searchParams);
            nextParams.set('classId', first.classId);
            setSearchParams(nextParams, { replace: true });
            outletContext.selectClass?.(first.classId, first.subjects[0]?.subjectId || '');
        }
    }, [activeClassId, availableClasses]);

    useEffect(() => {
        if (isLoadingClasses) {
            return undefined;
        }

        if (!activeClassId) {
            if (availableClasses.length === 0) {
                setStudents([]);
                setIsLoadingStudents(false);
            }
            return undefined;
        }

        const controller = new AbortController();
        setIsLoadingStudents(true);
        setPageError(null);

        getClassStudents(activeClassId, { signal: controller.signal })
            .then((data) => {
                const list = Array.isArray(data?.items) ? data.items : [];
                const sorted = [...list].sort((a, b) =>
                    String(a.fullName || '').localeCompare(String(b.fullName || ''), 'vi')
                );
                setStudents(sorted);
            })
            .catch((err) => {
                if (err?.name === 'AbortError') {
                    return;
                }

                const status = err?.status;
                const code = err?.code;

                if (status === 401 || code === 'UNAUTHENTICATED') {
                    clearSession?.();
                    navigate('/login', { replace: true });
                    return;
                }

                if (status === 403 || code === 'FORBIDDEN') {
                    setPageError({ kind: 'forbidden' });
                    return;
                }

                if (status === 404 || code === 'NOT_FOUND') {
                    setPageError({
                        kind: 'not_found',
                        message: 'Không tìm thấy lớp học hoặc bạn không có quyền xem danh sách lớp này.',
                    });
                    return;
                }

                setPageError({ kind: 'network' });
            })
            .finally(() => {
                if (!controller.signal.aborted) {
                    hasLoadedOnceRef.current = true;
                    setIsLoadingStudents(false);
                }
            });

        return () => controller.abort();
    }, [activeClassId, isLoadingClasses, availableClasses.length, reloadTick]);

    const filteredStudents = useMemo(() => {
        const keyword = searchQuery.trim().toLowerCase();
        if (!keyword) {
            return students;
        }
        return students.filter((st) => {
            const code = String(st.studentCode || '').toLowerCase();
            const name = String(st.fullName || '').toLowerCase();
            return code.includes(keyword) || name.includes(keyword);
        });
    }, [students, searchQuery]);

    const handleSelectClass = useCallback(
        (nextClassId) => {
            const normalized = getValidId(nextClassId);
            if (!normalized || normalized === activeClassId) {
                return;
            }

            const targetClass = availableClasses.find((cls) => cls.classId === normalized);
            const firstSubjectId = targetClass?.subjects[0]?.subjectId || '';

            setSearchQuery('');
            outletContext.selectClass?.(normalized, firstSubjectId);

            const nextParams = new URLSearchParams(searchParams);
            nextParams.set('classId', normalized);
            setSearchParams(nextParams);
        },
        [activeClassId, availableClasses, outletContext, searchParams, setSearchParams]
    );

    const handleOpenGrades = useCallback(
        (student) => {
            if (!selectedClass || selectedClass.subjects.length === 0) {
                return;
            }
            const firstSubjectId = selectedClass.subjects[0].subjectId;
            outletContext.selectClass?.(selectedClass.classId, firstSubjectId);

            const params = new URLSearchParams({
                classId: selectedClass.classId,
                subjectId: firstSubjectId,
            });
            if (student?.id != null) {
                params.set('studentId', String(student.id));
            }
            navigate(`/teacher/grades?${params.toString()}`);
        },
        [navigate, outletContext, selectedClass]
    );

    const handleReload = useCallback(() => {
        setReloadTick((prev) => prev + 1);
    }, []);

    const handleGoHome = useCallback(() => {
        navigate('/teacher/classes', { replace: true });
    }, [navigate]);

    const handleSwitchAccount = useCallback(() => {
        clearSession?.();
        navigate('/login', { replace: true });
    }, [clearSession, navigate]);

    return (
        <TeacherStudentsView
            userName={user?.fullName || 'Giáo viên'}
            availableClasses={availableClasses}
            selectedClass={selectedClass}
            activeClassId={activeClassId}
            students={filteredStudents}
            totalStudentsCount={students.length}
            searchQuery={searchQuery}
            isInitialLoading={isLoadingClasses || (!hasLoadedOnceRef.current && isLoadingStudents)}
            isRefetching={hasLoadedOnceRef.current && isLoadingStudents}
            pageError={pageError}
            onSelectClass={handleSelectClass}
            onChangeSearch={setSearchQuery}
            onOpenGrades={handleOpenGrades}
            onReload={handleReload}
            onGoHome={handleGoHome}
            onSwitchAccount={handleSwitchAccount}
        />
    );
}