import { api } from './apiClient';

/**
 * Lấy danh sách liên kết phụ huynh – học sinh cho màn hình quản trị (`A-05`).
 *
 * @param {{ parentId?: string | number, studentId?: string | number }} [params] Bộ lọc theo ID phụ huynh hoặc ID học sinh.
 * @param {{ signal?: AbortSignal }} [options] Tùy chọn hủy request.
 * @returns {Promise<{ items: Array<object> }>} Danh sách liên kết phụ huynh – học sinh.
 */
export function getAdminParentStudents({ parentId = '', studentId = '' } = {}, { signal } = {}) {
    const query = new URLSearchParams();
    if (parentId !== '' && parentId != null) {
        query.set('parentId', String(parentId));
    }
    if (studentId !== '' && studentId != null) {
        query.set('studentId', String(studentId));
    }

    const qs = query.toString();
    return api.get(`/admin/parent-students${qs ? `?${qs}` : ''}`, { signal });
}

/**
 * Tạo liên kết phụ huynh – học sinh mới (`POST /api/admin/parent-students`).
 *
 * @param {{
 *   parentId: string | number,
 *   studentId: string | number
 * }} payload ID tài khoản phụ huynh và ID học sinh cần liên kết.
 * @param {{ signal?: AbortSignal }} [options] Tùy chọn hủy request.
 * @returns {Promise<object>} Bản ghi liên kết vừa tạo.
 */
export function createParentStudentLink(payload, { signal } = {}) {
    return api.post('/admin/parent-students', payload, { signal });
}

/**
 * Gỡ liên kết giữa phụ huynh và học sinh (`DELETE /api/admin/parent-students/:parentId/:studentId`).
 *
 * @param {string | number} parentId ID tài khoản phụ huynh.
 * @param {string | number} studentId ID hồ sơ học sinh.
 * @param {{ signal?: AbortSignal }} [options] Tùy chọn hủy request.
 * @returns {Promise<object>} Kết quả xóa liên kết.
 */
export function deleteParentStudentLink(parentId, studentId, { signal } = {}) {
    return api.delete(
        `/admin/parent-students/${encodeURIComponent(parentId)}/${encodeURIComponent(studentId)}`,
        { signal }
    );
}