import { useEffect, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../app/AuthContext';
import { ApiError } from '../services/api';
import * as authService from '../services/authService';
import LoginView from './LoginView';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const MAX_EMAIL_LENGTH = 255;
const MIN_PASSWORD_LENGTH = 6;
const MAX_PASSWORD_LENGTH = 128;
const MAX_LOGIN_ATTEMPTS = 5;

function validateEmail(rawEmail) {
  const trimmed = rawEmail.trim();
  if (!trimmed) return 'Vui lòng nhập email.';
  if (trimmed.length > MAX_EMAIL_LENGTH) {
    return `Email không được vượt quá ${MAX_EMAIL_LENGTH} ký tự.`;
  }
  if (!EMAIL_REGEX.test(trimmed)) return 'Email không đúng định dạng.';
  return null;
}

function validatePassword(rawPassword) {
  if (!rawPassword) return 'Vui lòng nhập mật khẩu.';
  if (rawPassword.length < MIN_PASSWORD_LENGTH) {
    return `Mật khẩu phải có ít nhất ${MIN_PASSWORD_LENGTH} ký tự.`;
  }
  if (rawPassword.length > MAX_PASSWORD_LENGTH) {
    return `Mật khẩu không được vượt quá ${MAX_PASSWORD_LENGTH} ký tự.`;
  }
  return null;
}

const ROLE_HOME_PATHS = {
  PARENT: '/parent',
  TEACHER: '/teacher',
  ADMIN: '/admin/users',
};

/**
 * Trang Đăng nhập (AUTH-01, S-AUTH-INVALID, S-401).
 * Quản lý state, validate client-side, gọi API xác thực và xử lý các nhánh lỗi.
 */
export function LoginPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const { checkSession } = useAuth();

  const routeState = location.state || {};
  const isSessionExpired = Boolean(routeState.sessionExpired);
  const prefillEmail = typeof routeState.prefillEmail === 'string' ? routeState.prefillEmail : '';
  const redirectFrom = typeof routeState.from === 'string' ? routeState.from : null;

  const [email, setEmail] = useState(prefillEmail);
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isLocked, setIsLocked] = useState(false);

  const [emailError, setEmailError] = useState(null);
  const [passwordError, setPasswordError] = useState(null);
  const [failedAttemptsByEmail, setFailedAttemptsByEmail] = useState({});
  const [alert, setAlert] = useState(() =>
    isSessionExpired
      ? {
        variant: 'warning',
        title: 'Phiên đăng nhập đã hết hạn (401)',
        message:
          'Vì lý do bảo mật, phiên làm việc trước đó đã kết thúc. Vui lòng đăng nhập lại để tiếp tục.',
      }
      : null
  );

  const emailRef = useRef(null);
  const passwordRef = useRef(null);

  useEffect(() => {
    if (isSessionExpired) {
      passwordRef.current?.focus();
    }
  }, [isSessionExpired]);

  const handleEmailChange = (value) => {
    setEmail(value);
    if (emailError) setEmailError(null);
  };

  const handlePasswordChange = (value) => {
    setPassword(value);
    if (passwordError) setPasswordError(null);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (isSubmitting || isLocked) return;

    const trimmedEmail = email.trim();
    const nextEmailError = validateEmail(email);
    const nextPasswordError = validatePassword(password);

    if (nextEmailError || nextPasswordError) {
      setEmailError(nextEmailError);
      setPasswordError(nextPasswordError);

      if (nextEmailError) {
        emailRef.current?.focus();
      } else {
        passwordRef.current?.focus();
      }
      return;
    }

    setIsSubmitting(true);
    setEmailError(null);
    setPasswordError(null);
    setAlert(null);

    try {
      const data = await authService.login({ email: trimmedEmail, password });
      await checkSession();

      const role = data?.user?.role;
      const targetPath = redirectFrom || ROLE_HOME_PATHS[role] || '/';
      navigate(targetPath, { replace: true });
    } catch (err) {
      if (err instanceof ApiError) {
        if (err.status === 423 || err.code === 'ACCOUNT_LOCKED') {
          setIsLocked(true);
          setAlert({
            variant: 'danger',
            title: 'Tài khoản bị tạm khóa đăng nhập',
            message:
              err.message ||
              'Bạn đã nhập sai quá 5 lần liên tiếp. Vui lòng liên hệ Quản trị viên để mở khóa.',
          });
          return;
        }

        if (err.status === 403 || err.code === 'ACCOUNT_DISABLED') {
          setAlert({
            variant: 'danger',
            title: 'Tài khoản đã ngừng hoạt động',
            message:
              err.message ||
              'Tài khoản hiện đang bị vô hiệu hóa. Cần hỗ trợ tài khoản? Vui lòng liên hệ nhà trường.',
          });
          return;
        }

        if (err.status === 401 || err.code === 'INVALID_CREDENTIALS') {
          setEmailError(true);
          setPasswordError(true);

          const emailKey = trimmedEmail.toLowerCase();
          const nextFailedCount = (failedAttemptsByEmail[emailKey] || 0) + 1;
          setFailedAttemptsByEmail((prev) => ({ ...prev, [emailKey]: nextFailedCount }));

          const serverRemaining = err.details?.remainingAttempts;
          const remaining =
            typeof serverRemaining === 'number'
              ? serverRemaining
              : Math.max(0, MAX_LOGIN_ATTEMPTS - nextFailedCount);

          setAlert({
            variant: 'danger',
            title: 'Email hoặc mật khẩu không đúng',
            message: `Vui lòng kiểm tra lại thông tin đăng nhập. Tài khoản sẽ tạm khóa sau ${MAX_LOGIN_ATTEMPTS} lần nhập sai liên tiếp (còn ${remaining} lần thử).`,
          });
          return;
        }
      }

      setAlert({
        variant: 'warning',
        title: 'Không thể kết nối tới máy chủ',
        message:
          'Yêu cầu đăng nhập quá thời gian chờ hoặc kết nối mạng bị gián đoạn. Vui lòng kiểm tra đường truyền và thử lại.',
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <LoginView
      email={email}
      password={password}
      showPassword={showPassword}
      isSubmitting={isSubmitting}
      isLocked={isLocked}
      isSessionExpired={isSessionExpired}
      alert={alert}
      emailError={emailError}
      passwordError={passwordError}
      emailRef={emailRef}
      passwordRef={passwordRef}
      onEmailChange={handleEmailChange}
      onPasswordChange={handlePasswordChange}
      onTogglePassword={() => setShowPassword((prev) => !prev)}
      onSubmit={handleSubmit}
    />
  );
}

export default LoginPage;
