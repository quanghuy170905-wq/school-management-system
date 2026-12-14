import { useEffect, useMemo, useRef, useState } from 'react';
import { getClassStudents, getTeacherClasses } from '../../../services/classroomService';
import { getClassGrades } from '../../../services/gradeService';
import { groupAssignmentsByClass } from '../../../utils/assignmentUtils';
import { getValidId } from '../../../utils/id';
import {
    buildInitialGrid,
    extractAvailableYears,
    FALLBACK_SCHOOL_YEARS,
} from './gradebookHelpers';

export function useGradebookData({
    searchParams,
    setSearchParams,
    outletContext,
    reloadTick,
    onUnauthorized,
}) {
    const [localAssignments, setLocalAssignments] = useState([]);
    const [isLoadingClasses, setIsLoadingClasses] = useState(false);

    const [selectedSchoolYear, setSelectedSchoolYear] = useState('');
    const [schoolYearOptions, setSchoolYearOptions] = useState(FALLBACK_SCHOOL_YEARS);
    const [selectedTerm, setSelectedTerm] = useState('HK1');

    const [students, setStudents] = useState([]);
    const [initialValues, setInitialValues] = useState({});
    const [isLoadingGradebook, setIsLoadingGradebook] = useState(true);
    const [pageError, setPageError] = useState(null);

    const yearInitializedKeyRef = useRef('');
    const hasLoadedOnceRef = useRef(false);

    const contextAssignments = Array.isArray(outletContext.assignments)
        ? outletContext.assignments
        : [];
    const rawAssignments =
        contextAssignments.length > 0 ? contextAssignments : localAssignments;

    const teachingClasses = useMemo(
        () => groupAssignmentsByClass(rawAssignments).filter((cls) => cls.subjects.length > 0),
        [rawAssignments]
    );

    const urlClassId = getValidId(searchParams.get('classId'));
    const contextClassId = getValidId(outletContext.selectedClassId);
    const activeClassId =
        (teachingClasses.some((c) => c.classId === urlClassId) && urlClassId) ||
        (teachingClasses.some((c) => c.classId === contextClassId) && contextClassId) ||
        teachingClasses[0]?.classId ||
        '';

    const activeClass = useMemo(
        () => teachingClasses.find((c) => c.classId === activeClassId) || null,
        [teachingClasses, activeClassId]
    );

    const availableSubjects = activeClass?.subjects || [];
    const urlSubjectId = getValidId(searchParams.get('subjectId'));
    const contextSubjectId = getValidId(outletContext.selectedSubjectId);
    const activeSubjectId =
        (availableSubjects.some((s) => s.subjectId === urlSubjectId) && urlSubjectId) ||
        (availableSubjects.some((s) => s.subjectId === contextSubjectId) && contextSubjectId) ||
        availableSubjects[0]?.subjectId ||
        '';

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
                if (err?.name === 'AbortError') return;
                if (err?.status === 401 || err?.code === 'UNAUTHENTICATED') {
                    onUnauthorized?.();
                    return;
                }
                setPageError({
                    kind: err?.status === 403 || err?.code === 'FORBIDDEN' ? 'forbidden' : 'network',
                });
                setIsLoadingGradebook(false);
            })
            .finally(() => {
                if (!controller.signal.aborted) setIsLoadingClasses(false);
            });

        return () => controller.abort();
    }, [contextAssignments.length, reloadTick]);

    useEffect(() => {
        if (!activeClassId || !activeSubjectId) return;

        const currentUrlClass = getValidId(searchParams.get('classId'));
        const currentUrlSubject = getValidId(searchParams.get('subjectId'));

        if (currentUrlClass !== activeClassId || currentUrlSubject !== activeSubjectId) {
            const nextParams = new URLSearchParams(searchParams);
            nextParams.set('classId', activeClassId);
            nextParams.set('subjectId', activeSubjectId);
            setSearchParams(nextParams, { replace: true });
            outletContext.selectClass?.(activeClassId, activeSubjectId);
        }
    }, [activeClassId, activeSubjectId]);

    useEffect(() => {
        if (isLoadingClasses) return undefined;

        if (!activeClassId || !activeSubjectId) {
            setStudents([]);
            setInitialValues({});
            setIsLoadingGradebook(false);
            return undefined;
        }

        const controller = new AbortController();
        const pairKey = `${activeClassId}:${activeSubjectId}`;
        const needDetectYear = yearInitializedKeyRef.current !== pairKey || !selectedSchoolYear;

        setIsLoadingGradebook(true);
        setPageError(null);

        async function load() {
            try {
                let effectiveYear = selectedSchoolYear;

                if (needDetectYear) {
                    const allGradesRes = await getClassGrades(
                        activeClassId,
                        { subjectId: activeSubjectId },
                        { signal: controller.signal }
                    );
                    const detectedYears = extractAvailableYears(allGradesRes?.items || []);
                    setSchoolYearOptions(detectedYears);
                    effectiveYear = detectedYears[0];
                    yearInitializedKeyRef.current = pairKey;
                    setSelectedSchoolYear(effectiveYear);
                }

                const [studentsRes, gradesRes] = await Promise.all([
                    getClassStudents(activeClassId, { signal: controller.signal }),
                    getClassGrades(
                        activeClassId,
                        { subjectId: activeSubjectId, schoolYear: effectiveYear, term: selectedTerm },
                        { signal: controller.signal }
                    ),
                ]);

                const roster = Array.isArray(studentsRes?.items) ? studentsRes.items : [];
                const sortedRoster = [...roster].sort((a, b) =>
                    String(a.fullName || '').localeCompare(String(b.fullName || ''), 'vi')
                );
                const grid = buildInitialGrid(
                    sortedRoster,
                    Array.isArray(gradesRes?.items) ? gradesRes.items : [],
                    effectiveYear,
                    selectedTerm
                );

                setStudents(sortedRoster);
                setInitialValues(grid);
            } catch (err) {
                if (err?.name === 'AbortError') return;
                const status = err?.status;
                const code = err?.code;

                if (status === 401 || code === 'UNAUTHENTICATED') {
                    onUnauthorized?.();
                    return;
                }
                if (status === 403 || code === 'FORBIDDEN') {
                    setPageError({ kind: 'forbidden' });
                    return;
                }
                if (status === 404 || code === 'NOT_FOUND') {
                    setPageError({
                        kind: 'not_found',
                        message: 'Không tìm thấy sổ điểm hoặc endpoint chưa sẵn sàng trên máy chủ.',
                    });
                    return;
                }
                setPageError({ kind: 'network' });
            } finally {
                if (!controller.signal.aborted) {
                    hasLoadedOnceRef.current = true;
                    setIsLoadingGradebook(false);
                }
            }
        }

        load();
        return () => controller.abort();
    }, [activeClassId, activeSubjectId, selectedSchoolYear, selectedTerm, isLoadingClasses, reloadTick]);

    return {
        teachingClasses,
        availableSubjects,
        schoolYearOptions,
        activeClassId,
        activeSubjectId,
        selectedSchoolYear,
        setSelectedSchoolYear,
        selectedTerm,
        setSelectedTerm,
        students,
        initialValues,
        setInitialValues,
        isInitialLoading: isLoadingClasses || (!hasLoadedOnceRef.current && isLoadingGradebook),
        isRefetching: hasLoadedOnceRef.current && isLoadingGradebook,
        pageError,
        setPageError,
    };
}