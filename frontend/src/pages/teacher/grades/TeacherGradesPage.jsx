import { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate, useOutletContext, useSearchParams } from 'react-router-dom';
import { useAuth } from '../../../app/AuthContext';
import { useGradebookActions } from './useGradebookActions';
import { useGradebookData } from './useGradebookData';
import TeacherGradesView from './TeacherGradesView';

export default function TeacherGradesPage() {
    const navigate = useNavigate();
    const [searchParams, setSearchParams] = useSearchParams();
    const outletContext = useOutletContext() || {};
    const { user, clearSession } = useAuth();

    const [searchQuery, setSearchQuery] = useState('');
    const [pendingFilterChange, setPendingFilterChange] = useState(null);
    const [reloadTick, setReloadTick] = useState(0);

    const logoutToLogin = useCallback(() => {
        clearSession?.();
        navigate('/login', { replace: true });
    }, [clearSession, navigate]);

    const data = useGradebookData({
        searchParams,
        setSearchParams,
        outletContext,
        reloadTick,
        onUnauthorized: logoutToLogin,
    });

    const handleForbidden = useCallback(() => {
        data.setPageError({ kind: 'forbidden' });
    }, [data]);

    const actions = useGradebookActions({
        students: data.students,
        initialValues: data.initialValues,
        setInitialValues: data.setInitialValues,
        activeClassId: data.activeClassId,
        activeSubjectId: data.activeSubjectId,
        selectedSchoolYear: data.selectedSchoolYear,
        selectedTerm: data.selectedTerm,
        onUnauthorized: logoutToLogin,
        onForbidden: handleForbidden,
    });

    useEffect(() => {
        if (!actions.hasUnsavedChanges) return undefined;
        const handleBeforeUnload = (e) => {
            e.preventDefault();
            e.returnValue = '';
        };
        window.addEventListener('beforeunload', handleBeforeUnload);
        return () => window.removeEventListener('beforeunload', handleBeforeUnload);
    }, [actions.hasUnsavedChanges]);

    const applyFilterChangeNow = useCallback(
        (change) => {
            if (change.type === 'class') {
                const target = data.teachingClasses.find((c) => c.classId === change.value);
                const firstSubId = target?.subjects[0]?.subjectId || '';
                setSearchQuery('');
                outletContext.selectClass?.(change.value, firstSubId);
                const next = new URLSearchParams(searchParams);
                next.set('classId', change.value);
                if (firstSubId) next.set('subjectId', firstSubId);
                else next.delete('subjectId');
                setSearchParams(next);
            } else if (change.type === 'subject') {
                outletContext.selectClass?.(data.activeClassId, change.value);
                const next = new URLSearchParams(searchParams);
                next.set('classId', data.activeClassId);
                next.set('subjectId', change.value);
                setSearchParams(next);
            } else if (change.type === 'schoolYear') {
                data.setSelectedSchoolYear(change.value);
            } else if (change.type === 'term') {
                data.setSelectedTerm(change.value);
            }
        },
        [data, outletContext, searchParams, setSearchParams]
    );

    const requestFilterChange = useCallback(
        (type, value) => {
            if (
                (type === 'class' && value === data.activeClassId) ||
                (type === 'subject' && value === data.activeSubjectId) ||
                (type === 'schoolYear' && value === data.selectedSchoolYear) ||
                (type === 'term' && value === data.selectedTerm)
            ) {
                return;
            }
            if (actions.hasUnsavedChanges) {
                setPendingFilterChange({ type, value });
                return;
            }
            applyFilterChangeNow({ type, value });
        },
        [data, actions.hasUnsavedChanges, applyFilterChangeNow]
    );

    const confirmDiscardChanges = useCallback(() => {
        const pending = pendingFilterChange;
        setPendingFilterChange(null);
        actions.resetChanges();
        if (pending) applyFilterChangeNow(pending);
    }, [pendingFilterChange, actions, applyFilterChangeNow]);

    const filteredStudents = useMemo(() => {
        const keyword = searchQuery.trim().toLowerCase();
        if (!keyword) return data.students;
        return data.students.filter(
            (st) =>
                String(st.fullName || '').toLowerCase().includes(keyword) ||
                String(st.studentCode || '').toLowerCase().includes(keyword)
        );
    }, [data.students, searchQuery]);

    return (
        <TeacherGradesView
            userName={user?.fullName || 'Giáo viên'}
            {...data}
            {...actions}
            students={filteredStudents}
            totalStudentsCount={data.students.length}
            searchQuery={searchQuery}
            setSearchQuery={setSearchQuery}
            isUnsavedModalOpen={Boolean(pendingFilterChange)}
            selectClass={(val) => requestFilterChange('class', val)}
            selectSubject={(val) => requestFilterChange('subject', val)}
            selectSchoolYear={(val) => requestFilterChange('schoolYear', val)}
            selectTerm={(val) => requestFilterChange('term', val)}
            confirmDiscardChanges={confirmDiscardChanges}
            cancelDiscardChanges={() => setPendingFilterChange(null)}
            reload={() => setReloadTick((prev) => prev + 1)}
            goHome={() => navigate('/teacher/classes', { replace: true })}
            logoutToLogin={logoutToLogin}
        />
    );
}