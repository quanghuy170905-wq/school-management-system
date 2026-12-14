import { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate, useOutletContext } from 'react-router-dom';
import { useAuth } from '../../../app/AuthContext';
import { getTeacherClasses } from '../../../services/classroomService';
import { groupAssignmentsByClass } from '../../../utils/assignmentUtils';
import TeacherClassesView from './TeacherClassesView';

export default function TeacherClassesPage() {
    const navigate = useNavigate();
    const outletContext = useOutletContext() || {};
    const { user, clearSession } = useAuth();

    const [items, setItems] = useState([]);
    const [isLoading, setIsLoading] = useState(true);
    const [pageError, setPageError] = useState(null);
    const [reloadTick, setReloadTick] = useState(0);

    useEffect(() => {
        const controller = new AbortController();
        setIsLoading(true);
        setPageError(null);

        getTeacherClasses({ signal: controller.signal })
            .then((data) => {
                const list = Array.isArray(data?.items) ? data.items : [];
                setItems(list);
                outletContext.setAssignments?.(list);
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

                setPageError({ kind: 'network' });
            })
            .finally(() => {
                if (!controller.signal.aborted) {
                    setIsLoading(false);
                }
            });

        return () => controller.abort();
    }, [reloadTick]);

    const groupedClasses = useMemo(() => groupAssignmentsByClass(items), [items]);

    const handleReload = useCallback(() => {
        setReloadTick((prev) => prev + 1);
    }, []);

    const handleOpenStudents = useCallback(
        (classGroup) => {
            const firstSubjectId = classGroup.subjects[0]?.subjectId || '';
            outletContext.selectClass?.(classGroup.classId, firstSubjectId);
            navigate(`/teacher/students?classId=${encodeURIComponent(classGroup.classId)}`);
        },
        [navigate, outletContext]
    );

    const handleOpenGrades = useCallback(
        (classGroup) => {
            const firstSubjectId = classGroup.subjects[0]?.subjectId;
            if (!firstSubjectId) {
                return;
            }
            outletContext.selectClass?.(classGroup.classId, firstSubjectId);
            navigate(
                `/teacher/grades?classId=${encodeURIComponent(classGroup.classId)}&subjectId=${encodeURIComponent(firstSubjectId)}`
            );
        },
        [navigate, outletContext]
    );

    const handleGoHome = useCallback(() => {
        navigate('/teacher/classes', { replace: true });
    }, [navigate]);

    const handleSwitchAccount = useCallback(() => {
        clearSession?.();
        navigate('/login', { replace: true });
    }, [clearSession, navigate]);

    return (
        <TeacherClassesView
            userName={user?.fullName || 'Giáo viên'}
            classes={groupedClasses}
            selectedClassId={outletContext.selectedClassId || ''}
            isLoading={isLoading}
            pageError={pageError}
            onReload={handleReload}
            onOpenStudents={handleOpenStudents}
            onOpenGrades={handleOpenGrades}
            onGoHome={handleGoHome}
            onSwitchAccount={handleSwitchAccount}
        />
    );
}