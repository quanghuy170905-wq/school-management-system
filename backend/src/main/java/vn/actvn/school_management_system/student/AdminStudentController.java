package vn.actvn.school_management_system.student;

import java.util.Map;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;
import vn.actvn.school_management_system.auth.AuthUser;
import vn.actvn.school_management_system.common.response.ApiResponse;
import vn.actvn.school_management_system.student.AdminStudentService.CreateParentStudentRequest;
import vn.actvn.school_management_system.student.AdminStudentService.CreateStudentRequest;
import vn.actvn.school_management_system.student.AdminStudentService.UpdateStudentRequest;

@RestController
@RequestMapping("/api/admin")
@PreAuthorize("hasRole('ADMIN')")
public class AdminStudentController {
    private final AdminStudentService service;

    public AdminStudentController(AdminStudentService service) {
        this.service = service;
    }

    @GetMapping("/students")
    public ApiResponse<?> listStudents(
            @RequestParam(required = false) String classId,
            @RequestParam(required = false) String search
    ) {
        return ApiResponse.ok(Map.of("items", service.getStudents(classId, search)));
    }

    @PostMapping("/students")
    public ResponseEntity<ApiResponse<?>> createStudent(@RequestBody CreateStudentRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.ok(Map.of("student", service.createStudent(request))));
    }

    @PatchMapping("/students/{id}")
    public ApiResponse<?> updateStudent(@PathVariable String id, @RequestBody UpdateStudentRequest request) {
        return ApiResponse.ok(Map.of("student", service.updateStudent(id, request)));
    }

    @GetMapping("/parent-students")
    public ApiResponse<?> listParentStudents(
            @RequestParam(required = false) String parentId,
            @RequestParam(required = false) String studentId
    ) {
        return ApiResponse.ok(Map.of("items", service.getParentStudents(parentId, studentId)));
    }

    @PostMapping("/parent-students")
    public ResponseEntity<ApiResponse<?>> createParentStudent(
            @AuthenticationPrincipal AuthUser user,
            @RequestBody CreateParentStudentRequest request
    ) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.ok(Map.of("link", service.createParentStudent(user.id(), request))));
    }

    @DeleteMapping("/parent-students/{parentId}/{studentId}")
    public ApiResponse<?> deleteParentStudent(
            @AuthenticationPrincipal AuthUser user,
            @PathVariable String parentId,
            @PathVariable String studentId
    ) {
        service.deleteParentStudent(user.id(), parentId, studentId);
        return ApiResponse.ok(Map.of("deleted", true));
    }
}