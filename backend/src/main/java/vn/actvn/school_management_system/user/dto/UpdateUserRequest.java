package vn.actvn.school_management_system.user.dto;

public record UpdateUserRequest(
        String fullName,
        Boolean isActive,
        String password,
        Boolean unlock
) {
}