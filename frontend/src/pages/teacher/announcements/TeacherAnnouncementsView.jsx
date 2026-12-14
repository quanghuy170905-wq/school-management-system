import { useEffect } from 'react';
import {
    EmptyStateScreen,
    ForbiddenScreen,
    LoadingStateScreen,
    NetworkErrorScreen,
    StatusStateCard,
} from '../../../components/status';

/**
 * Định dạng mốc thời gian ISO 8601 UTC sang giờ Việt Nam (`DD/MM/YYYY · HH:mm`).
 *
 * @param {string | undefined} isoString Chuỗi thời gian ISO 8601.
 * @returns {string} Chuỗi ngày giờ đã định dạng.
 */
function formatAnnouncementTimestamp(isoString) {
    if (!isoString) {
        return '—';
    }

    const parsed = new Date(isoString);
    if (Number.isNaN(parsed.getTime())) {
        return String(isoString);
    }

    const parts = new Intl.DateTimeFormat('vi-VN', {
        timeZone: 'Asia/Ho_Chi_Minh',
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
        hour12: false,
    }).formatToParts(parsed);

    const map = Object.fromEntries(parts.map((part) => [part.type, part.value]));
    return `${map.day}/${map.month}/${map.year} · ${map.hour}:${map.minute}`;
}

/**
 * Giao diện thuần cho màn hình `T-06 · Thông báo lớp` (Giáo viên chủ nhiệm).
 *
 * @param {object} props Props từ `TeacherAnnouncementsPage`.
 * @returns {import('react').JSX.Element} Nội dung chính bên trong `<main>` của `TeacherLayout`.
 */
