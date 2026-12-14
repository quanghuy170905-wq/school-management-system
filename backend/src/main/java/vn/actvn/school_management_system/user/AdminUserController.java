package vn.actvn.school_management_system.user.controller;

import java.util.List;
import java.util.Map;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import vn.actvn.school_management_system.common.response.ApiResponse;
import vn.actvn.school_management_system.user.dto.CreateUserRequest;
import vn.actvn.school_management_system.user.dto.UpdateUserRequest;
import vn.actvn.school_management_system.user.dto.UserItemResponse;
import vn.actvn.school_management_system.user.service.UserService;

@RestController
@RequestMapping("/api/admin/users")
@PreAuthorize("hasRole('ADMIN')")
public class AdminUserController {

    private final UserService userService;

    public AdminUserController(UserService userService) {
        this.userService = userService;
    }

    @GetMapping
    public ApiResponse<?> listUsers(
            @RequestParam(required = false) String role,
            @RequestParam(required = false) String search
    ) {
        List<UserItemResponse> items = userService.getUsers(role, search);
        return ApiResponse.ok(Map.of("items", items));
    }

    @PostMapping
    public ResponseEntity<ApiResponse<?>> createUser(
            @RequestBody CreateUserRequest request
    ) {
        UserItemResponse user = userService.createUser(request);
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.ok(Map.of("user", user)));
    }

    @PatchMapping("/{id}")
    public ApiResponse<?> updateUser(
            @PathVariable String id,
            @RequestBody UpdateUserRequest request
    ) {
        UserItemResponse user = userService.updateUser(id, request);
        return ApiResponse.ok(Map.of("user", user));
    }
}