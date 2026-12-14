package vn.actvn.school_management_system.classroom.dto;

public record UpdateClassRequest(
        String name,
        String classCode,
        String schoolYear,
        String homeroomTeacherId
) {
}