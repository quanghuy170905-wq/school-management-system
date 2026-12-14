package vn.actvn.school_management_system.assignment;

import java.util.List;
import java.util.Map;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import vn.actvn.school_management_system.assignment.AdminAssignmentRepository.AssignmentItem;
import vn.actvn.school_management_system.assignment.AdminAssignmentRepository.AssignmentRow;
import vn.actvn.school_management_system.audit.AuditAction;
import vn.actvn.school_management_system.audit.AuditService;
import vn.actvn.school_management_system.common.exception.AppException;
import vn.actvn.school_management_system.common.exception.ErrorCode;
import vn.actvn.school_management_system.common.util.ApiParameters;
import vn.actvn.school_management_system.common.util.SqlErrors;

@Service
public class AdminAssignmentService {
    private final AdminAssignmentRepository repository;
    private final AuditService auditService;

    public AdminAssignmentService(AdminAssignmentRepository repository, AuditService auditService) {
        this.repository = repository;
        this.auditService = auditService;
    }

    public record CreateAssignmentRequest(String teacherId, String classId, String subjectId) {}

    public List<AssignmentItem> getAssignments(String rawClassId, String rawTeacherId) {
        Long classId = ApiParameters.optionalId(rawClassId);
        Long teacherId = ApiParameters.optionalId(rawTeacherId);
        return repository.findAll(classId, teacherId);
    }

    @Transactional
    public AssignmentItem createAssignment(long actorUserId, CreateAssignmentRequest req) {
        if (req == null) throw AppException.validation("Dữ liệu không hợp lệ.");

        long teacherId = ApiParameters.id(req.teacherId());
        long classId = ApiParameters.id(req.classId());
        long subjectId = ApiParameters.id(req.subjectId());

        if (!repository.existsTeacherById(teacherId)) {
            throw AppException.validation("Giáo viên không hợp lệ.");
        }
        if (!repository.existsClassById(classId)) {
            throw AppException.validation("Lớp học không hợp lệ.");
        }
        if (!repository.existsSubjectById(subjectId)) {
            throw AppException.validation("Môn học không hợp lệ.");
        }

        long id;
        try {
            id = repository.insert(teacherId, classId, subjectId);
        } catch (DataIntegrityViolationException ex) {
            if (SqlErrors.isUnique(ex)) {
                throw new AppException(ErrorCode.CONFLICT, "Lớp và môn học này đã có giáo viên phụ trách.");
            }
            throw ex;
        }

        Map<String, Object> newValue = Map.of(
                "teacherId", String.valueOf(teacherId),
                "classId", String.valueOf(classId),
                "subjectId", String.valueOf(subjectId)
        );
        auditService.record(actorUserId, null, AuditAction.CREATE, "teaching_assignments", String.valueOf(id), null, newValue);

        return new AssignmentItem(String.valueOf(teacherId), String.valueOf(classId), String.valueOf(subjectId));
    }

    @Transactional
    public void deleteAssignment(long actorUserId, String rawTeacherId, String rawClassId, String rawSubjectId) {
        long teacherId = ApiParameters.id(rawTeacherId);
        long classId = ApiParameters.id(rawClassId);
        long subjectId = ApiParameters.id(rawSubjectId);

        AssignmentRow existing = repository.findOne(teacherId, classId, subjectId)
                .orElseThrow(AppException::notFound);

        try {
            int deleted = repository.deleteById(existing.id());
            if (deleted == 0) throw AppException.notFound();
        } catch (DataIntegrityViolationException ex) {
            if (SqlErrors.isForeignKey(ex)) {
                throw new AppException(ErrorCode.CONFLICT, "Không thể xóa vì đang được sử dụng.");
            }
            throw ex;
        }

        Map<String, Object> oldValue = Map.of(
                "teacherId", existing.teacherId(),
                "classId", existing.classId(),
                "subjectId", existing.subjectId()
        );
        auditService.record(
                actorUserId,
                null,
                AuditAction.DELETE,
                "teaching_assignments",
                String.valueOf(existing.id()),
                oldValue,
                null
        );
    }
}