import { useEffect, useMemo, useState } from 'react';
import { AlertCircle, X } from 'lucide-react';
import UnsavedChangesModal from '../../../components/UnsavedChangesModal';

const CLASS_CODE_RE = /^[A-Za-z0-9_-]{2,20}$/;
const SCHOOL_YEAR_RE = /^(\d{4})-(\d{4})$/;

const SECONDARY_BTN =
    'h-control-height px-5 rounded bg-soft-blue text-text-primary border border-border-strong hover:bg-primary-blue/15 font-body text-body-strong transition-colors duration-state-change cursor-pointer disabled:opacity-50';

function validateName(raw) {
    const trimmed = (raw || '').trim();
    if (trimmed.length < 2 || trimmed.length > 100) {
        return 'Vui lòng nhập tên lớp (tối thiểu 2 ký tự).';
    }
    return '';
}

function validateClassCode(raw) {
    const normalized = (raw || '').trim().toUpperCase();
    if (!CLASS_CODE_RE.test(normalized)) {
        return 'Mã lớp chỉ gồm chữ và số, từ 2–20 ký tự.';
    }
    return '';
}

function validateSchoolYear(raw) {
    const trimmed = (raw || '').trim();
    const match = SCHOOL_YEAR_RE.exec(trimmed);
    if (!match || Number(match[2]) <= Number(match[1])) {
        return 'Khóa học phải theo định dạng YYYY-YYYY (năm kết thúc lớn hơn năm bắt đầu).';
    }
    return '';
}

/**
 * Modal Tạo mới (`A-03-CREATE`) và Chỉnh sửa (`A-03-EDIT`) lớp học.
 *
 * @param {object} props Props điều khiển modal từ `AdminClassesView`.
 * @returns {import('react').JSX.Element | null} Modal tương ứng hoặc `null`.
 */
