import { useEffect, useMemo, useState } from 'react';
import { AlertCircle, X } from 'lucide-react';
import UnsavedChangesModal from '../../../components/UnsavedChangesModal';

const STUDENT_CODE_RE = /^[A-Za-z0-9]{4,20}$/;
const DOB_RE = /^(\d{2})\/(\d{2})\/(\d{4})$/;

const SECONDARY_BTN =
    'h-control-height px-5 rounded bg-soft-blue text-text-primary border border-border-strong hover:bg-primary-blue/15 font-body text-body-strong transition-colors duration-state-change cursor-pointer disabled:opacity-50';

function validateStudentCode(raw) {
    const normalized = (raw || '').trim().toUpperCase();
    if (!STUDENT_CODE_RE.test(normalized)) {
        return 'Mã học sinh chỉ gồm chữ và số, từ 4–20 ký tự.';
    }
    return '';
}

function validateFullName(raw) {
    const trimmed = (raw || '').trim();
    if (trimmed.length < 2 || trimmed.length > 100) {
        return 'Vui lòng nhập họ và tên học sinh (tối thiểu 2 ký tự).';
    }
    return '';
}

/**
 * Kiểm tra định dạng `DD/MM/YYYY`, ngày hợp lệ trên lịch và nhỏ hơn ngày hiện tại.
 * Trả về chuỗi `YYYY-MM-DD` nếu hợp lệ, ngược lại trả về `null`.
 *
 * @param {string} raw Chuỗi ngày sinh người dùng nhập.
 * @returns {string | null} Chuỗi ISO date `YYYY-MM-DD` hoặc `null`.
 */
