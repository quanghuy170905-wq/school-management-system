import { useEffect, useState } from 'react';
import {
    AlertCircle,
    AlertTriangle,
    CheckCircle2,
    Eye,
    EyeOff,
    Info,
    KeyRound,
    LockOpen,
    RefreshCw,
    UserX,
    X,
} from 'lucide-react';
import UnsavedChangesModal from '../../../components/UnsavedChangesModal';

export const ROLE_LABELS = { PARENT: 'Phụ huynh', TEACHER: 'Giáo viên', ADMIN: 'Quản trị' };

export const isUserLocked = (u) => Boolean(u?.lockedUntil && Date.parse(u.lockedUntil) > Date.now());

const FULL_NAME_RE = /^[\p{L}\s-]+$/u;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const validateName = (v) => {
    const t = (v || '').trim();
    if (!t) return 'Vui lòng nhập họ và tên.';
    if (t.length < 5 || t.length > 50 || !FULL_NAME_RE.test(t)) return 'Họ và tên phải từ 5 đến 50 ký tự hợp lệ.';
    return '';
};
const validateEmail = (v) => {
    const t = (v || '').trim().toLowerCase();
    if (!t) return 'Vui lòng nhập email đăng nhập.';
    if (t.length < 5 || t.length > 50 || !EMAIL_RE.test(t)) return 'Email không đúng định dạng (5–50 ký tự).';
    return '';
};
const validatePass = (v) => (!v || v.length < 8 ? 'Mật khẩu phải có ít nhất 8 ký tự.' : '');

function genTempPassword() {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789@#$!';
    return Array.from({ length: 10 }, () => chars[Math.floor(Math.random() * chars.length)]).join('');
}

const SECONDARY_BTN =
    'h-control-height px-5 rounded bg-soft-blue text-text-primary border border-border-strong hover:bg-primary-blue/15 font-body text-body-strong cursor-pointer disabled:opacity-50';
const SOFT_ACTION_BTN =
    'h-control-height px-4 rounded bg-soft-blue text-on-soft-blue border border-border-strong hover:bg-primary-blue/15 font-body text-body-strong inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed';