export default function AdminClassModals({
    activeModal,
    classItem,
    classes,
    teachers,
    isSubmitting,
    onClose,
    onCreate,
    onUpdate,
}) {
    const [name, setName] = useState('');
    const [classCode, setClassCode] = useState('');
    const [schoolYear, setSchoolYear] = useState('');
    const [homeroomTeacherId, setHomeroomTeacherId] = useState('');
    const [errors, setErrors] = useState({});
    const [formError, setFormError] = useState('');
    const [discardOpen, setDiscardOpen] = useState(false);

    const isEdit = activeModal === 'edit' && Boolean(classItem);

    useEffect(() => {
        setErrors({});
        setFormError('');
        setDiscardOpen(false);
        if (activeModal === 'create') {
            setName('');
            setClassCode('');
            setSchoolYear('');
            setHomeroomTeacherId('');
        } else if (activeModal === 'edit' && classItem) {
            setName(classItem.name || '');
            setClassCode(classItem.classCode || '');
            setSchoolYear(classItem.schoolYear || '');
            setHomeroomTeacherId(
                classItem.homeroomTeacherId != null ? String(classItem.homeroomTeacherId) : ''
            );
        }
    }, [activeModal, classItem]);

    const busyTeacherMap = useMemo(() => {
        const trimmedYear = schoolYear.trim();
        const map = new Map();
        if (!trimmedYear) return map;
        (classes || []).forEach((c) => {
            if (isEdit && String(c.id) === String(classItem.id)) return;
            if ((c.schoolYear || '').trim() === trimmedYear && c.homeroomTeacherId) {
                map.set(String(c.homeroomTeacherId), c.name || c.classCode);
            }
        });
        return map;
    }, [classes, schoolYear, isEdit, classItem]);

    const availableTeachers = useMemo(() => {
        const currentId = isEdit && classItem?.homeroomTeacherId ? String(classItem.homeroomTeacherId) : '';
        return (teachers || []).filter(
            (t) => t?.isActive !== false || (currentId && String(t.id) === currentId)
        );
    }, [teachers, isEdit, classItem]);

    const isDirty = useMemo(() => {
        if (activeModal === 'create') {
            return Boolean(
                name.trim() || classCode.trim() || schoolYear.trim() || homeroomTeacherId
            );
        }
        if (isEdit) {
            return (
                name.trim() !== (classItem.name || '') ||
                classCode.trim().toUpperCase() !== (classItem.classCode || '').toUpperCase() ||
                schoolYear.trim() !== (classItem.schoolYear || '') ||
                String(homeroomTeacherId) !== String(classItem.homeroomTeacherId || '')
            );
        }
        return false;
    }, [activeModal, isEdit, classItem, name, classCode, schoolYear, homeroomTeacherId]);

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

    const validateTeacher = (teacherId) => {
        if (!teacherId) return 'Vui lòng chọn giáo viên chủ nhiệm.';
        const assignedClass = busyTeacherMap.get(String(teacherId));
        if (assignedClass) {
            return `Giáo viên này đã chủ nhiệm lớp ${assignedClass} trong cùng khóa học.`;
        }
        return '';
    };

    const handleSubmit = (e) => {
        e.preventDefault();
        const nextErrors = {
            name: validateName(name),
            classCode: validateClassCode(classCode),
            schoolYear: validateSchoolYear(schoolYear),
            homeroomTeacherId: validateTeacher(homeroomTeacherId),
        };
        setErrors(nextErrors);
        setFormError('');

        if (
            nextErrors.name ||
            nextErrors.classCode ||
            nextErrors.schoolYear ||
            nextErrors.homeroomTeacherId
        ) {
            return;
        }

        const normalizedPayload = {
            name: name.trim(),
            classCode: classCode.trim().toUpperCase(),
            schoolYear: schoolYear.trim(),
            homeroomTeacherId,
        };

        const helpers = { setFieldErrors: setErrors, setFormError };
        if (isEdit) {
            if (!isDirty) return;
            const patch = {};
            if (normalizedPayload.name !== classItem.name) patch.name = normalizedPayload.name;
            if (normalizedPayload.classCode !== classItem.classCode) {
                patch.classCode = normalizedPayload.classCode;
            }
            if (normalizedPayload.schoolYear !== classItem.schoolYear) {
                patch.schoolYear = normalizedPayload.schoolYear;
            }
            if (String(normalizedPayload.homeroomTeacherId) !== String(classItem.homeroomTeacherId)) {
                patch.homeroomTeacherId = normalizedPayload.homeroomTeacherId;
            }
            onUpdate(patch, helpers);
        } else {
            onCreate(normalizedPayload, helpers);
        }
    };

    const hasFieldErrors = Boolean(
        errors.name || errors.classCode || errors.schoolYear || errors.homeroomTeacherId
    );

    return (
        <>
            <div
                className="fixed inset-0 z-50 flex items-center justify-center bg-text-primary/50 p-4"
                role="dialog"
                aria-modal="true"
                aria-labelledby="class-modal-title"
                onClick={(e) => {
                    if (e.target === e.currentTarget) handleDismiss();
                }}
            >
                <div className="bg-surface border border-border-strong rounded-lg sm:rounded-md w-full max-w-xl p-6 shadow-xl flex flex-col gap-5 max-h-[85vh] overflow-y-auto">
                    {/* Header */}
                    <div className="flex items-center justify-between gap-4 pb-3 border-b border-border">
                        <h2 id="class-modal-title" className="font-headline text-headline-md text-text-primary">
                            {isEdit ? 'Chỉnh sửa lớp học' : 'Tạo lớp học mới'}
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
                        <label className="flex flex-col gap-1.5">
                            <span className="font-label text-label-md text-text-primary">Tên lớp *</span>
                            <input
                                type="text"
                                value={name}
                                placeholder="VD: An toàn K22-1"
                                onChange={(e) => {
                                    const val = e.target.value;
                                    setName(val);
                                    if (errors.name && !validateName(val)) {
                                        setErrors((p) => ({ ...p, name: '' }));
                                    }
                                }}
                                onBlur={() => setErrors((p) => ({ ...p, name: validateName(name) }))}
                                className="h-control-height px-3.5 rounded border border-border-strong bg-surface font-body text-body-md text-text-primary focus:border-2 focus:border-primary-navy focus:ring-0 outline-none"
                            />
                            {errors.name && (
                                <span className="font-label text-label-sm text-danger-strong">{errors.name}</span>
                            )}
                        </label>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                            <label className="flex flex-col gap-1.5">
                                <span className="font-label text-label-md text-text-primary">Mã lớp *</span>
                                <input
                                    type="text"
                                    value={classCode}
                                    placeholder="VD: AT22A"
                                    onChange={(e) => {
                                        const upper = e.target.value.toUpperCase();
                                        setClassCode(upper);
                                        if (errors.classCode && !validateClassCode(upper)) {
                                            setErrors((p) => ({ ...p, classCode: '' }));
                                        }
                                    }}
                                    onBlur={() =>
                                        setErrors((p) => ({ ...p, classCode: validateClassCode(classCode) }))
                                    }
                                    className="h-control-height px-3.5 rounded border border-border-strong bg-surface font-body text-body-md tabular-nums text-text-primary focus:border-2 focus:border-primary-navy focus:ring-0 outline-none"
                                />
                                {errors.classCode && (
                                    <span className="font-label text-label-sm text-danger-strong">
                                        {errors.classCode}
                                    </span>
                                )}
                            </label>

                            <label className="flex flex-col gap-1.5">
                                <span className="font-label text-label-md text-text-primary">Khóa học *</span>
                                <input
                                    type="text"
                                    value={schoolYear}
                                    placeholder="2025-2030"
                                    onChange={(e) => {
                                        const val = e.target.value;
                                        setSchoolYear(val);
                                        setErrors((p) => ({
                                            ...p,
                                            schoolYear: p.schoolYear && !validateSchoolYear(val) ? '' : p.schoolYear,
                                            homeroomTeacherId: '',
                                        }));
                                    }}
                                    onBlur={() =>
                                        setErrors((p) => ({
                                            ...p,
                                            schoolYear: validateSchoolYear(schoolYear),
                                            homeroomTeacherId: homeroomTeacherId
                                                ? validateTeacher(homeroomTeacherId)
                                                : p.homeroomTeacherId,
                                        }))
                                    }
                                    className="h-control-height px-3.5 rounded border border-border-strong bg-surface font-body text-body-md tabular-nums text-text-primary focus:border-2 focus:border-primary-navy focus:ring-0 outline-none"
                                />
                                {errors.schoolYear && (
                                    <span className="font-label text-label-sm text-danger-strong">
                                        {errors.schoolYear}
                                    </span>
                                )}
                            </label>
                        </div>

                        <label className="flex flex-col gap-1.5">
                            <span className="font-label text-label-md text-text-primary">
                                Giáo viên chủ nhiệm *
                            </span>
                            <select
                                value={homeroomTeacherId}
                                onChange={(e) => {
                                    const nextId = e.target.value;
                                    setHomeroomTeacherId(nextId);
                                    setErrors((p) => ({
                                        ...p,
                                        homeroomTeacherId: nextId ? validateTeacher(nextId) : '',
                                    }));
                                }}
                                className="h-control-height px-3.5 rounded border border-border-strong bg-surface font-body text-body-md text-text-primary truncate whitespace-nowrap overflow-hidden focus:border-2 focus:border-primary-navy focus:ring-0 outline-none cursor-pointer"
                            >
                                <option value="">-- Chọn giáo viên chủ nhiệm --</option>
                                {availableTeachers.map((teacher) => {
                                    const idStr = String(teacher.id);
                                    const assignedClass = busyTeacherMap.get(idStr);
                                    const suffix =
                                        teacher.isActive === false
                                            ? ' (Ngừng hoạt động)'
                                            : assignedClass
                                                ? ` (Đã chủ nhiệm ${assignedClass})`
                                                : '';
                                    return (
                                        <option key={idStr} value={idStr} disabled={Boolean(assignedClass)}>
                                            {`${teacher.fullName}${suffix}`}
                                        </option>
                                    );
                                })}
                            </select>
                            {errors.homeroomTeacherId && (
                                <span className="font-label text-label-sm text-danger-strong">
                                    {errors.homeroomTeacherId}
                                </span>
                            )}
                        </label>

                        <div
                            role="alert"
                            className="flex items-center gap-3 px-4 py-3 rounded bg-info-soft border border-info/30 text-on-info-soft"
                        >
                            <AlertCircle className="w-5 h-5 shrink-0" />
                            <span className="font-body text-body-strong">
                                Chọn giáo viên chưa chủ nhiệm lớp khác cùng khóa học.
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
                                {isSubmitting ? 'Đang lưu...' : isEdit ? 'Lưu thay đổi' : 'Tạo lớp học'}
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