export default function TeacherAnnouncementsView({
    userName = 'Giáo viên',
    homeroomClasses = [],
    selectedHomeroomClass = null,
    items = [],
    isLoading = false,
    isNotHomeroomTeacher = false,
    pageError = null,
    successMessage = '',
    isCreateModalOpen = false,
    titleInput = '',
    contentInput = '',
    fieldErrors = {},
    submitError = '',
    isSubmitting = false,
    onSelectClass,
    onRetry,
    onGoHome,
    onSwitchAccount,
    onDismissSuccess,
    onOpenCreateModal,
    onCloseCreateModal,
    onChangeTitle,
    onChangeContent,
    onSubmitCreate,
}) {
    useEffect(() => {
        if (!isCreateModalOpen) {
            return undefined;
        }

        /**
         * Đóng hộp thoại soạn thông báo khi nhấn phím Escape.
         *
         * @param {KeyboardEvent} event Sự kiện bàn phím.
         * @returns {void}
         */
        function handleKeyDown(event) {
            if (event.key === 'Escape') {
                onCloseCreateModal?.();
            }
        }

        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, [isCreateModalOpen, onCloseCreateModal]);

    if (isLoading) {
        return (
            <LoadingStateScreen
                title="Thông báo lớp"
                description="Đang tải danh sách thông báo của lớp chủ nhiệm..."
                showFilters={false}
                showKpis={false}
                showTable={false}
            />
        );
    }

    if (isNotHomeroomTeacher || pageError?.kind === 'forbidden') {
        return (
            <ForbiddenScreen
                userRole="Giáo viên"
                userName={userName}
                targetArea="Thông báo lớp chủ nhiệm"
                onGoHome={onGoHome}
                onSwitchAccount={onSwitchAccount}
            />
        );
    }

    if (pageError?.kind === 'not_found') {
        return (
            <StatusStateCard
                variant="warning"
                icon={
                    <svg
                        width="28"
                        height="28"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        aria-hidden="true"
                    >
                        <circle cx="11" cy="11" r="8" />
                        <path d="m21 21-4.3-4.3" />
                        <path d="m9 9 4 4" />
                        <path d="m13 9-4 4" />
                    </svg>
                }
                badge="HTTP 404 · Not Found"
                title="Không tìm thấy lớp chủ nhiệm"
                description={pageError.message || 'Lớp học yêu cầu không tồn tại trong hệ thống.'}
                className="p-8"
                primaryAction={{
                    label: 'Quay về trang chính',
                    onClick: onGoHome,
                }}
                secondaryAction={{
                    label: 'Thử lại',
                    onClick: onRetry,
                }}
            />
        );
    }

    if (pageError?.kind === 'network') {
        return <NetworkErrorScreen onRetry={onRetry} onGoHome={onGoHome} />;
    }

    const hasMultipleClasses = homeroomClasses.length > 1;

    return (
        <div className="flex flex-col gap-6">
            {/* Tiêu đề trang */}
            <div className="flex flex-col gap-1">
                <h1 className="font-headline text-headline-lg text-text-primary">Thông báo lớp</h1>
                <p className="font-body text-body-md text-text-secondary">
                    Đăng và quản lý thông báo gửi tới phụ huynh lớp chủ nhiệm.
                </p>
            </div>

            {/* Thông báo phản hồi sau khi đăng thành công */}
            {successMessage && (
                <div
                    role="status"
                    className="bg-info-soft border border-info/30 text-on-info-soft rounded-md px-4 py-3 flex items-center justify-between gap-3"
                >
                    <div className="flex items-center gap-2.5">
                        <span className="material-symbols-outlined text-[20px] text-info" aria-hidden="true">
                            check_circle
                        </span>
                        <span className="font-body text-body-strong">{successMessage}</span>
                    </div>
                    <button
                        type="button"
                        onClick={onDismissSuccess}
                        aria-label="Đóng thông báo thành công"
                        className="w-8 h-8 rounded hover:bg-info/10 inline-flex items-center justify-center transition-colors duration-state-change cursor-pointer"
                    >
                        <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                            close
                        </span>
                    </button>
                </div>
            )}

            {/* Thẻ lớp chủ nhiệm + Dropdown chọn lớp nằm ngang với nút Đăng thông báo */}
            {selectedHomeroomClass && (
                <section
                    aria-label="Lớp chủ nhiệm đang quản lý"
                    className={[
                        'bg-surface border border-border rounded-md p-5 flex flex-col md:flex-row justify-between gap-4',
                        hasMultipleClasses ? 'md:items-end' : 'md:items-center',
                    ].join(' ')}
                >
                    <div className="flex items-center gap-4">
                        <div className="w-11 h-11 rounded-full bg-soft-blue text-on-soft-blue flex items-center justify-center shrink-0">
                            <span className="material-symbols-outlined text-[22px]" aria-hidden="true">
                                campaign
                            </span>
                        </div>
                        <div className="flex flex-col gap-0.5">
                            <div className="flex items-center gap-2.5 flex-wrap">
                                <h2 className="font-headline text-headline-md text-text-primary">
                                    {selectedHomeroomClass.className}
                                </h2>
                                <span className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-soft-blue text-on-soft-blue font-label text-label-sm">
                                    Giáo viên chủ nhiệm
                                </span>
                            </div>
                            <p className="font-mono text-mono-sm text-text-secondary">
                                Tổng cộng {items.length} thông báo đã đăng
                            </p>
                        </div>
                    </div>

                    <div className="flex items-end gap-3 flex-wrap">
                        {hasMultipleClasses && (
                            <label className="flex flex-col gap-1.5 min-w-[240px]">
                                <span className="font-label text-label-sm text-text-secondary">
                                    Lớp chủ nhiệm
                                </span>
                                <select
                                    value={selectedHomeroomClass.classId}
                                    onChange={(event) => onSelectClass?.(event.target.value)}
                                    className="h-control-height px-3.5 rounded border border-border-strong bg-surface font-body text-body-strong text-text-primary focus:border-2 focus:border-primary-navy focus:ring-0 outline-none transition-colors duration-state-change cursor-pointer"
                                >
                                    {homeroomClasses.map((cls) => (
                                        <option key={cls.classId} value={cls.classId}>
                                            {cls.className}
                                        </option>
                                    ))}
                                </select>
                            </label>
                        )}

                        <button
                            type="button"
                            onClick={onOpenCreateModal}
                            className="h-control-height px-4 rounded bg-primary-blue hover:bg-primary-blue-hover text-on-primary-blue font-label text-label-md inline-flex items-center justify-center gap-2 transition-colors duration-state-change cursor-pointer shrink-0"
                        >
                            <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                                add
                            </span>
                            <span>Đăng thông báo</span>
                        </button>
                    </div>
                </section>
            )}

            {/* Danh sách thông báo đã đăng hoặc trạng thái rỗng */}
            {items.length === 0 ? (
                <EmptyStateScreen
                    title="Danh sách thông báo"
                    description="Lớp chủ nhiệm chưa có thông báo nào được gửi tới phụ huynh."
                    showFilters={false}
                    emptyTitle="Chưa có thông báo lớp"
                    emptyDescription="Bấm nút Đăng thông báo để gửi thông báo đầu tiên tới toàn bộ phụ huynh của lớp."
                    primaryActionLabel="Đăng thông báo"
                    onPrimaryAction={onOpenCreateModal}
                />
            ) : (
                <section aria-label="Danh sách thông báo đã đăng" className="flex flex-col gap-4">
                    {items.map((item) => {
                        const authorLabel = item?.authorName || item?.createdByName || userName;

                        return (
                            <article
                                key={item.id}
                                className="group bg-surface border border-border rounded-md p-6 flex flex-col gap-3 transition-all duration-state-change hover:bg-soft-blue/40 hover:border-primary-blue hover:shadow-sm"
                            >
                                <div className="flex items-center justify-between gap-4 flex-wrap">
                                    <div className="flex items-center gap-2 flex-wrap">
                                        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-soft-blue text-on-soft-blue font-label text-label-sm">
                                            Thông báo lớp
                                        </span>
                                        <span className="font-mono text-mono-sm text-text-secondary">
                                            {formatAnnouncementTimestamp(item.createdAt)}
                                        </span>
                                    </div>
                                    <span className="font-label text-label-sm text-text-secondary">
                                        GVCN {authorLabel}
                                    </span>
                                </div>

                                <h3 className="font-headline text-headline-md text-text-primary group-hover:text-primary-navy transition-colors duration-state-change">
                                    {item.title}
                                </h3>

                                <p className="font-body text-body-md text-text-primary w-full text-pretty whitespace-pre-line">
                                    {item.content}
                                </p>
                            </article>
                        );
                    })}
                </section>
            )}

            {/* Hộp thoại tạo thông báo mới */}
            {isCreateModalOpen && (
                <div
                    className="fixed inset-0 z-50 flex items-center justify-center p-4"
                    role="dialog"
                    aria-modal="true"
                    aria-labelledby="create-announcement-modal-title"
                >
                    <div
                        className="fixed inset-0 bg-text-primary/40"
                        onClick={onCloseCreateModal}
                        aria-hidden="true"
                    />

                    <div className="relative z-10 w-full max-w-xl bg-surface border border-border rounded-md shadow-xl flex flex-col overflow-hidden">
                        {/* Header modal + nút đóng góc cố định 40x40 */}
                        <div className="px-6 py-4 border-b border-border flex items-center justify-between gap-4">
                            <div className="flex flex-col gap-0.5">
                                <h2
                                    id="create-announcement-modal-title"
                                    className="font-headline text-headline-md text-text-primary"
                                >
                                    Đăng thông báo mới
                                </h2>
                                {selectedHomeroomClass && (
                                    <p className="font-label text-label-sm text-text-secondary">
                                        Lớp nhận thông báo: {selectedHomeroomClass.className}
                                    </p>
                                )}
                            </div>

                            <button
                                type="button"
                                onClick={onCloseCreateModal}
                                disabled={isSubmitting}
                                aria-label="Đóng hộp thoại"
                                className="w-10 h-10 rounded border border-border-strong bg-surface hover:bg-soft-blue/40 hover:border-primary-blue text-text-primary inline-flex items-center justify-center transition-colors duration-state-change cursor-pointer shrink-0 disabled:opacity-60"
                            >
                                <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                                    close
                                </span>
                            </button>
                        </div>

                        {/* Form nhập liệu */}
                        <form onSubmit={onSubmitCreate} className="p-6 flex flex-col gap-4" noValidate>
                            {submitError && (
                                <div
                                    role="alert"
                                    className="bg-danger-soft border border-danger/30 text-on-danger-soft rounded px-4 py-3 flex items-start gap-2.5"
                                >
                                    <span
                                        className="material-symbols-outlined text-[20px] text-danger-strong shrink-0 mt-0.5"
                                        aria-hidden="true"
                                    >
                                        error
                                    </span>
                                    <span className="font-body text-body-md">{submitError}</span>
                                </div>
                            )}

                            <div className="flex flex-col gap-1.5">
                                <label
                                    htmlFor="announcement-title-input"
                                    className="font-label text-label-md text-text-primary"
                                >
                                    Tiêu đề thông báo <span className="text-danger-strong">*</span>
                                </label>
                                <input
                                    id="announcement-title-input"
                                    type="text"
                                    maxLength={200}
                                    value={titleInput}
                                    onChange={(event) => onChangeTitle?.(event.target.value)}
                                    placeholder="Ví dụ: Lịch họp phụ huynh giữa học kỳ 1"
                                    aria-invalid={Boolean(fieldErrors.title)}
                                    disabled={isSubmitting}
                                    className={[
                                        'h-control-height px-3.5 rounded bg-surface font-body text-body-md text-text-primary outline-none transition-colors duration-state-change',
                                        fieldErrors.title
                                            ? 'border-2 border-danger-strong'
                                            : 'border border-border-strong focus:border-2 focus:border-primary-navy',
                                    ].join(' ')}
                                />
                                <div className="flex items-center justify-between gap-2">
                                    {fieldErrors.title ? (
                                        <span className="font-label text-label-sm text-danger-strong">
                                            {fieldErrors.title}
                                        </span>
                                    ) : (
                                        <span />
                                    )}
                                    <span className="font-mono text-mono-sm text-text-muted">
                                        {titleInput.trim().length}/200
                                    </span>
                                </div>
                            </div>

                            <div className="flex flex-col gap-1.5">
                                <label
                                    htmlFor="announcement-content-input"
                                    className="font-label text-label-md text-text-primary"
                                >
                                    Nội dung thông báo <span className="text-danger-strong">*</span>
                                </label>
                                <textarea
                                    id="announcement-content-input"
                                    rows={5}
                                    maxLength={2000}
                                    value={contentInput}
                                    onChange={(event) => onChangeContent?.(event.target.value)}
                                    placeholder="Nhập nội dung chi tiết thông báo gửi tới phụ huynh..."
                                    aria-invalid={Boolean(fieldErrors.content)}
                                    disabled={isSubmitting}
                                    className={[
                                        'p-3.5 rounded bg-surface font-body text-body-md text-text-primary outline-none transition-colors duration-state-change resize-y',
                                        fieldErrors.content
                                            ? 'border-2 border-danger-strong'
                                            : 'border border-border-strong focus:border-2 focus:border-primary-navy',
                                    ].join(' ')}
                                />
                                <div className="flex items-center justify-between gap-2">
                                    {fieldErrors.content ? (
                                        <span className="font-label text-label-sm text-danger-strong">
                                            {fieldErrors.content}
                                        </span>
                                    ) : (
                                        <span />
                                    )}
                                    <span className="font-mono text-mono-sm text-text-muted">
                                        {contentInput.trim().length}/2000
                                    </span>
                                </div>
                            </div>

                            {/* Footer nút Hủy (Secondary) + Đăng thông báo (Primary) */}
                            <div className="pt-2 border-t border-border flex items-center justify-end gap-3">
                                <button
                                    type="button"
                                    onClick={onCloseCreateModal}
                                    disabled={isSubmitting}
                                    className="h-control-height px-4 rounded border border-border-strong bg-surface hover:bg-soft-blue/40 hover:border-primary-blue text-text-primary font-label text-label-md transition-colors duration-state-change cursor-pointer disabled:opacity-60"
                                >
                                    Hủy
                                </button>
                                <button
                                    type="submit"
                                    disabled={isSubmitting}
                                    className="h-control-height px-4 rounded bg-primary-blue hover:bg-primary-blue-hover text-on-primary-blue font-label text-label-md inline-flex items-center justify-center gap-2 transition-colors duration-state-change cursor-pointer disabled:opacity-60"
                                >
                                    <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                                        send
                                    </span>
                                    <span>{isSubmitting ? 'Đang đăng...' : 'Đăng thông báo'}</span>
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
}