function parseValidDobToIso(raw) {
    const trimmed = (raw || '').trim();
    const match = DOB_RE.exec(trimmed);
    if (!match) return null;

    const day = Number(match[1]);
    const month = Number(match[2]);
    const year = Number(match[3]);

    if (year < 1900 || month < 1 || month > 12 || day < 1 || day > 31) {
        return null;
    }

    const candidate = new Date(year, month - 1, day);
    if (
        candidate.getFullYear() !== year ||
        candidate.getMonth() !== month - 1 ||
        candidate.getDate() !== day
    ) {
        return null;
    }

    const today = new Date();
    today.setHours(0, 0, 0, 0);
    if (candidate >= today) {
        return null;
    }

    return `${String(year).padStart(4, '0')}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}

function validateDob(raw) {
    if (!parseValidDobToIso(raw)) {
        return 'Ngày sinh không hợp lệ (định dạng DD/MM/YYYY).';
    }
    return '';
}

/**
 * Modal Tạo mới (`A-04-CREATE`) và Chỉnh sửa (`A-04-EDIT`) hồ sơ học sinh.
 *
 * @param {object} props Props điều khiển modal từ `AdminStudentsView`.
 * @returns {import('react').JSX.Element | null} Modal tương ứng hoặc `null`.
 */
export default function AdminStudentModals({
    activeModal,
    student,
    classes,
    defaultClassId,
    isSubmitting,
    onClose,
    onCreate,
    onUpdate,
}) {
    const [studentCode, setStudentCode] = useState('');
    const [dob, setDob] = useState('');
    const [fullName, setFullName] = useState('');
    const [classId, setClassId] = useState('');
    const [errors, setErrors] = useState({});
    const [formError, setFormError] = useState('');
    const [discardOpen, setDiscardOpen] = useState(false);

    const isEdit = activeModal === 'edit' && Boolean(student);

    useEffect(() => {
        setErrors({});
        setFormError('');
        setDiscardOpen(false);
        if (activeModal === 'create') {
            setStudentCode('');
            setDob('');
            setFullName('');
            setClassId(defaultClassId ? String(defaultClassId) : '');
        } else if (activeModal === 'edit' && student) {
            setStudentCode(student.studentCode || '');
            setDob(student.dobDisplay && student.dobDisplay !== '—' ? student.dobDisplay : '');
            setFullName(student.fullName || '');
            setClassId(student.classId != null ? String(student.classId) : '');
        }
    }, [activeModal, student, defaultClassId]);

    const isDirty = useMemo(() => {
        if (activeModal === 'create') {
            return Boolean(
                studentCode.trim() ||
                dob.trim() ||
                fullName.trim() ||
                (classId && classId !== String(defaultClassId || ''))
            );
        }
        if (isEdit) {
            const initialDob = student.dobDisplay && student.dobDisplay !== '—' ? student.dobDisplay : '';
            return (
                dob.trim() !== initialDob ||
                fullName.trim() !== (student.fullName || '') ||
                String(classId) !== String(student.classId || '')
            );
        }
        return false;
    }, [activeModal, isEdit, student, defaultClassId, studentCode, dob, fullName, classId]);

    const handleDismiss = () => {
        if (isSubmitting) return;
        if (isDirty) setDiscardOpen(true);
        else onClose();
    };

    useEffect(() => {
        if (!activeModal) return undefined;
        const onKeyDown = (e) => {
            if (e.key === 'Escape' && !discardOpen) {
                handleDismiss();
            }
        };
        window.addEventListener('keydown', onKeyDown);
        return () => window.removeEventListener('keydown', onKeyDown);
    });

    if (!activeModal) return null;

    const handleSubmit = (e) => {
        e.preventDefault();
        const nextErrors = {
            studentCode: isEdit ? '' : validateStudentCode(studentCode),
            dob: validateDob(dob),
            fullName: validateFullName(fullName),
            classId: !classId ? 'Vui lòng chọn lớp học.' : '',
        };
        setErrors(nextErrors);
        setFormError('');

        if (nextErrors.studentCode || nextErrors.dob || nextErrors.fullName || nextErrors.classId) {
            return;
        }

        const isoDob = parseValidDobToIso(dob);
        const helpers = { setFieldErrors: setErrors, setFormError };

        if (isEdit) {
            if (!isDirty) return;
            const initialIsoDob = parseValidDobToIso(
                student.dobDisplay && student.dobDisplay !== '—' ? student.dobDisplay : ''
            );
            const patch = {};
            if (fullName.trim() !== student.fullName) patch.fullName = fullName.trim();
            if (isoDob && isoDob !== initialIsoDob) patch.dateOfBirth = isoDob;
            if (String(classId) !== String(student.classId)) patch.classId = classId;
            onUpdate(patch, helpers);
        } else {
            onCreate(
                {
                    studentCode: studentCode.trim().toUpperCase(),
                    fullName: fullName.trim(),
                    dateOfBirth: isoDob,
                    classId,
                },
                helpers
            );
        }
    };

    const hasFieldErrors = Boolean(
        errors.studentCode || errors.dob || errors.fullName || errors.classId
    );

    return (
        <>
            <div
                className="fixed inset-0 z-50 flex items-center justify-center bg-text-primary/50 p-4"
                role="dialog"
                aria-modal="true"
                aria-labelledby="student-modal-title"
                onClick={(e) => {
                    if (e.target === e.currentTarget) handleDismiss();
                }}
            >
                <div className="bg-surface border border-border-strong rounded-lg sm:rounded-md w-full max-w-xl p-6 shadow-xl flex flex-col gap-5 max-h-[85vh] overflow-y-auto">
                    {/* Header */}
                    <div className="flex items-center justify-between gap-4 pb-3 border-b border-border">
                        <h2
                            id="student-modal-title"
                            className="font-headline text-headline-md text-text-primary"
                        >
                            {isEdit ? 'Sửa hồ sơ học sinh' : 'Tạo hồ sơ học sinh'}
                        </h2>
                        <button
                            type="button"
                            disabled={isSubmitting}
                            onClick={handleDismiss}
                            aria-label="Đóng"
                            className="w-10 h-10 rounded flex items-center justify-center text-text-primary hover:bg-soft-blue cursor-pointer shrink-0 disabled:opacity-50"
                        >
                            <X className="w-5 h-5" />
                        </button>
                    </div>

                    {formError && (
                        <div
                            role="alert"
                            className="px-4 py-3 rounded bg-danger-soft border border-danger/30 text-on-danger-soft font-body text-body-md"
                        >
                            {formError}
                        </div>
                    )}

                    <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-4">
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                            <label className="flex flex-col gap-1.5">
                                <span className="font-label text-label-md text-text-primary">
                                    {isEdit ? 'Mã học sinh' : 'Mã học sinh *'}
                                </span>
                                <input
                                    type="text"
                                    value={studentCode}
                                    readOnly={isEdit}
                                    placeholder="VD: AT200106"
                                    onChange={(e) => {
                                        if (isEdit) return;
                                        const upper = e.target.value.toUpperCase();
                                        setStudentCode(upper);
                                        if (errors.studentCode && !validateStudentCode(upper)) {
                                            setErrors((p) => ({ ...p, studentCode: '' }));
                                        }
                                    }}
                                    onBlur={() => {
                                        if (!isEdit) {
                                            setErrors((p) => ({
                                                ...p,
                                                studentCode: validateStudentCode(studentCode),
                                            }));
                                        }
                                    }}
                                    className={
                                        isEdit
                                            ? 'h-control-height px-3.5 rounded border border-border-strong bg-soft-blue font-body text-body-md tabular-nums text-text-primary outline-none cursor-default'
                                            : 'h-control-height px-3.5 rounded border border-border-strong bg-surface font-body text-body-md tabular-nums text-text-primary focus:border-2 focus:border-primary-navy focus:ring-0 outline-none'
                                    }
                                />
                                {errors.studentCode && (
                                    <span className="font-label text-label-sm text-danger-strong">
                                        {errors.studentCode}
                                    </span>
                                )}
                            </label>

                            <label className="flex flex-col gap-1.5">
                                <span className="font-label text-label-md text-text-primary">Ngày sinh *</span>
                                <input
                                    type="text"
                                    value={dob}
                                    placeholder="DD/MM/YYYY"
                                    onChange={(e) => {
                                        const val = e.target.value;
                                        setDob(val);
                                        if (errors.dob && !validateDob(val)) {
                                            setErrors((p) => ({ ...p, dob: '' }));
                                        }
                                    }}
                                    onBlur={() => setErrors((p) => ({ ...p, dob: validateDob(dob) }))}
                                    className="h-control-height px-3.5 rounded border border-border-strong bg-surface font-body text-body-md tabular-nums text-text-primary focus:border-2 focus:border-primary-navy focus:ring-0 outline-none"
                                />
                                {errors.dob && (
                                    <span className="font-label text-label-sm text-danger-strong">{errors.dob}</span>
                                )}
                            </label>
                        </div>

                        <label className="flex flex-col gap-1.5">
                            <span className="font-label text-label-md text-text-primary">Họ và tên *</span>
                            <input
                                type="text"
                                value={fullName}
                                placeholder="Nhập họ và tên học sinh"
                                onChange={(e) => {
                                    const val = e.target.value;
                                    setFullName(val);
                                    if (errors.fullName && !validateFullName(val)) {
                                        setErrors((p) => ({ ...p, fullName: '' }));
                                    }
                                }}
                                onBlur={() => setErrors((p) => ({ ...p, fullName: validateFullName(fullName) }))}
                                className="h-control-height px-3.5 rounded border border-border-strong bg-surface font-body text-body-md text-text-primary focus:border-2 focus:border-primary-navy focus:ring-0 outline-none"
                            />
                            {errors.fullName && (
                                <span className="font-label text-label-sm text-danger-strong">
                                    {errors.fullName}
                                </span>
                            )}
                        </label>

                        <label className="flex flex-col gap-1.5">
                            <span className="font-label text-label-md text-text-primary">Lớp *</span>
                            <select
                                value={classId}
                                onChange={(e) => {
                                    const nextId = e.target.value;
                                    setClassId(nextId);
                                    setErrors((p) => ({
                                        ...p,
                                        classId: nextId ? '' : 'Vui lòng chọn lớp học.',
                                    }));
                                }}
                                className="h-control-height px-3.5 rounded border border-border-strong bg-surface font-body text-body-md text-text-primary truncate whitespace-nowrap overflow-hidden focus:border-2 focus:border-primary-navy focus:ring-0 outline-none cursor-pointer"
                            >
                                <option value="">-- Chọn lớp học --</option>
                                {classes.map((cls) => {
                                    const code = cls.classCode ?? cls.code ?? '';
                                    const label = code ? `${cls.name} · ${code}` : cls.name;
                                    return (
                                        <option key={cls.id} value={String(cls.id)}>
                                            {label}
                                        </option>
                                    );
                                })}
                            </select>
                            {errors.classId && (
                                <span className="font-label text-label-sm text-danger-strong">
                                    {errors.classId}
                                </span>
                            )}
                        </label>

                        <div
                            role="alert"
                            className="flex items-center gap-3 px-4 py-3 rounded bg-info-soft border border-info/30 text-on-info-soft"
                        >
                            <AlertCircle className="w-5 h-5 shrink-0" />
                            <span className="font-body text-body-strong">
                                {isEdit
                                    ? 'Thay đổi lớp sẽ cập nhật danh sách điểm danh và sổ điểm theo lớp mới.'
                                    : 'Mã học sinh là duy nhất; sau khi tạo có thể liên kết với tài khoản phụ huynh ở mục Liên kết.'}
                            </span>
                        </div>

                        <div className="flex items-center justify-end gap-3 pt-2 border-t border-border">
                            <button
                                type="button"
                                disabled={isSubmitting}
                                onClick={handleDismiss}
                                className={SECONDARY_BTN}
                            >
                                Hủy
                            </button>
                            <button
                                type="submit"
                                disabled={isSubmitting || (isEdit && !isDirty) || hasFieldErrors}
                                className="h-control-height px-5 rounded bg-primary-blue text-on-primary-blue hover:bg-primary-blue-hover font-body text-body-strong transition-colors duration-state-change cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                            >
                                {isSubmitting ? 'Đang lưu...' : isEdit ? 'Lưu thay đổi' : 'Lưu hồ sơ'}
                            </button>
                        </div>
                    </form>
                </div>
            </div>

            <UnsavedChangesModal
                isOpen={discardOpen}
                title="Bỏ thay đổi chưa lưu?"
                description="Dữ liệu bạn vừa nhập sẽ không được lưu lại."
                continueLabel="Tiếp tục"
                discardLabel="Hủy bỏ"
                onContinue={() => setDiscardOpen(false)}
                onDiscard={() => {
                    setDiscardOpen(false);
                    onClose();
                }}
            />
        </>
    );
}