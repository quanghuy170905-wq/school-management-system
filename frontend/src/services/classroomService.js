import { api } from './api';

export async function getTeacherClasses({ signal } = {}) {
    const data = await api.get('/teacher/classes', {
        signal,
    });

    return {
        items: Array.isArray(data?.items) ? data.items : [],
    };
}

export async function getClassStudents(classId, { signal } = {}) {
    const data = await api.get(`/classes/${encodeURIComponent(classId)}/students`, {
        signal,
    });

    return {
        items: Array.isArray(data?.items) ? data.items : [],
    };
}

/**
 * Lấy danh sách lớp học cho màn hình quản trị (`A-03`).
 */
export function getAdminClasses({ search = '' } = {}, { signal } = {}) {
    const query = new URLSearchParams();
    const trimmed = search.trim();
    if (trimmed) {
        query.set('search', trimmed);
    }

    const qs = query.toString();
    return api.get(`/admin/classes${qs ? `?${qs}` : ''}`, { signal });
}

/**
 * Tạo lớp học mới (`POST /api/admin/classes`).
 */
export function createClass(payload, { signal } = {}) {
    return api.post('/admin/classes', payload, { signal });
}

/**
 * Cập nhật thông tin lớp học (`PATCH /api/admin/classes/:id`).
 */
export function updateClass(id, payload, { signal } = {}) {
    return api.patch(`/admin/classes/${encodeURIComponent(id)}`, payload, { signal });
}