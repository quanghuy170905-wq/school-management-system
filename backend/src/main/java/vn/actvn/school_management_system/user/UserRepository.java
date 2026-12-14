package vn.actvn.school_management_system.user.repository;

import java.sql.ResultSet;
import java.sql.SQLException;
import java.util.ArrayList;
import java.util.List;
import java.util.Optional;

import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.support.GeneratedKeyHolder;
import org.springframework.jdbc.support.KeyHolder;
import org.springframework.stereotype.Repository;

import vn.actvn.school_management_system.user.dto.UserItemResponse;

@Repository
public class UserRepository {

    private final JdbcTemplate jdbcTemplate;

    public UserRepository(JdbcTemplate jdbcTemplate) {
        this.jdbcTemplate = jdbcTemplate;
    }

    public List<UserItemResponse> findAll(String role, String search) {
        StringBuilder sql = new StringBuilder("""
            SELECT id, email, full_name, role, is_active, locked_until
            FROM users
            WHERE 1 = 1
            """);
        List<Object> params = new ArrayList<>();

        if (role != null && !role.isBlank()) {
            sql.append(" AND role = ?");
            params.add(role);
        }
        if (search != null && !search.isBlank()) {
            sql.append(" AND (LOWER(full_name) LIKE ? OR LOWER(email) LIKE ?)");
            String keyword = "%" + search.trim().toLowerCase() + "%";
            params.add(keyword);
            params.add(keyword);
        }

        sql.append(" ORDER BY id DESC");
        return jdbcTemplate.query(sql.toString(), this::mapRow, params.toArray());
    }

    public Optional<UserItemResponse> findById(long id) {
        List<UserItemResponse> rows = jdbcTemplate.query(
                "SELECT id, email, full_name, role, is_active, locked_until FROM users WHERE id = ?",
                this::mapRow,
                id);
        return rows.stream().findFirst();
    }

    public long insert(String fullName, String email, String passwordHash, String role, String createdAt) {
        String sql = """
            INSERT INTO users (email, password_hash, full_name, role, is_active, failed_logins, locked_until, created_at)
            VALUES (?, ?, ?, ?, 1, 0, NULL, ?)
            """;
        KeyHolder keyHolder = new GeneratedKeyHolder();
        jdbcTemplate.update(con -> {
            var ps = con.prepareStatement(sql, new String[] { "id" });
            ps.setString(1, email);
            ps.setString(2, passwordHash);
            ps.setString(3, fullName);
            ps.setString(4, role);
            ps.setString(5, createdAt);
            return ps;
        }, keyHolder);

        Number key = keyHolder.getKey();
        return key != null ? key.longValue() : 0L;
    }

    public int patchUser(long id, String fullName, Boolean isActive, String passwordHash, boolean unlock) {
        StringBuilder sql = new StringBuilder("UPDATE users SET ");
        List<String> sets = new ArrayList<>();
        List<Object> params = new ArrayList<>();

        if (fullName != null) {
            sets.add("full_name = ?");
            params.add(fullName);
        }
        if (isActive != null) {
            sets.add("is_active = ?");
            params.add(isActive ? 1 : 0);
        }
        if (passwordHash != null) {
            sets.add("password_hash = ?");
            params.add(passwordHash);
        }
        if (unlock) {
            sets.add("failed_logins = 0");
            sets.add("locked_until = NULL");
        }

        if (sets.isEmpty()) {
            return 0;
        }

        sql.append(String.join(", ", sets)).append(" WHERE id = ?");
        params.add(id);
        return jdbcTemplate.update(sql.toString(), params.toArray());
    }

    private UserItemResponse mapRow(ResultSet rs, int rowNum) throws SQLException {
        return new UserItemResponse(
                String.valueOf(rs.getLong("id")),
                rs.getString("email"),
                rs.getString("full_name"),
                rs.getString("role"),
                rs.getInt("is_active") == 1,
                rs.getString("locked_until"));
    }
}