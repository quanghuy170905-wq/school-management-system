package vn.actvn.school_management_system.student;

import java.time.Clock;
import java.time.LocalDate;
import java.time.format.DateTimeParseException;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.regex.Pattern;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import vn.actvn.school_management_system.audit.AuditAction;
import vn.actvn.school_management_system.audit.AuditService;
import vn.actvn.school_management_system.common.exception.AppException;
import vn.actvn.school_management_system.common.exception.ErrorCode;
import vn.actvn.school_management_system.common.util.ApiParameters;
import vn.actvn.school_management_system.common.util.SqlErrors;
import vn.actvn.school_management_system.common.util.Times;
import vn.actvn.school_management_system.student.AdminStudentRepository.ParentStudentItem;
import vn.actvn.school_management_system.student.AdminStudentRepository.StudentItem;

@Service
public class AdminStudentService {
    private static final Set<String> RELATIONSHIPS = Set.of("PARENT", "GUARDIAN");
    private static final Pattern FULL_NAME_PATTERN = Pattern.compile("^[\\p{L}\\s-]+$");

    private final AdminStudentRepository repository;
    private final AuditService auditService;
    private final Clock clock;

    public AdminStudentService(AdminStudentRepository repository, AuditService auditService, Clock clock) {
        this.repository = repository;
        this.auditService = auditService;
        this.clock = clock;
    }

    public record CreateStudentRequest(String studentCode, String fullName, String dateOfBirth, String classId) {}
    public record UpdateStudentRequest(String fullName, String dateOfBirth, String classId) {}
    public record CreateParentStudentRequest(String parentId, String studentId, String relationship) {}

    public List<StudentItem> getStudents(String rawClassId, String search) {
        Long classId = ApiParameters.optionalId(rawClassId);
        return repository.findAllStudents(classId, search);
    }

    public StudentItem createStudent(CreateStudentRequest req) {
        if (req == null) throw AppException.validation("Dữ liệu không hợp lệ.");

        String code = validateStudentCode(req.studentCode());
        String fullName = validateFullName(req.fullName());
        String dob = validateDateOfBirth(req.dateOfBirth());
        long classId = validateClassId(req.classId());

        try {
            long id = repository.insertStudent(code, fullName, dob, classId);
            return new StudentItem(String.valueOf(id), code, fullName, dob, String.valueOf(classId));
        } catch (DataIntegrityViolationException ex) {
            if (SqlErrors.isUnique(ex)) {
                throw new AppException(ErrorCode.CONFLICT, "Mã học sinh đã tồn tại.");
            }
            throw ex;
        }
    }

    public StudentItem updateStudent(String rawId, UpdateStudentRequest req) {
        long id = ApiParameters.id(rawId);
        if (req == null) throw AppException.validation("Dữ liệu không hợp lệ.");

        if (req.fullName() == null && req.dateOfBirth() == null && req.classId() == null) {
            throw AppException.validation("Không có trường dữ liệu cần cập nhật.");
        }

        String fullName = req.fullName() != null ? validateFullName(req.fullName()) : null;
        String dob = req.dateOfBirth() != null ? validateDateOfBirth(req.dateOfBirth()) : null;
        Long classId = req.classId() != null ? validateClassId(req.classId()) : null;

        int updated = repository.patchStudent(id, fullName, dob, classId);
        if (updated == 0) throw AppException.notFound();

        return repository.findStudentById(id).orElseThrow(AppException::notFound);
    }

    public List<ParentStudentItem> getParentStudents(String rawParentId, String rawStudentId) {
        Long parentId = ApiParameters.optionalId(rawParentId);
        Long studentId = ApiParameters.optionalId(rawStudentId);
        return repository.findLinks(parentId, studentId);
    }

