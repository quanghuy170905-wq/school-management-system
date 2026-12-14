import { api } from './apiClient';

// Lấy danh sách phân công giảng dạy (hỗ trợ lọc theo classId, teacherId)
export function getAdminTeachingAssignments({ classId = '', teacherId = '' } = {}, { signal } = {}) {
    const query = new URLSearchParams();
    if (classId !== '' && classId != null) {
        query.set('classId', String(classId));
    }
    if (teacherId !== '' && teacherId != null) {
        query.set('teacherId', String(teacherId));
    }

    const qs = query.toString();
    return api.get(`/admin/teaching-assignments${qs ? `?${qs}` : ''}`, { signal });
}

// Tạo phân công giảng dạy mới
export function createTeachingAssignment(payload, { signal } = {}) {
    return api.post('/admin/teaching-assignments', payload, { signal });
}

// Xóa phân công giảng dạy theo bộ khóa (teacherId, classId, subjectId)
export function deleteTeachingAssignment(teacherId, classId, subjectId, { signal } = {}) {
    return api.delete(
        `/admin/teaching-assignments/${encodeURIComponent(teacherId)}/${encodeURIComponent(classId)}/${encodeURIComponent(subjectId)}`,
        { signal }
    );
}