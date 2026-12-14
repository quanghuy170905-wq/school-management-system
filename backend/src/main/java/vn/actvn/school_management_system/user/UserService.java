package vn.actvn.school_management_system.user.service;

import java.time.Clock;
import java.util.List;
import java.util.Set;
import java.util.regex.Pattern;

import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;

import vn.actvn.school_management_system.common.exception.AppException;
import vn.actvn.school_management_system.common.exception.ErrorCode;
import vn.actvn.school_management_system.common.util.ApiParameters;
import vn.actvn.school_management_system.common.util.SqlErrors;
import vn.actvn.school_management_system.common.util.Times;
import vn.actvn.school_management_system.user.dto.CreateUserRequest;
import vn.actvn.school_management_system.user.dto.UpdateUserRequest;
import vn.actvn.school_management_system.user.dto.UserItemResponse;
import vn.actvn.school_management_system.user.repository.UserRepository;

@Service
public class UserService {

    private static final Set<String> ALL_ROLES = Set.of("PARENT", "TEACHER", "ADMIN");
    private static final Set<String> CREATABLE_ROLES = Set.of("PARENT", "TEACHER");
    private static final Pattern FULL_NAME_PATTERN = Pattern.compile("^[\\p{L}\\s-]+$");
    private static final Pattern EMAIL_PATTERN = Pattern.compile("^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$");

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final Clock clock;

    public UserService(UserRepository userRepository, PasswordEncoder passwordEncoder, Clock clock) {
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
        this.clock = clock;
    }

    public List<UserItemResponse> getUsers(String role, String search) {
        String validRole = validateOptionalRole(role);
        return userRepository.findAll(validRole, search);
    }

    public UserItemResponse createUser(CreateUserRequest req) {
        if (req == null) {
            throw AppException.validation("Dữ liệu không hợp lệ.");
        }

        String fullName = validateFullName(req.fullName());
        String email = validateEmail(req.email());
        String password = validatePassword(req.password());

        if (req.role() == null || !CREATABLE_ROLES.contains(req.role())) {
            throw AppException.validation("Vai trò tài khoản không hợp lệ.");
        }

        String passwordHash = passwordEncoder.encode(password);
        String createdAt = Times.nowIso(clock);

        try {
            long newId = userRepository.insert(fullName, email, passwordHash, req.role(), createdAt);
            return new UserItemResponse(String.valueOf(newId), email, fullName, req.role(), null, null);
        } catch (DataIntegrityViolationException ex) {
            if (SqlErrors.isUnique(ex)) {
                throw new AppException(ErrorCode.CONFLICT, "Email đã được sử dụng.");
            }
            throw ex;
        }
    }

    public UserItemResponse updateUser(String rawId, UpdateUserRequest req) {
        long id = ApiParameters.id(rawId);
        if (req == null) {
            throw AppException.validation("Dữ liệu không hợp lệ.");
        }

        boolean hasUpdate = req.fullName() != null
                || req.isActive() != null
                || req.password() != null
                || req.unlock() != null;
        if (!hasUpdate) {
            throw AppException.validation("Không có trường dữ liệu cần cập nhật.");
        }

        String fullName = req.fullName() != null ? validateFullName(req.fullName()) : null;
        String passwordHash = req.password() != null
            ? passwordEncoder.encode(validatePassword(req.password()))
            : null;

        if (req.unlock() != null && !req.unlock()) {
            throw AppException.validation("Giá trị mở khóa không hợp lệ.");
        }
        boolean unlock = Boolean.TRUE.equals(req.unlock());

        int updated = userRepository.patchUser(id, fullName, req.isActive(), passwordHash, unlock);
        if (updated == 0) {
            throw AppException.notFound();
        }

        return userRepository.findById(id).orElseThrow(AppException::notFound);
    }

    private String validateOptionalRole(String role) {
        if (role == null || role.isEmpty()) {
            return null;
        }
        if (!ALL_ROLES.contains(role)) {
            throw AppException.validation("Tham số không hợp lệ.");
        }
        return role;
    }

    private String validateFullName(String raw) {
        if (raw == null) {
            throw AppException.validation("Họ và tên không được để trống.");
        }
        String trimmed = raw.trim();
        if (trimmed.length() < 5 || trimmed.length() > 50 || !FULL_NAME_PATTERN.matcher(trimmed).matches()) {
            throw AppException.validation("Họ và tên phải từ 5 đến 50 ký tự hợp lệ.");
        }
        return trimmed;
    }

    private String validateEmail(String raw) {
        if (raw == null) {
            throw AppException.validation("Email không được để trống.");
        }
        String normalized = raw.trim().toLowerCase();
        if (normalized.length() < 5 || normalized.length() > 50 || !EMAIL_PATTERN.matcher(normalized).matches()) {
            throw AppException.validation("Email không hợp lệ hoặc ngoài độ dài 5–50 ký tự.");
        }
        return normalized;
    }

    private String validatePassword(String raw) {
        if (raw == null || raw.length() < 8) {
            throw AppException.validation("Mật khẩu phải có ít nhất 8 ký tự.");
        }
        return raw;
    }
}