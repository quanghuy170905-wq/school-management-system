package vn.actvn.school_management_system.classroom;

import java.util.List;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.stereotype.Service;
import vn.actvn.school_management_system.classroom.AdminClassroomRepository.ClassItem;
import vn.actvn.school_management_system.common.exception.AppException;
import vn.actvn.school_management_system.common.exception.ErrorCode;
import vn.actvn.school_management_system.common.util.ApiParameters;
import vn.actvn.school_management_system.common.util.SqlErrors;

@Service
public class AdminClassroomService {
    private final AdminClassroomRepository repository;

    public AdminClassroomService(AdminClassroomRepository repository) {
        this.repository = repository;
    }

    public record CreateClassRequest(String name, String classCode, String schoolYear, String homeroomTeacherId) {}
    public record UpdateClassRequest(String name, String classCode, String schoolYear, String homeroomTeacherId) {}

    public List<ClassItem> getClasses(String search) {
        return repository.findAll(search);
    }

    public ClassItem createClass(CreateClassRequest req) {
        if (req == null) throw AppException.validation("Dữ liệu không hợp lệ.");

        String name = validateName(req.name());
        String classCode = validateClassCode(req.classCode());
        String schoolYear = validateSchoolYear(req.schoolYear());
        long teacherId = validateTeacher(req.homeroomTeacherId());

        try {
            long id = repository.insert(name, classCode, schoolYear, teacherId);
            return new ClassItem(String.valueOf(id), name, classCode, schoolYear, String.valueOf(teacherId));
        } catch (DataIntegrityViolationException ex) {
            if (SqlErrors.isUnique(ex)) {
                throw new AppException(ErrorCode.CONFLICT, "Mã lớp đã tồn tại trong năm học hoặc giáo viên đã chủ nhiệm lớp khác cùng năm.");
            }
            throw ex;
        }
    }

    public ClassItem updateClass(String rawId, UpdateClassRequest req) {
        long id = ApiParameters.id(rawId);
        if (req == null) throw AppException.validation("Dữ liệu không hợp lệ.");

        if (req.name() == null && req.classCode() == null && req.schoolYear() == null && req.homeroomTeacherId() == null) {
            throw AppException.validation("Không có trường dữ liệu cần cập nhật.");
        }

        String name = req.name() != null ? validateName(req.name()) : null;
        String classCode = req.classCode() != null ? validateClassCode(req.classCode()) : null;
        String schoolYear = req.schoolYear() != null ? validateSchoolYear(req.schoolYear()) : null;
        Long teacherId = req.homeroomTeacherId() != null ? validateTeacher(req.homeroomTeacherId()) : null;

        try {
            int updated = repository.patchClass(id, name, classCode, schoolYear, teacherId);
            if (updated == 0) throw AppException.notFound();
        } catch (DataIntegrityViolationException ex) {
            if (SqlErrors.isUnique(ex)) {
                throw new AppException(ErrorCode.CONFLICT, "Mã lớp đã tồn tại trong năm học hoặc giáo viên đã chủ nhiệm lớp khác cùng năm.");
            }
            throw ex;
        }

        return repository.findById(id).orElseThrow(AppException::notFound);
    }

    private String validateName(String raw) {
        if (raw == null || raw.trim().length() < 2 || raw.trim().length() > 20) {
            throw AppException.validation("Tên lớp phải từ 2 đến 20 ký tự.");
        }
        return raw.trim();
    }

    private String validateClassCode(String raw) {
        if (raw == null || raw.trim().length() < 2 || raw.trim().length() > 10) {
            throw AppException.validation("Mã lớp phải từ 2 đến 10 ký tự.");
        }
        return raw.trim();
    }

    private String validateSchoolYear(String raw) {
        if (raw == null || raw.isBlank()) throw AppException.validation("Năm học không được để trống.");
        return ApiParameters.schoolYear(raw);
    }

    private long validateTeacher(String rawTeacherId) {
        long teacherId = ApiParameters.id(rawTeacherId);
        if (!repository.existsTeacherById(teacherId)) {
            throw AppException.validation("Giáo viên chủ nhiệm không hợp lệ.");
        }
        return teacherId;
    }
}