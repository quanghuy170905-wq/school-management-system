package vn.actvn.school_management_system.common.util;

import java.util.Set;
import vn.actvn.school_management_system.common.exception.AppException;

/**
 * Bộ kiểm tra path/query dùng chung cho các API dữ liệu học tập.
 *
 * <p><b>Cách dùng:</b>
 * <pre>{@code
 * long studentId = ApiParameters.id(rawStudentId);
 * String term = ApiParameters.term(rawTerm);
 * }</pre>
 *
 * <p><b>Ghi chú:</b>
 * <ul>
 *   <li>Chỉ {@code null} mang nghĩa bỏ bộ lọc; chuỗi rỗng hoặc có khoảng trắng bị từ chối.</li>
 *   <li>ID là số nguyên dương trong miền {@code long}, tương ứng SQLite INTEGER.</li>
 *   <li>Lỗi được chuyển thành {@link AppException} với mã {@code VALIDATION_ERROR}.</li>
 * </ul>
 */
public final class ApiParameters {
    /** Không tạo instance vì mọi phương thức đều là static. */
    private ApiParameters() {}

    /**
     * Parse ID bắt buộc mà không chấp nhận dấu, khoảng trắng hoặc số vượt miền.
     *
     * @param value ID dạng chuỗi chỉ gồm chữ số
     * @return ID lớn hơn 0
     * @throws AppException nếu giá trị null, sai định dạng, không dương hoặc vượt miền long
     */
    public static long id(String value) {
        if (value == null || !value.matches("[0-9]+")) throw invalid();
        try {
            long id = Long.parseLong(value);
            if (id <= 0) throw invalid();
            return id;
        } catch (NumberFormatException ex) {
            throw invalid();
        }
    }

    /**
     * Parse ID tùy chọn với cùng quy tắc như {@link #id(String)}.
     *
     * @param value ID dạng string, hoặc {@code null} khi không gửi query
     * @return ID hợp lệ, hoặc {@code null} để không lọc
     * @throws AppException nếu giá trị được gửi nhưng không phải ID hợp lệ
     */
    public static Long optionalId(String value) {
        return value == null ? null : id(value);
    }

    /**
     * Kiểm tra định dạng bộ lọc năm học; không kiểm tra khoảng cách giữa hai năm.
     *
     * @param value năm học dạng {@code YYYY-YYYY}, hoặc {@code null}
     * @return nguyên giá trị hợp lệ, gồm cả {@code null}
     * @throws AppException nếu giá trị khác null nhưng sai định dạng
     */
    public static String schoolYear(String value) {
        if (value != null && !value.matches("[0-9]{4}-[0-9]{4}")) throw invalid();
        return value;
    }

    /**
     * Kiểm tra bộ lọc học kỳ.
     *
     * @param value {@code HK1}, {@code HK2}, hoặc {@code null}
     * @return nguyên giá trị hợp lệ, gồm cả {@code null}
     * @throws AppException nếu giá trị khác null và không thuộc tập học kỳ cho phép
     */
    public static String term(String value) {
        return oneOf(value, Set.of("HK1", "HK2"));
    }

    /**
     * Kiểm tra bộ lọc loại điểm.
     *
     * @param value {@code TX1}, {@code TX2}, {@code GK}, {@code CK}, hoặc {@code null}
     * @return nguyên giá trị hợp lệ, gồm cả {@code null}
     * @throws AppException nếu giá trị khác null và không thuộc tập loại điểm cho phép
     */
    public static String scoreType(String value) {
        return oneOf(value, Set.of("TX1", "TX2", "GK", "CK"));
    }

    /**
     * Kiểm tra một giá trị tùy chọn theo allowlist có phân biệt chữ hoa/thường.
     *
     * @param value giá trị cần kiểm tra, có thể null
     * @param allowed các giá trị được chấp nhận khi value khác null
     * @return nguyên giá trị hợp lệ
     * @throws AppException nếu giá trị khác null nhưng ngoài allowlist
     */
    private static String oneOf(String value, Set<String> allowed) {
        if (value != null && !allowed.contains(value)) throw invalid();
        return value;
    }

    /**
     * Tạo lỗi tham số dùng chung, không đưa input hoặc chi tiết parse vào response.
     *
     * @return lỗi {@code VALIDATION_ERROR} với thông báo cố định
     */
    private static AppException invalid() {
        return AppException.validation("Tham số không hợp lệ.");
    }
}