    @Transactional
    public ParentStudentItem createParentStudent(long actorUserId, CreateParentStudentRequest req) {
        if (req == null) throw AppException.validation("Dữ liệu không hợp lệ.");

        long parentId = ApiParameters.id(req.parentId());
        long studentId = ApiParameters.id(req.studentId());
        if (req.relationship() == null || !RELATIONSHIPS.contains(req.relationship())) {
            throw AppException.validation("Quan hệ phụ huynh không hợp lệ.");
        }

        if (!repository.existsParentById(parentId)) {
            throw AppException.validation("Tài khoản phụ huynh không hợp lệ.");
        }
        if (!repository.existsStudentById(studentId)) {
            throw AppException.validation("Học sinh không hợp lệ.");
        }

        try {
            repository.insertLink(parentId, studentId, req.relationship());
        } catch (DataIntegrityViolationException ex) {
            if (SqlErrors.isUnique(ex)) {
                throw new AppException(ErrorCode.CONFLICT, "Học sinh đã có phụ huynh liên kết.");
            }
            throw ex;
        }

        String entityId = parentId + ":" + studentId;
        Map<String, Object> newValue = Map.of(
                "parentId", String.valueOf(parentId),
                "studentId", String.valueOf(studentId),
                "relationship", req.relationship()
        );
        auditService.record(actorUserId, studentId, AuditAction.CREATE, "parent_students", entityId, null, newValue);

        return new ParentStudentItem(String.valueOf(parentId), String.valueOf(studentId), req.relationship());
    }

    @Transactional
    public void deleteParentStudent(long actorUserId, String rawParentId, String rawStudentId) {
        long parentId = ApiParameters.id(rawParentId);
        long studentId = ApiParameters.id(rawStudentId);

        ParentStudentItem existing = repository.findLink(parentId, studentId)
                .orElseThrow(AppException::notFound);

        try {
            int deleted = repository.deleteLink(parentId, studentId);
            if (deleted == 0) throw AppException.notFound();
        } catch (DataIntegrityViolationException ex) {
            if (SqlErrors.isForeignKey(ex)) {
                throw new AppException(ErrorCode.CONFLICT, "Không thể xóa vì đang được sử dụng.");
            }
            throw ex;
        }

        String entityId = parentId + ":" + studentId;
        Map<String, Object> oldValue = Map.of(
                "parentId", existing.parentId(),
                "studentId", existing.studentId(),
                "relationship", existing.relationship()
        );
        auditService.record(actorUserId, studentId, AuditAction.DELETE, "parent_students", entityId, oldValue, null);
    }

    private String validateStudentCode(String raw) {
        if (raw == null || raw.trim().isEmpty() || raw.trim().length() > 30) {
            throw AppException.validation("Mã học sinh không hợp lệ.");
        }
        return raw.trim();
    }

    private String validateFullName(String raw) {
        if (raw == null) throw AppException.validation("Họ và tên không được để trống.");
        String trimmed = raw.trim();
        if (trimmed.length() < 5 || trimmed.length() > 50 || !FULL_NAME_PATTERN.matcher(trimmed).matches()) {
            throw AppException.validation("Họ và tên phải từ 5 đến 50 ký tự hợp lệ.");
        }
        return trimmed;
    }

    private String validateDateOfBirth(String raw) {
        if (raw == null || raw.isBlank()) throw AppException.validation("Ngày sinh không được để trống.");
        try {
            LocalDate dob = LocalDate.parse(raw.trim());
            if (dob.isAfter(Times.today(clock))) {
                throw AppException.validation("Ngày sinh không được lớn hơn ngày hiện tại.");
            }
            return dob.toString();
        } catch (DateTimeParseException ex) {
            throw AppException.validation("Ngày sinh không đúng định dạng YYYY-MM-DD.");
        }
    }

    private long validateClassId(String rawClassId) {
        long classId = ApiParameters.id(rawClassId);
        if (!repository.existsClassById(classId)) {
            throw AppException.validation("Lớp học không hợp lệ.");
        }
        return classId;
    }
}