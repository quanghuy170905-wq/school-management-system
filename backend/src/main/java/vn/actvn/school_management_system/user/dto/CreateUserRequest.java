package vn.actvn.school_management_system.user.dto;

public record CreateUserRequest(
        String email,
        String password,
        String fullName,
        String role
) {
}