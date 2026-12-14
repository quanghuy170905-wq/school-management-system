import { api } from './api';

export async function getClassGrades(
    classId,
    { subjectId, term, schoolYear, scoreType } = {},
    { signal } = {}
) {
    const params = {};

    if (subjectId != null && String(subjectId).trim() !== '') {
        params.subjectId = String(subjectId).trim();
    }
    if (term) {
        params.term = term;
    }
    if (schoolYear) {
        params.schoolYear = schoolYear.trim();
    }
    if (scoreType) {
        params.scoreType = scoreType;
    }

    const data = await api.get(`/classes/${encodeURIComponent(classId)}/grades`, {
        params,
        signal,
    });

    return {
        classId: data?.classId ?? String(classId),
        subjectId: data?.subjectId ?? String(subjectId ?? ''),
        items: Array.isArray(data?.items) ? data.items : [],
    };
}

export async function upsertGrade(
    { classId, subjectId, studentId, scoreType, term, schoolYear, score },
    { signal } = {}
) {
    const data = await api.put(
        '/grades',
        {
            classId: String(classId),
            subjectId: String(subjectId),
            studentId: String(studentId),
            scoreType,
            term,
            schoolYear: String(schoolYear).trim(),
            score: Number(score),
        },
        { signal }
    );

    return {
        grade: data?.grade ?? null,
    };
}