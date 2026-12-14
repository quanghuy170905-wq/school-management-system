package vn.actvn.school_management_system.classroom;

import java.util.Map;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;
import vn.actvn.school_management_system.classroom.AdminClassroomService.CreateClassRequest;
import vn.actvn.school_management_system.classroom.AdminClassroomService.UpdateClassRequest;
import vn.actvn.school_management_system.common.response.ApiResponse;

@RestController
@RequestMapping("/api/admin/classes")
@PreAuthorize("hasRole('ADMIN')")
public class AdminClassroomController {
    private final AdminClassroomService service;

    public AdminClassroomController(AdminClassroomService service) {
        this.service = service;
    }

    @GetMapping
    public ApiResponse<?> list(@RequestParam(required = false) String search) {
        return ApiResponse.ok(Map.of("items", service.getClasses(search)));
    }

    @PostMapping
    public ResponseEntity<ApiResponse<?>> create(@RequestBody CreateClassRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.ok(Map.of("class", service.createClass(request))));
    }

    @PatchMapping("/{id}")
    public ApiResponse<?> update(@PathVariable String id, @RequestBody UpdateClassRequest request) {
        return ApiResponse.ok(Map.of("class", service.updateClass(id, request)));
    }
}