export default function AdminUserModals({
    activeModal,
    user,
    currentUserId,
    isSubmitting,
    onSetModal,
    onCloseAll,
    onCreate,
    onPatch,
}) {
    const [fullName, setFullName] = useState('');
    const [role, setRole] = useState('TEACHER');
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [showPass, setShowPass] = useState(false);
    const [errors, setErrors] = useState({});
    const [formError, setFormError] = useState('');
    const [discardOpen, setDiscardOpen] = useState(false);

    useEffect(() => {
        setErrors({});
        setFormError('');
        setDiscardOpen(false);
        setShowPass(false);
        if (activeModal === 'create') {
            setFullName('');
            setRole('TEACHER');
            setEmail('');
            setPassword('');
        } else if (activeModal === 'edit' && user) {
            setFullName(user.fullName || '');
        } else if (activeModal === 'reset') {
            setPassword('');
        }
    }, [activeModal, user]);

    if (!activeModal) return null;

    const isDirty =
        activeModal === 'create'
            ? Boolean(fullName.trim() || email.trim() || password)
            : activeModal === 'edit' && user
                ? fullName.trim() !== (user.fullName || '')
                : false;

    const handleDismiss = () => {
        if (isSubmitting) return;
        if (['unlock', 'deactivate', 'reset'].includes(activeModal)) {
            onSetModal(user ? 'edit' : null);
            return;
        }
        if (isDirty) setDiscardOpen(true);
        else onCloseAll();
    };

    const handleSubmitCreate = (e) => {
        e.preventDefault();
        const nextErr = { fullName: validateName(fullName), email: validateEmail(email), password: validatePass(password) };
        setErrors(nextErr);
        setFormError('');
        if (nextErr.fullName || nextErr.email || nextErr.password) return;
        onCreate(
            { fullName: fullName.trim(), role, email: email.trim().toLowerCase(), password },
            { setFieldErrors: setErrors, setFormError }
        );
    };

    const handleSubmitEdit = (e) => {
        e.preventDefault();
        const err = validateName(fullName);
        setErrors({ fullName: err });
        setFormError('');
        if (err || !isDirty) return;
        onPatch({ fullName: fullName.trim() }, 'Đã cập nhật thông tin tài khoản.', { setFormError });
    };

    const handleSubmitReset = (e) => {
        e.preventDefault();
        const err = validatePass(password);
        setErrors({ password: err });
        setFormError('');
        if (err) return;
        onPatch({ password }, 'Đã đặt lại mật khẩu tạm thời.', { setFormError });
    };

    const isSelf = user && String(user.id) === String(currentUserId);
    const locked = isUserLocked(user);
    const titles = {
        create: 'Tạo tài khoản mới',
        edit: 'Quản lý tài khoản',
        unlock: 'Mở khóa đăng nhập?',
        deactivate: 'Vô hiệu hóa tài khoản?',
        reset: 'Đặt lại mật khẩu',
    };

    return (
        <>
            <div className="fixed inset-0 z-40 bg-text-primary/50 flex items-center justify-center p-4" onClick={handleDismiss}>
                <div
                    role="dialog"
                    aria-modal="true"
                    className={`w-full ${activeModal === 'create' || activeModal === 'edit' ? 'max-w-xl' : 'max-w-lg'} bg-surface border border-border-strong rounded-md p-6 shadow-xl flex flex-col gap-5 max-h-[85vh] overflow-y-auto`}
                    onClick={(e) => e.stopPropagation()}
                >
                    <div className="flex items-start justify-between gap-4 pb-3 border-b border-border">
                        <div className="flex items-center gap-3">
                            {activeModal === 'deactivate' && (
                                <div className="w-10 h-10 rounded-full bg-danger-soft text-on-danger-soft border border-danger/30 flex items-center justify-center shrink-0">
                                    <UserX className="w-5 h-5" />
                                </div>
                            )}
                            {activeModal === 'reset' && (
                                <div className="w-10 h-10 rounded-full bg-soft-blue text-on-soft-blue border border-border-strong flex items-center justify-center shrink-0">
                                    <KeyRound className="w-5 h-5" />
                                </div>
                            )}
                            <div className="flex flex-col gap-0.5">
                                <h2 className="font-headline text-headline-md text-text-primary">{titles[activeModal]}</h2>
                                {user && activeModal !== 'create' && (
                                    <span className="font-body text-body-md text-text-secondary tabular-nums">
                                        {activeModal === 'reset' ? `${user.fullName} · ${user.email}` : user.email}
                                    </span>
                                )}
                            </div>
                        </div>
                        <button type="button" disabled={isSubmitting} onClick={handleDismiss} aria-label="Đóng" className="w-10 h-10 rounded flex items-center justify-center text-text-primary hover:bg-soft-blue cursor-pointer shrink-0">
                            <X className="w-5 h-5" />
                        </button>
                    </div>

                    {formError && <div role="alert" className="px-4 py-3 rounded bg-danger-soft border border-danger/30 text-on-danger-soft text-body-md">{formError}</div>}

                    {activeModal === 'create' && (
                        <form onSubmit={handleSubmitCreate} noValidate className="flex flex-col gap-4">
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                <label className="flex flex-col gap-1.5">
                                    <span className="font-label text-label-md text-text-primary">Họ và tên *</span>
                                    <input type="text" value={fullName} placeholder="Nhập họ và tên đầy đủ" onChange={(e) => { setFullName(e.target.value); if (errors.fullName && !validateName(e.target.value)) setErrors((p) => ({ ...p, fullName: '' })); }} onBlur={() => setErrors((p) => ({ ...p, fullName: validateName(fullName) }))} className="h-control-height px-3.5 rounded border border-border-strong bg-surface font-body text-body-md text-text-primary focus:border-2 focus:border-primary-navy outline-none" />
                                    {errors.fullName && <span className="text-label-sm text-danger-strong">{errors.fullName}</span>}
                                </label>

                                <label className="flex flex-col gap-1.5">
                                    <span className="font-label text-label-md text-text-primary">Vai trò *</span>
                                    <select value={role} onChange={(e) => setRole(e.target.value)} className="h-control-height px-3.5 rounded border border-border-strong bg-surface font-body text-body-md text-text-primary truncate whitespace-nowrap overflow-hidden focus:border-2 focus:border-primary-navy outline-none">
                                        <option value="TEACHER">Giáo viên</option>
                                        <option value="PARENT">Phụ huynh</option>
                                    </select>
                                </label>
                            </div>

                            <label className="flex flex-col gap-1.5">
                                <span className="font-label text-label-md text-text-primary">Email đăng nhập *</span>
                                <input type="email" value={email} placeholder="ten@truonghoc.edu.vn" onChange={(e) => { setEmail(e.target.value); if (errors.email && !validateEmail(e.target.value)) setErrors((p) => ({ ...p, email: '' })); }} onBlur={() => setErrors((p) => ({ ...p, email: validateEmail(email) }))} className="h-control-height px-3.5 rounded border border-border-strong bg-surface font-body text-body-md text-text-primary tabular-nums focus:border-2 focus:border-primary-navy outline-none" />
                                {errors.email ? <span className="text-label-sm text-danger-strong">{errors.email}</span> : <span className="font-label text-label-sm text-text-secondary">Email phải là duy nhất trong hệ thống.</span>}
                            </label>

                            <label className="flex flex-col gap-1.5">
                                <span className="font-label text-label-md text-text-primary">Mật khẩu khởi tạo *</span>
                                <div className="relative flex items-center">
                                    <input type={showPass ? 'text' : 'password'} value={password} placeholder="Tối thiểu 8 ký tự" onChange={(e) => { setPassword(e.target.value); if (errors.password && !validatePass(e.target.value)) setErrors((p) => ({ ...p, password: '' })); }} onBlur={() => setErrors((p) => ({ ...p, password: validatePass(password) }))} className="w-full h-control-height pl-3.5 pr-11 rounded border border-border-strong bg-surface font-body text-body-md text-text-primary focus:border-2 focus:border-primary-navy outline-none" />
                                    <button type="button" onClick={() => setShowPass((v) => !v)} aria-label={showPass ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'} className="absolute right-2.5 p-1.5 text-primary-blue hover:text-primary-blue-hover cursor-pointer">{showPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}</button>
                                </div>
                                {errors.password ? <span className="text-label-sm text-danger-strong">{errors.password}</span> : <span className="font-label text-label-sm text-text-secondary">Tối thiểu 8 ký tự.</span>}
                            </label>

                            <div role="alert" className="flex items-center gap-3 px-4 py-3 rounded bg-info-soft border border-info/30 text-on-info-soft">
                                <AlertCircle className="w-5 h-5 shrink-0" />
                                <span className="font-body text-body-strong">Tài khoản mới mặc định ở trạng thái Đang hoạt động và chưa bị khóa đăng nhập.</span>
                            </div>

                            <div className="flex items-center justify-end gap-3 pt-2 border-t border-border">
                                <button type="button" disabled={isSubmitting} onClick={handleDismiss} className={SECONDARY_BTN}>Hủy</button>
                                <button type="submit" disabled={isSubmitting} className="h-control-height px-5 rounded bg-primary-blue text-on-primary-blue hover:bg-primary-blue-hover font-body text-body-strong cursor-pointer disabled:opacity-50">{isSubmitting ? 'Đang tạo...' : 'Tạo tài khoản'}</button>
                            </div>
                        </form>
                    )}

                    {activeModal === 'edit' && user && (
                        <form onSubmit={handleSubmitEdit} noValidate className="flex flex-col gap-4">
                            <div className="flex flex-wrap items-center gap-2 bg-background border border-border rounded p-3.5">
                                <span className="font-label text-label-sm text-text-secondary mr-1">Trạng thái hiện tại:</span>
                                <span className={`inline-flex items-center px-3 py-1 rounded-full border font-label text-label-sm ${user.isActive ? 'bg-success-soft text-on-success-soft border-success/25' : 'bg-danger-soft text-on-danger-soft border-danger/30'}`}>
                                    {user.isActive ? 'Đang hoạt động' : 'Vô hiệu hóa'}
                                </span>
                                {locked && (
                                    <span className="inline-flex items-center px-3 py-1 rounded-full bg-warning-soft text-on-warning-soft border border-warning/30 font-label text-label-sm">
                                        Bị khóa đăng nhập
                                    </span>
                                )}
                            </div>

                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                <label className="flex flex-col gap-1.5">
                                    <span className="font-label text-label-md text-text-primary">Họ và tên *</span>
                                    <input type="text" value={fullName} onChange={(e) => { setFullName(e.target.value); if (errors.fullName && !validateName(e.target.value)) setErrors({}); }} onBlur={() => setErrors({ fullName: validateName(fullName) })} className="h-control-height px-3.5 rounded border border-border-strong bg-surface font-body text-body-md text-text-primary focus:border-2 focus:border-primary-navy outline-none" />
                                    {errors.fullName && <span className="text-label-sm text-danger-strong">{errors.fullName}</span>}
                                </label>

                                <div className="flex flex-col gap-1.5">
                                    <span className="font-label text-label-md text-text-primary">Vai trò</span>
                                    <div className="h-control-height px-3.5 rounded border border-border bg-soft-blue font-body text-body-strong text-text-primary flex items-center">{ROLE_LABELS[user.role] || user.role}</div>
                                </div>
                            </div>

                            <div role="alert" className="flex items-center gap-3 px-4 py-3 rounded bg-info-soft border border-info/30 text-on-info-soft">
                                <AlertCircle className="w-5 h-5 shrink-0" />
                                <span className="font-body text-body-strong">Trạng thái hoạt động và mở khóa đăng nhập là hai thao tác riêng biệt.</span>
                            </div>

                            <div className="flex flex-wrap items-center gap-2.5 pt-1">
                                <button
                                    type="button"
                                    disabled={isSubmitting || !locked}
                                    title={!locked ? 'Tài khoản hiện không bị khóa đăng nhập' : undefined}
                                    onClick={() => onSetModal('unlock')}
                                    className={SOFT_ACTION_BTN}
                                >
                                    <LockOpen className="w-4 h-4 shrink-0" />
                                    <span>Mở khóa đăng nhập</span>
                                </button>
                                <button type="button" disabled={isSubmitting} onClick={() => onSetModal('reset')} className={SOFT_ACTION_BTN}>
                                    <KeyRound className="w-4 h-4 shrink-0" />
                                    <span>Đặt lại mật khẩu</span>
                                </button>
                                {user.isActive ? (
                                    <button type="button" disabled={isSubmitting || isSelf} title={isSelf ? 'Không thể tự vô hiệu hóa tài khoản đang đăng nhập' : undefined} onClick={() => onSetModal('deactivate')} className="h-control-height px-4 rounded bg-danger-soft text-on-danger-soft border border-danger/30 hover:bg-danger/15 font-body text-body-strong inline-flex items-center gap-2 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed">
                                        <UserX className="w-4 h-4 shrink-0" />
                                        <span>Vô hiệu hóa</span>
                                    </button>
                                ) : (
                                    <button type="button" disabled={isSubmitting} onClick={() => onPatch({ isActive: true }, 'Đã kích hoạt lại tài khoản.', { setFormError })} className="h-control-height px-4 rounded bg-success-soft text-on-success-soft border border-success/30 hover:bg-success/15 font-body text-body-strong inline-flex items-center gap-2 cursor-pointer disabled:opacity-50">
                                        <CheckCircle2 className="w-4 h-4 shrink-0" />
                                        <span>Kích hoạt lại</span>
                                    </button>
                                )}
                            </div>

                            <div className="flex items-center justify-end gap-3 pt-2 border-t border-border">
                                <button type="button" disabled={isSubmitting} onClick={handleDismiss} className={SECONDARY_BTN}>Đóng</button>
                                <button type="submit" disabled={isSubmitting || !isDirty || Boolean(errors.fullName)} className="h-control-height px-5 rounded bg-primary-blue text-on-primary-blue hover:bg-primary-blue-hover font-body text-body-strong cursor-pointer disabled:opacity-50">{isSubmitting ? 'Đang lưu...' : 'Lưu thay đổi'}</button>
                            </div>
                        </form>
                    )}

                    {activeModal === 'unlock' && user && (
                        <>
                            <div className="grid grid-cols-2 gap-4 bg-background border border-border rounded p-3.5">
                                <div className="flex flex-col gap-0.5"><span className="font-label text-label-sm text-text-secondary">Người dùng</span><span className="font-body text-body-strong text-text-primary">{user.fullName}</span></div>
                                <div className="flex flex-col gap-0.5"><span className="font-label text-label-sm text-text-secondary">Vai trò</span><span className="font-body text-body-md text-text-primary">{ROLE_LABELS[user.role] || user.role}</span></div>
                            </div>
                            <div role="alert" className="flex items-start gap-3 px-4 py-3 rounded bg-info-soft border border-info/30 text-on-info-soft">
                                <Info className="w-5 h-5 shrink-0 mt-0.5" />
                                <span className="font-body text-body-md">Bộ đếm đăng nhập sai sẽ đặt về 0 và người dùng có thể đăng nhập lại ngay lập tức.</span>
                            </div>
                            <div className="flex items-center justify-end gap-3 pt-2 border-t border-border">
                                <button type="button" disabled={isSubmitting} onClick={handleDismiss} className={SECONDARY_BTN}>Hủy</button>
                                <button type="button" disabled={isSubmitting} onClick={() => onPatch({ unlock: true }, `Đã mở khóa đăng nhập cho tài khoản ${user.email}`, { setFormError })} className="h-control-height px-5 rounded bg-primary-blue text-on-primary-blue hover:bg-primary-blue-hover font-body text-body-strong cursor-pointer disabled:opacity-50">{isSubmitting ? 'Đang mở khóa...' : 'Xác nhận mở khóa'}</button>
                            </div>
                        </>
                    )}

                    {activeModal === 'deactivate' && user && (
                        <>
                            <div className="grid grid-cols-2 gap-4 bg-background border border-border rounded p-3.5">
                                <div className="flex flex-col gap-0.5"><span className="font-label text-label-sm text-text-secondary">Người dùng</span><span className="font-body text-body-strong text-text-primary">{user.fullName}</span></div>
                                <div className="flex flex-col gap-0.5"><span className="font-label text-label-sm text-text-secondary">Vai trò</span><span className="font-body text-body-md text-text-primary">{ROLE_LABELS[user.role] || user.role}</span></div>
                            </div>
                            <div role="alert" className="flex items-start gap-3 px-4 py-3 rounded bg-danger-soft border border-danger/30 text-on-danger-soft">
                                <AlertTriangle className="w-5 h-5 shrink-0 mt-0.5" />
                                <span className="font-body text-body-md">Tài khoản sẽ không thể đăng nhập cho đến khi được kích hoạt lại. Mọi dữ liệu và liên kết học sinh vẫn được giữ nguyên.</span>
                            </div>
                            <div className="flex items-center justify-end gap-3 pt-2 border-t border-border">
                                <button type="button" disabled={isSubmitting} onClick={handleDismiss} className={SECONDARY_BTN}>Hủy</button>
                                <button type="button" disabled={isSubmitting} onClick={() => onPatch({ isActive: false }, 'Đã vô hiệu hóa tài khoản.', { setFormError })} className="h-control-height px-5 rounded bg-danger text-white hover:bg-danger/90 font-body text-body-strong cursor-pointer disabled:opacity-50">{isSubmitting ? 'Đang xử lý...' : 'Xác nhận vô hiệu hóa'}</button>
                            </div>
                        </>
                    )}

                    {activeModal === 'reset' && user && (
                        <form onSubmit={handleSubmitReset} noValidate className="flex flex-col gap-4">
                            <div className="flex flex-col gap-1.5">
                                <label htmlFor="temp-password-input" className="font-label text-label-md text-text-primary">Mật khẩu tạm thời *</label>
                                <div className="flex items-center gap-2">
                                    <input id="temp-password-input" type="text" value={password} placeholder="Tối thiểu 8 ký tự" onChange={(e) => { setPassword(e.target.value); if (errors.password && !validatePass(e.target.value)) setErrors({}); }} onBlur={() => setErrors({ password: validatePass(password) })} className="flex-1 h-control-height px-3.5 rounded border border-border-strong bg-surface font-body text-body-md text-text-primary tabular-nums focus:border-2 focus:border-primary-navy outline-none" />
                                    <button type="button" onClick={() => { setPassword(genTempPassword()); setErrors({}); }} className={`${SOFT_ACTION_BTN} shrink-0`}>
                                        <RefreshCw className="w-4 h-4 shrink-0" />
                                        <span>Tạo ngẫu nhiên</span>
                                    </button>
                                </div>
                                {errors.password ? <span className="text-label-sm text-danger-strong">{errors.password}</span> : <span className="font-label text-label-sm text-text-secondary">Tối thiểu 8 ký tự, gồm chữ hoa, chữ thường và số.</span>}
                            </div>

                            <div role="alert" className="flex items-start gap-3 px-4 py-3 rounded bg-info-soft border border-info/30 text-on-info-soft">
                                <Info className="w-5 h-5 shrink-0 mt-0.5" />
                                <span className="font-body text-body-md">Mật khẩu cũ sẽ hết hiệu lực ngay lập tức sau khi lưu. Hãy sao chép và gửi mật khẩu tạm thời cho người dùng.</span>
                            </div>

                            <div className="flex items-center justify-end gap-3 pt-2 border-t border-border">
                                <button type="button" disabled={isSubmitting} onClick={handleDismiss} className={SECONDARY_BTN}>Hủy</button>
                                <button type="submit" disabled={isSubmitting} className="h-control-height px-5 rounded bg-primary-blue text-on-primary-blue hover:bg-primary-blue-hover font-body text-body-strong cursor-pointer disabled:opacity-50">{isSubmitting ? 'Đang cập nhật...' : 'Cập nhật mật khẩu'}</button>
                            </div>
                        </form>
                    )}
                </div>
            </div>

            <UnsavedChangesModal
                isOpen={discardOpen}
                title="Bỏ thay đổi chưa lưu?"
                description="Dữ liệu bạn vừa nhập sẽ không được lưu lại."
                continueLabel="Tiếp tục"
                discardLabel="Hủy bỏ"
                onContinue={() => setDiscardOpen(false)}
                onDiscard={() => { setDiscardOpen(false); onCloseAll(); }}
            />
        </>
    );
}