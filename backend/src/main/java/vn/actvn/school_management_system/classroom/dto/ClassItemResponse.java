package vn.actvn.school_management_system.classroom.dto;

import com.fasterxml.jackson.annotation.JsonInclude;

@JsonInclude(JsonInclude.Include.NON_NULL)
public record ClassItemResponse(
        String id,
        String name,
        String classCode,
        String schoolYear,
        String homeroomTeacherId
) {
}