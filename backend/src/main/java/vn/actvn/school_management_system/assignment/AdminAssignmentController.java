package vn.actvn.school_management_system.assignment;

import java.util.Map;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;
import vn.actvn.school_management_system.assignment.AdminAssignmentService.CreateAssignmentRequest;
import vn.actvn.school_management_system.auth.AuthUser;
import vn.actvn.school_management_system.common.response.ApiResponse;

@RestController
@RequestMapping("/api/admin/teaching-assignments")
@PreAuthorize("hasRole('ADMIN')")
public class AdminAssignmentController {
    private final AdminAssignmentService service;

    public AdminAssignmentController(AdminAssignmentService service) {
        this.service = service;
    }

    @GetMapping
    public ApiResponse<?> list(
            @RequestParam(required = false) String classId,
            @RequestParam(required = false) String teacherId
    ) {
        return ApiResponse.ok(Map.of("items", service.getAssignments(classId, teacherId)));
    }

    @PostMapping
    public ResponseEntity<ApiResponse<?>> create(
            @AuthenticationPrincipal AuthUser user,
            @RequestBody CreateAssignmentRequest request
    ) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.ok(Map.of("assignment", service.createAssignment(user.id(), request))));
    }

    @DeleteMapping("/{teacherId}/{classId}/{subjectId}")
    public ApiResponse<?> delete(
            @AuthenticationPrincipal AuthUser user,
            @PathVariable String teacherId,
            @PathVariable String classId,
            @PathVariable String subjectId
    ) {
        service.deleteAssignment(user.id(), teacherId, classId, subjectId);
        return ApiResponse.ok(Map.of("deleted", true));
    }
}