package vn.actvn.school_management_system.user.dto;

import com.fasterxml.jackson.annotation.JsonInclude;

@JsonInclude(JsonInclude.Include.NON_NULL)
public record UserItemResponse(
        String id,
        String email,
        String fullName,
        String role,
        Boolean isActive,
        String lockedUntil
) {
}