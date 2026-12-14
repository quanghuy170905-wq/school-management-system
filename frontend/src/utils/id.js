/**
 * Biểu thức kiểm tra chuỗi chỉ gồm các chữ số thập phân `0-9`.
 *
 * @type {RegExp}
 */
const DIGITS_ONLY_REGEX = /^\d+$/;

/**
 * Giá trị lớn nhất của kiểu `Long` có dấu 64-bit bên Java backend.
 *
 * @type {bigint}
 */
const MAX_JAVA_LONG = 9223372036854775807n;

/**
 * Kết quả chuẩn hóa một ID số nguyên dương từ input hoặc prop.
 *
 * @typedef {object} NormalizedPositiveIdResult
 * @property {string} value Chuỗi ID đã bỏ khoảng trắng và số `0` thừa ở đầu (ví dụ `'02'` -> `'2'`), hoặc `''` nếu không hợp lệ.
 * @property {boolean} isEmpty `true` nếu đầu vào rỗng sau khi trim.
 * @property {boolean} isValid `true` nếu đầu vào là số nguyên dương hợp lệ trong phạm vi `Long` của backend.
 */

/**
 * Chuẩn hóa và kiểm tra chuỗi ID số nguyên dương (`classId`, `studentId`, ...).
 * Tự động bỏ số `0` vô nghĩa ở đầu (ví dụ `' 02 '` -> `'2'`), đồng thời loại bỏ `'0'`, `'00'`,
 * số âm, ký tự không phải số hoặc số vượt giới hạn `Long.MAX_VALUE`.
 *
 * @param {string | number | null | undefined} rawValue Giá trị ID thô từ input hoặc prop.
 * @returns {NormalizedPositiveIdResult} Kết quả chuẩn hóa và trạng thái hợp lệ.
 */
export function normalizePositiveIntegerId(rawValue) {
  if (rawValue === null || rawValue === undefined) {
    return { value: '', isEmpty: true, isValid: false };
  }

  const trimmed = String(rawValue).trim();
  if (trimmed === '') {
    return { value: '', isEmpty: true, isValid: false };
  }

  if (!DIGITS_ONLY_REGEX.test(trimmed)) {
    return { value: '', isEmpty: false, isValid: false };
  }

  const canonical = trimmed.replace(/^0+/, '');
  if (canonical === '') {
    return { value: '', isEmpty: false, isValid: false };
  }

  if (canonical.length > 19 || BigInt(canonical) > MAX_JAVA_LONG) {
    return { value: '', isEmpty: false, isValid: false };
  }

  return { value: canonical, isEmpty: false, isValid: true };
}

export function getValidId(raw) {
  const res = normalizePositiveIntegerId(raw); // đổi tên theo tên hàm gốc trong ids.js của bạn
  return res.isValid && !res.isEmpty ? res.value : '';
}