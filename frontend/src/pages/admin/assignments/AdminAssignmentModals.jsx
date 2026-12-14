import { useEffect, useMemo, useState } from 'react';
import { AlertTriangle, Info, UserCheck, UserMinus, X } from 'lucide-react';
import UnsavedChangesModal from '../../../components/UnsavedChangesModal';

const SECONDARY_BTN =
    'h-control-height px-5 rounded bg-soft-blue text-text-primary border border-border-strong hover:bg-primary-blue/15 font-body text-body-strong transition-colors duration-state-change cursor-pointer disabled:opacity-50';

export default function AdminAssignmentModals({
    activeModal,
    selectedAssignment,
    teachers,
    classes,
    subjects,
    defaultTeacherId,
    defaultClassId,
    isSubmitting,
    onClose,
    onCreate,
    onConfirmRemove,
}) {
    const [teacherId, setTeacherId] = useState('');
    const [classId, setClassId] = useState('');
    const [subjectId, setSubjectId] = useState('');
    const [fieldErrors, setFieldErrors] = useState({});
    const [conflictError, setConflictError] = useState('');
    const [formError, setFormError] = useState('');
    const [discardOpen, setDiscardOpen] = useState(false);

    const isCreate = activeModal === 'create';
    const isRemove = activeModal === 'remove' && Boolean(selectedAssignment);

    // Reset trạng thái mỗi khi mở modal
    useEffect(() => {
        setFieldErrors({});
        setConflictError('');
        setFormError('');
        setDiscardOpen(false);
        if (activeModal === 'create') {
            setTeacherId(defaultTeacherId ? String(defaultTeacherId) : '');
            setClassId(defaultClassId ? String(defaultClassId) : '');
            setSubjectId('');
        }
    }, [activeModal, defaultTeacherId, defaultClassId]);

    const activeTeachers = useMemo(
        () => (teachers || []).filter((t) => t?.isActive !== false),
        [teachers]
    );

    const isDirty = useMemo(() => {
        if (!isCreate) return false;
        return Boolean(
            (teacherId && teacherId !== String(defaultTeacherId || '')) ||
            (classId && classId !== String(defaultClassId || '')) ||
            subjectId
        );
    }, [isCreate, teacherId, classId, subjectId, defaultTeacherId, defaultClassId]);

    const handleDismiss = () => {
        if (isSubmitting) return;
        if (isCreate && isDirty) setDiscardOpen(true);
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

    const clearConflictOnSelectionChange = () => {
        if (conflictError) setConflictError('');
        if (formError) setFormError('');
    };

    const handleCreateSubmit = (e) => {
        e.preventDefault();
        const nextErrors = {
            teacherId: !teacherId ? 'Vui lòng chọn giáo viên.' : '',
            classId: !classId ? 'Vui lòng chọn lớp học.' : '',
            subjectId: !subjectId ? 'Vui lòng chọn môn học.' : '',
        };
        setFieldErrors(nextErrors);
        setConflictError('');
        setFormError('');

        if (nextErrors.teacherId || nextErrors.classId || nextErrors.subjectId) return;

        onCreate(
            { teacherId, classId, subjectId },
            { setConflictError, setFormError }
        );
    };

    return (
        <>
            <div
                className="fixed inset-0 z-50 flex items-center justify-center bg-text-primary/50 p-4"
                role="dialog"
                aria-modal="true"
                aria-labelledby="assignment-modal-title"
                onClick={(e) => {
                    if (e.target === e.currentTarget) handleDismiss();
                }}
            >
                {isCreate && (
                    <div className="bg-surface border border-border-strong rounded-lg sm:rounded-md w-full max-w-lg p-6 shadow-xl flex flex-col gap-5 max-h-[85vh] overflow-y-auto">
                        {/* Header A-06-CREATE */}
                        <div className="flex items-start justify-between gap-4 pb-3 border-b border-border">
                            <div className="flex items-center gap-3">
                                <div className="w-10 h-10 rounded-full bg-soft-blue text-on-soft-blue border border-border-strong flex items-center justify-center shrink-0">
                                    <UserCheck className="w-5 h-5" />
                                </div>
                                <div className="flex flex-col gap-0.5">
                                    <h2
                                        id="assignment-modal-title"
                                        className="font-headline text-headline-md text-text-primary"
                                    >
                                        Tạo phân công giảng dạy
                                    </h2>
                                    <p className="font-body text-body-md text-text-secondary">
                                        Gán giáo viên phụ trách lớp và môn học
                                    </p>
                                </div>
                            </div>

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

                        {formError && !conflictError && (
                            <div
                                role="alert"
                                className="px-4 py-3 rounded bg-danger-soft border border-danger/30 text-on-danger-soft font-body text-body-md"
                            >
                                {formError}
                            </div>
                        )}

                        <form onSubmit={handleCreateSubmit} noValidate className="flex flex-col gap-4">
                            <label className="flex flex-col gap-1.5">
                                <span className="font-label text-label-md text-text-primary">Giáo viên *</span>
                                <select
                                    value={teacherId}
                                    onChange={(e) => {
                                        setTeacherId(e.target.value);
                                        setFieldErrors((p) => ({ ...p, teacherId: '' }));
                                        clearConflictOnSelectionChange();
                                    }}
                                    className={`h-control-height px-3.5 rounded bg-surface font-body text-body-md text-text-primary truncate whitespace-nowrap overflow-hidden outline-none cursor-pointer ${fieldErrors.teacherId
                                            ? 'border-2 border-danger focus:border-danger'
                                            : 'border border-border-strong focus:border-2 focus:border-primary-navy'
                                        }`}
                                >
                                    <option value="">-- Chọn giáo viên --</option>
                                    {activeTeachers.map((t) => (
                                        <option key={t.id} value={String(t.id)}>
                                            {t.email ? `${t.fullName} · ${t.email}` : t.fullName}
                                        </option>
                                    ))}
                                </select>
                                {fieldErrors.teacherId && (
                                    <span className="font-label text-label-sm text-danger-strong">
                                        {fieldErrors.teacherId}
                                    </span>
                                )}
                            </label>

                            <label className="flex flex-col gap-1.5">
                                <span className="font-label text-label-md text-text-primary">Lớp *</span>
                                <select
                                    value={classId}
                                    onChange={(e) => {
                                        setClassId(e.target.value);
                                        setFieldErrors((p) => ({ ...p, classId: '' }));
                                        clearConflictOnSelectionChange();
                                    }}
                                    className={`h-control-height px-3.5 rounded bg-surface font-body text-body-md text-text-primary truncate whitespace-nowrap overflow-hidden outline-none cursor-pointer ${fieldErrors.classId
                                            ? 'border-2 border-danger focus:border-danger'
                                            : 'border border-border-strong focus:border-2 focus:border-primary-navy'
                                        }`}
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
                                {fieldErrors.classId && (
                                    <span className="font-label text-label-sm text-danger-strong">
                                        {fieldErrors.classId}
                                    </span>
                                )}
                            </label>

                            <label className="flex flex-col gap-1.5">
                                <span className="font-label text-label-md text-text-primary">Môn học *</span>
                                <select
                                    value={subjectId}
                                    onChange={(e) => {
                                        setSubjectId(e.target.value);
                                        setFieldErrors((p) => ({ ...p, subjectId: '' }));
                                        clearConflictOnSelectionChange();
                                    }}
                                    className={`h-control-height px-3.5 rounded bg-surface font-body text-body-md text-text-primary truncate whitespace-nowrap overflow-hidden outline-none cursor-pointer ${fieldErrors.subjectId
                                            ? 'border-2 border-danger focus:border-danger'
                                            : 'border border-border-strong focus:border-2 focus:border-primary-navy'
                                        }`}
                                >
                                    <option value="">-- Chọn môn học --</option>
                                    {subjects.map((sub) => (
                                        <option key={sub.id} value={String(sub.id)}>
                                            {sub.name}
                                        </option>
                                    ))}
                                </select>
                                {fieldErrors.subjectId && (
                                    <span className="font-label text-label-sm text-danger-strong">
                                        {fieldErrors.subjectId}
                                    </span>
                                )}
                            </label>

                            {/* Callout lỗi trùng 409 hoặc hướng dẫn mặc định */}
                            {conflictError ? (
                                <div
                                    role="alert"
                                    className="flex items-start gap-3 px-4 py-3 rounded bg-danger-soft border border-danger/30 text-on-danger-soft"
                                >
                                    <AlertTriangle className="w-5 h-5 shrink-0 mt-0.5" />
                                    <span className="font-body text-body-strong">{conflictError}</span>
                                </div>
                            ) : (
                                <div
                                    role="alert"
                                    className="flex items-start gap-3 px-4 py-3 rounded bg-info-soft border border-info/30 text-on-info-soft"
                                >
                                    <Info className="w-5 h-5 shrink-0 mt-0.5" />
                                    <span className="font-body text-body-md">
                                        Mỗi tổ hợp Giáo viên – Lớp – Môn học chỉ được phân công một lần. Giáo viên được
                                        phân công có quyền nhập điểm và điểm danh cho lớp môn này.
                                    </span>
                                </div>
                            )}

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
                                    disabled={isSubmitting || Boolean(conflictError)}
                                    className="h-control-height px-5 rounded bg-primary-blue text-on-primary-blue hover:bg-primary-blue-hover font-body text-body-strong transition-colors duration-state-change cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                                >
                                    {isSubmitting ? 'Đang lưu...' : 'Lưu phân công'}
                                </button>
                            </div>
                        </form>
                    </div>
                )}

                {isRemove && (
                    <div className="bg-surface border border-border-strong rounded-lg sm:rounded-md w-full max-w-lg p-6 shadow-xl flex flex-col gap-5 max-h-[85vh] overflow-y-auto">
                        {/* Header A-06-REMOVE */}
                        <div className="flex items-start justify-between gap-4 pb-3 border-b border-border">
                            <div className="flex items-center gap-3">
                                <div className="w-10 h-10 rounded-full bg-danger-soft text-on-danger-soft border border-danger/30 flex items-center justify-center shrink-0">
                                    <UserMinus className="w-5 h-5" />
                                </div>
                                <div className="flex flex-col gap-0.5">
                                    <h2
                                        id="assignment-modal-title"
                                        className="font-headline text-headline-md text-text-primary"
                                    >
                                        Gỡ phân công giảng dạy?
                                    </h2>
                                    <p className="font-body text-body-md text-text-secondary">
                                        Thu hồi quyền phụ trách lớp môn của giáo viên
                                    </p>
                                </div>
                            </div>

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

                        {/* Hộp tóm tắt 3 cột */}
                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 bg-background border border-border rounded p-3.5">
                            <div className="flex flex-col gap-0.5">
                                <span className="font-label text-label-sm text-text-secondary">Giáo viên</span>
                                <span className="font-body text-body-strong text-text-primary">
                                    {selectedAssignment.teacherName}
                                </span>
                            </div>
                            <div className="flex flex-col gap-0.5">
                                <span className="font-label text-label-sm text-text-secondary">Lớp</span>
                                <span className="font-body text-body-md text-text-primary">
                                    {selectedAssignment.className}
                                </span>
                            </div>
                            <div className="flex flex-col gap-0.5">
                                <span className="font-label text-label-sm text-text-secondary">Môn học</span>
                                <span className="font-body text-body-md text-text-primary">
                                    {selectedAssignment.subjectName}
                                </span>
                            </div>
                        </div>

                        {/* Cảnh báo tác động */}
                        <div
                            role="alert"
                            className="flex items-start gap-3 px-4 py-3 rounded bg-danger-soft border border-danger/30 text-on-danger-soft"
                        >
                            <AlertTriangle className="w-5 h-5 shrink-0 mt-0.5" />
                            <span className="font-body text-body-md">
                                Sau khi gỡ phân công, giáo viên sẽ không thể nhập điểm hoặc điểm danh cho lớp môn
                                này. Điểm số và dữ liệu đã lưu vẫn được giữ nguyên.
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
                                type="button"
                                disabled={isSubmitting}
                                onClick={() => onConfirmRemove({ setFormError })}
                                className="h-control-height px-5 rounded bg-danger-strong text-on-danger-strong hover:bg-danger font-body text-body-strong transition-colors duration-state-change cursor-pointer disabled:opacity-50"
                            >
                                {isSubmitting ? 'Đang gỡ...' : 'Xác nhận gỡ phân công'}
                            </button>
                        </div>
                    </div>
                )}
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