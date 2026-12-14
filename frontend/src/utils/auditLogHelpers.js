/**
 * Phân tích an toàn chuỗi JSON sang đối tượng nếu đầu vào là chuỗi.
 *
 * @param {unknown} raw Dữ liệu thô từ API (`details` hoặc `metadata`).
 * @returns {unknown} Đối tượng đã parse hoặc giá trị gốc.
 */
export function parseJsonIfString(raw) {
    if (typeof raw !== 'string') {
        return raw;
    }

    const trimmed = raw.trim();
    if (!trimmed) {
        return null;
    }

    try {
        return JSON.parse(trimmed);
    } catch {
        return trimmed;
    }
}

/**
 * Chuyển đổi một đối tượng giá trị thành danh sách dòng `key: value` để hiển thị diff.
 *
 * @param {unknown} value Dữ liệu cũ hoặc mới.
 * @returns {string[]} Mảng các dòng hiển thị.
 */
export function toDiffLines(value) {
    const parsed = parseJsonIfString(value);
    if (parsed == null || parsed === '') {
        return [];
    }

    if (typeof parsed === 'object' && !Array.isArray(parsed)) {
        return Object.entries(parsed).map(([key, val]) => `${key}: ${JSON.stringify(val)}`);
    }

    return [typeof parsed === 'string' ? parsed : JSON.stringify(parsed, null, 2)];
}

/**
 * Tách dữ liệu `oldValue` và `newValue` từ bản ghi nhật ký kiểm toán.
 *
 * @param {Record<string, any> | null | undefined} log Bản ghi nhật ký đang xem chi tiết.
 * @returns {{ oldLines: string[], newLines: string[] }} Các dòng giá trị trước và sau thay đổi.
 */
export function extractAuditDiff(log) {
    if (!log) {
        return { oldLines: [], newLines: [] };
    }

    const detailsObj = parseJsonIfString(log.details ?? log.metadata);
    const hasNestedDiff =
        detailsObj &&
        typeof detailsObj === 'object' &&
        !Array.isArray(detailsObj) &&
        ('oldValue' in detailsObj ||
            'newValue' in detailsObj ||
            'before' in detailsObj ||
            'after' in detailsObj);

    const rawOld =
        log.oldValue ??
        log.before ??
        (hasNestedDiff ? detailsObj.oldValue ?? detailsObj.before : null);

    const rawNew =
        log.newValue ??
        log.after ??
        (hasNestedDiff ? detailsObj.newValue ?? detailsObj.after : detailsObj);

    return {
        oldLines: toDiffLines(rawOld),
        newLines: toDiffLines(rawNew),
    };
}

/**
 * Chuẩn hóa thông tin hiển thị của người thực hiện thao tác trên bản ghi nhật ký.
 *
 * @param {Record<string, any> | null | undefined} log Bản ghi nhật ký kiểm toán.
 * @returns {{ primary: string, secondary: string }} Tên chính và nhãn phụ (username/vai trò).
 */
export function getAuditActorDisplay(log) {
    if (!log) {
        return { primary: '', secondary: '' };
    }

    const primary =
        log.actorName ||
        log.actorUsername ||
        (log.actorUserId != null ? `User #${log.actorUserId}` : 'Hệ thống');

    const secondary =
        log.actorName && log.actorUsername ? `@${log.actorUsername}` : log.actorRole || '';

    return { primary, secondary };
}