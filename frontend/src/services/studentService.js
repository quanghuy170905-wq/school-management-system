import { api } from './apiClient';

/**
 * Lấy danh sách hồ sơ học sinh cho màn hình quản trị (`A-04`).
 */
export function getAdminStudents({ classId = '', search = '' } = {}, { signal } = {}) {
    const query = new URLSearchParams();
    if (classId !== '' && classId != null) {
        query.set('classId', String(classId));
    }
    const trimmedSearch = search.trim();
    if (trimmedSearch) {
        query.set('search', trimmedSearch);
    }

    const qs = query.toString();
    return api.get(`/admin/students${qs ? `?${qs}` : ''}`, { signal });
}

/**
 * Tạo hồ sơ học sinh mới (`POST /api/admin/students`).
 */
export function createStudent(payload, { signal } = {}) {
    return api.post('/admin/students', payload, { signal });
}

/**
 * Cập nhật thông tin hồ sơ học sinh (`PATCH /api/admin/students/:id`).
 * Lưu ý: Không cho phép cập nhật `studentCode`.
 */
export function updateStudent(id, payload, { signal } = {}) {
    return api.patch(`/admin/students/${encodeURIComponent(id)}`, payload, { signal });
}