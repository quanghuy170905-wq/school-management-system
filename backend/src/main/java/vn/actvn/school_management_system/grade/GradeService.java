package vn.actvn.school_management_system.grade;

import java.time.Clock;
import java.time.Instant;
import java.time.temporal.ChronoUnit;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import vn.actvn.school_management_system.audit.AuditAction;
import vn.actvn.school_management_system.audit.AuditService;
import vn.actvn.school_management_system.common.exception.AppException;
import vn.actvn.school_management_system.common.util.ApiParameters;
import vn.actvn.school_management_system.grade.GradeViews.*;

/**
 * Tầng nghiệp vụ tra cứu và ghi điểm theo phân công lớp/môn của giáo viên.
 *
 * <p><b>Cách dùng:</b>
 * <pre>{@code
 * var grades = gradeService.list(principal.id(), "1", "1", "2024-2025", "HK1", null);
 * var saved = gradeService.save(principal.id(), validatedBody);
 * }</pre>
 *
 * <p><b>Ghi chú:</b>
 * <ul>
 *   <li>Controller kiểm tra role và Bean Validation của body trước khi gọi service.</li>
 *   <li>Repository ràng buộc phân công và lớp của học sinh ngay trong SQL.</li>
 *   <li>Ghi điểm và gọi {@link AuditService#record} trong cùng transaction;</li>
 *   <li>Transaction của một PUT chỉ bao trùm một ô điểm, không phải cả bảng.</li>
 * </ul>
 */
@Service
public class GradeService {
    /** Repository đọc snapshot và upsert điểm trong phạm vi phân công. */
    private final GradeRepository repository;
    /** Service ghi nhật ký kiểm toán trong transaction hiện hành. */
    private final AuditService audit;
    /** Đồng hồ dùng tạo thời điểm cập nhật ISO 8601 UTC, độ chính xác giây. */
    private final Clock clock;

    /**
     * Khởi tạo service điểm với repository, audit và đồng hồ dùng chung.
     *
     * @param repository repository truy cập bảng grades
     * @param audit service ghi audit log
     * @param clock đồng hồ hệ thống do Spring inject
     */
    public GradeService(GradeRepository repository, AuditService audit, Clock clock) {
        this.repository = repository;
        this.audit = audit;
        this.clock = clock;
    }

    /**
     * Validate path/query rồi lấy bảng điểm của cặp lớp/môn được phân công.
     *
     * @param teacherId ID giáo viên lấy từ session
     * @param classId ID lớp dạng chuỗi số nguyên dương
     * @param subjectId ID môn bắt buộc, dạng chuỗi số nguyên dương
     * @param schoolYear năm học YYYY-YYYY, hoặc null để không lọc
     * @param term HK1/HK2, hoặc null để không lọc
     * @param scoreType TX1/TX2/GK/CK, hoặc null để không lọc
     * @return học sinh trong lớp kèm các điểm phù hợp; giữ học sinh chưa có điểm
     * @throws AppException với mã {@code VALIDATION_ERROR} nếu tham số sai,
     *         {@code NOT_FOUND} nếu thiếu phân công lớp/môn
     */
    public ClassGrades list(long teacherId, String classId, String subjectId, String schoolYear,
                            String term, String scoreType) {
        return repository.findByClass(teacherId, ApiParameters.id(classId), ApiParameters.id(subjectId),
                ApiParameters.schoolYear(schoolYear), ApiParameters.term(term), ApiParameters.scoreType(scoreType));
    }

    /**
     * Tạo hoặc cập nhật một ô điểm cùng lịch sử thay đổi trong một transaction.
     *
     * <p><b>Ghi chú:</b>
     * <ul>
     *   <li>Body phải được Bean Validation trước khi gọi; service parse lại các ID.</li>
     *   <li>Đọc snapshot cũ, upsert có ràng buộc quyền, đọc snapshot mới rồi ghi audit.</li>
     *   <li>Audit là CREATE khi chưa có điểm, UPDATE khi đã có điểm; không nhận action từ client.</li>
     *   <li>Lỗi runtime khi ghi điểm hoặc audit làm rollback toàn bộ thay đổi của ô.</li>
     *   <li>Gọi qua bean Spring để annotation {@link Transactional} có hiệu lực.</li>
     * </ul>
     *
     * @param teacherId ID giáo viên lấy từ session, dùng làm updated_by và actor của audit
     * @param body dữ liệu một ô điểm đã qua Bean Validation
     * @return snapshot điểm sau khi lưu trong transaction hiện hành
     * @throws AppException nếu ID sai, học sinh không thuộc lớp hoặc thiếu phân công lớp/môn
     * @throws org.springframework.dao.DataAccessException nếu ghi điểm/audit thất bại
     */
    @Transactional
    public Grade save(long teacherId, PutGradeRequest body) {
        long classId = ApiParameters.id(body.classId());
        long subjectId = ApiParameters.id(body.subjectId());
        long studentId = ApiParameters.id(body.studentId());
        var old = repository.findCurrent(teacherId, classId, subjectId, studentId,
                body.schoolYear(), body.term(), body.scoreType());
        String now = Instant.now(clock).truncatedTo(ChronoUnit.SECONDS).toString();
        repository.upsert(teacherId, classId, subjectId, studentId, body.schoolYear(), body.term(),
                body.scoreType(), body.score(), now);
        var saved = repository.findCurrent(teacherId, classId, subjectId, studentId,
                body.schoolYear(), body.term(), body.scoreType()).orElseThrow(AppException::notFound);
        audit.record(teacherId, studentId, old.isPresent() ? AuditAction.UPDATE : AuditAction.CREATE,
                "grades", saved.id(), old.orElse(null), saved);
        return saved;
    }
}
