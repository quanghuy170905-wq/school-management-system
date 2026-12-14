import { AlertCircle, AlertTriangle, CheckCircle2, Search } from 'lucide-react';
import UnsavedChangesModal from '../../../components/UnsavedChangesModal';
import {
    EmptyStateScreen,
    ForbiddenScreen,
    LoadingStateScreen,
    NetworkErrorScreen,
    StatusStateCard,
} from '../../../components/status';
import { SCORE_TYPES, TERMS } from '../../../constants/academicConstants';

const SCORE_COLUMNS = [
    { key: 'TX1', label: 'TX1' },
    { key: 'TX2', label: 'TX2' },
    { key: 'GK', label: 'Giữa kỳ' },
    { key: 'CK', label: 'Cuối kỳ' },
];

export default function TeacherGradesView({
    userName = 'Giáo viên',
    teachingClasses = [],
    availableSubjects = [],
    schoolYearOptions = [],
    activeClassId = '',
    activeSubjectId = '',
    selectedSchoolYear = '',
    selectedTerm = 'HK1',
    searchQuery = '',
    students = [],
    totalStudentsCount = 0,
    initialValues = {},
    draftValues = {},
    cellErrors = {},
    savedCellKeys = {},
    validDirtyCount = 0,
    invalidCount = 0,
    hasUnsavedChanges = false,
    isInitialLoading = false,
    isRefetching = false,
    isSaving = false,
    pageError = null,
    saveBanner = null,
    saveErrorMessage = '',
    isUnsavedModalOpen = false,
    selectClass,
    selectSubject,
    selectSchoolYear,
    selectTerm,
    setSearchQuery,
    handleCellChange,
    handleCellBlur,
    resetChanges,
    saveGrades,
    confirmDiscardChanges,
    cancelDiscardChanges,
    reload,
    goHome,
    logoutToLogin,
}) {
    if (isInitialLoading) {
        return (
            <LoadingStateScreen
                title="Sổ điểm"
                description="Đang tải danh sách học sinh và bảng điểm..."
                columns={['Học sinh', 'TX1', 'TX2', 'Giữa kỳ', 'Cuối kỳ']}
                rowsCount={5}
                showKpis={false}
            />
        );
    }

    if (pageError?.kind === 'forbidden') {
        return (
            <ForbiddenScreen
                userRole="Giáo viên"
                userName={userName}
                targetArea="Sổ điểm môn học"
                onGoHome={goHome}
                onSwitchAccount={logoutToLogin}
            />
        );
    }

    if (pageError?.kind === 'not_found') {
        return (
            <StatusStateCard
                variant="warning"
                badge="HTTP 404 · Not Found"
                title="Không tìm thấy sổ điểm"
                description={
                    pageError.message || 'Lớp hoặc môn học yêu cầu không thuộc phạm vi phân công của bạn.'
                }
                className="p-8"
                primaryAction={{ label: 'Quay về lớp / môn', onClick: goHome }}
                secondaryAction={{ label: 'Thử lại', onClick: reload }}
            />
        );
    }

    if (pageError?.kind === 'network') {
        return <NetworkErrorScreen onRetry={reload} onGoHome={goHome} />;
    }

    if (teachingClasses.length === 0) {
        return (
            <div className="flex flex-col gap-6">
                <div className="flex flex-col gap-1">
                    <h1 className="font-headline text-headline-lg text-text-primary">Sổ điểm</h1>
                    <p className="font-body text-body-md text-text-secondary">
                        Nhập điểm theo môn được phân công, sau đó lưu các ô đã thay đổi.
                    </p>
                </div>

                <EmptyStateScreen
                    title="Sổ điểm môn học"
                    description="Bạn cần được phân công giảng dạy ít nhất một môn học để nhập điểm."
                    showFilters={false}
                    emptyTitle="Chưa có môn được phân công"
                    emptyDescription="Tài khoản của bạn hiện chưa được phân công giảng dạy bộ môn nào."
                    primaryActionLabel="Quay về lớp / môn"
                    secondaryActionLabel="Tải lại"
                    onPrimaryAction={goHome}
                    onReload={reload}
                />
            </div>
        );
    }

    const isBusy = isSaving || isRefetching;
    const isPartialErrorMode = saveBanner?.kind === 'partial' || invalidCount > 0;
    const selectClassName =
        'w-full h-control-height px-3 rounded border border-border-strong bg-surface font-body text-body-md text-text-primary truncate whitespace-nowrap overflow-hidden focus:border-2 focus:border-primary-navy focus:ring-0 outline-none transition-colors duration-state-change cursor-pointer disabled:opacity-60';

    return (
        <div className="flex flex-col gap-6">
            <div className="flex flex-col gap-1">
                <h1 className="font-headline text-headline-lg text-text-primary">Sổ điểm</h1>
                <p className="font-body text-body-md text-text-secondary">
                    Nhập điểm theo môn được phân công, sau đó lưu các ô đã thay đổi.
                </p>
            </div>

            <section className="bg-surface border border-border rounded-md p-5 sm:p-6 flex flex-col gap-5">
                <div className="grid grid-cols-1 md:grid-cols-2 lg:flex lg:flex-wrap lg:items-end gap-3">
                    <label className="flex flex-col gap-1.5 md:col-span-2 lg:flex-1 lg:min-w-[200px]">
                        <span className="font-label text-label-md text-text-primary">
                            Tìm theo tên hoặc mã
                        </span>
                        <div className="relative flex items-center">
                            <Search
                                className="w-5 h-5 text-text-secondary absolute left-3 pointer-events-none"
                                aria-hidden="true"
                            />
                            <input
                                type="search"
                                value={searchQuery}
                                onChange={(e) => setSearchQuery?.(e.target.value)}
                                placeholder="Tìm trong danh sách đã tải"
                                className="w-full h-control-height pl-10 pr-3.5 rounded border border-border-strong bg-surface font-body text-body-md text-text-primary placeholder:text-text-muted focus:border-2 focus:border-primary-navy focus:ring-0 outline-none transition-colors duration-state-change"
                            />
                        </div>
                    </label>

                    <label className="flex flex-col gap-1.5 w-full lg:w-44 min-w-0">
                        <span className="font-label text-label-md text-text-primary">Lớp</span>
                        <select
                            value={activeClassId}
                            onChange={(e) => selectClass?.(e.target.value)}
                            disabled={isBusy}
                            className={selectClassName}
                        >
                            {teachingClasses.map((cls) => (
                                <option key={cls.classId} value={cls.classId}>
                                    {cls.className}
                                </option>
                            ))}
                        </select>
                    </label>

                    <label className="flex flex-col gap-1.5 w-full lg:w-52 min-w-0">
                        <span className="font-label text-label-md text-text-primary">
                            Môn được phân công
                        </span>
                        <select
                            value={activeSubjectId}
                            onChange={(e) => selectSubject?.(e.target.value)}
                            disabled={isBusy}
                            className={selectClassName}
                        >
                            {availableSubjects.map((sub) => (
                                <option key={sub.subjectId} value={sub.subjectId}>
                                    {sub.subjectName}
                                </option>
                            ))}
                        </select>
                    </label>

                    <label className="flex flex-col gap-1.5 w-full lg:w-36 min-w-0">
                        <span className="font-label text-label-md text-text-primary">Năm học</span>
                        <select
                            value={selectedSchoolYear}
                            onChange={(e) => selectSchoolYear?.(e.target.value)}
                            disabled={isBusy}
                            className={selectClassName}
                        >
                            {schoolYearOptions.map((year) => (
                                <option key={year} value={year}>
                                    {year}
                                </option>
                            ))}
                        </select>
                    </label>

                    <label className="flex flex-col gap-1.5 w-full lg:w-28 min-w-0">
                        <span className="font-label text-label-md text-text-primary">Học kỳ</span>
                        <select
                            value={selectedTerm}
                            onChange={(e) => selectTerm?.(e.target.value)}
                            disabled={isBusy}
                            className={selectClassName}
                        >
                            {TERMS.map((term) => (
                                <option key={term} value={term}>
                                    {term}
                                </option>
                            ))}
                        </select>
                    </label>
                </div>

                {saveBanner?.kind === 'saved' && !hasUnsavedChanges && (
                    <div
                        role="status"
                        className="bg-success-soft border border-success/30 text-on-success-soft rounded px-4 py-3 flex items-center gap-2.5"
                    >
                        <CheckCircle2 className="w-5 h-5 text-success shrink-0" aria-hidden="true" />
                        <span className="font-body text-body-strong">
                            Đã lưu thành công {saveBanner.savedCount} ô điểm thay đổi lúc {saveBanner.savedAt}.
                        </span>
                    </div>
                )}

                {saveBanner?.kind === 'partial' && (
                    <div
                        role="alert"
                        className="bg-warning-soft border border-warning/40 text-on-warning-soft rounded px-4 py-3 flex items-start gap-2.5"
                    >
                        <AlertTriangle className="w-5 h-5 text-warning shrink-0 mt-0.5" aria-hidden="true" />
                        <div className="flex flex-col gap-0.5">
                            <span className="font-body text-body-strong">
                                Đã lưu {saveBanner.savedCount} ô hợp lệ; {saveBanner.invalidCount} ô lỗi được giữ
                                nguyên để sửa lại.
                            </span>
                            <span className="font-label text-label-sm">
                                Điểm phải từ 0 đến 10, tối đa 2 chữ số thập phân và không được xóa điểm đã có (ô đã
                                lưu không bị hoàn tác).
                            </span>
                        </div>
                    </div>
                )}

                {saveErrorMessage && (
                    <div
                        role="alert"
                        className="bg-danger-soft border border-danger/30 text-on-danger-soft rounded px-4 py-3 flex items-center gap-2.5"
                    >
                        <AlertCircle className="w-5 h-5 text-danger-strong shrink-0" aria-hidden="true" />
                        <span className="font-body text-body-strong">{saveErrorMessage}</span>
                    </div>
                )}

                {totalStudentsCount === 0 ? (
                    <EmptyStateScreen
                        title="Danh sách sổ điểm"
                        description="Lớp này hiện chưa có học sinh nào để nhập điểm."
                        showFilters={false}
                        emptyTitle="Chưa có học sinh trong lớp"
                        emptyDescription="Lớp học đang chọn chưa có dữ liệu học sinh."
                        primaryActionLabel="Tải lại"
                        secondaryActionLabel="Quay về lớp / môn"
                        onPrimaryAction={reload}
                        onReload={reload}
                    />
                ) : students.length === 0 ? (
                    <EmptyStateScreen
                        title="Kết quả tìm kiếm"
                        description="Không tìm thấy học sinh khớp với từ khóa tìm kiếm."
                        showFilters={false}
                        emptyTitle="Không tìm thấy học sinh phù hợp"
                        emptyDescription={`Không có học sinh nào khớp với "${searchQuery.trim()}".`}
                        primaryActionLabel="Xóa tìm kiếm"
                        secondaryActionLabel="Tải lại"
                        onPrimaryAction={() => setSearchQuery?.('')}
                        onReload={reload}
                    />
                ) : (
                    <div
                        className={`border border-border-strong rounded-md overflow-x-auto bg-surface transition-opacity duration-state-change ${isRefetching ? 'opacity-60 pointer-events-none' : 'opacity-100'
                            }`}
                    >
                        <div className="border border-border-strong rounded-md overflow-x-auto bg-surface">
                            <table className="w-full text-left border-collapse">
                                <thead className="bg-soft-blue border-b border-border-strong">
                                    <tr>
                                        <th
                                            scope="col"
                                            className="md:sticky md:left-0 md:z-10 bg-soft-blue px-5 py-3.5 font-title text-title-md text-text-primary min-w-[200px] whitespace-nowrap"
                                        >
                                            Học sinh
                                        </th>
                                        {SCORE_COLUMNS.map((col) => (
                                            <th
                                                key={col.key}
                                                scope="col"
                                                className="px-4 py-3.5 font-title text-title-md text-text-primary text-center w-36 whitespace-nowrap"
                                            >
                                                {col.label}
                                            </th>
                                        ))}
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-border">
                                    {students.map((student) => {
                                        const studentId = String(student.id);

                                        return (
                                            <tr
                                                key={studentId}
                                                className="group hover:bg-background transition-colors duration-state-change"
                                            >
                                                <td className="md:sticky md:left-0 md:z-10 bg-surface group-hover:bg-background px-5 py-3.5 whitespace-nowrap transition-colors duration-state-change">
                                                    <div className="font-body text-body-strong text-text-primary">
                                                        {student.fullName}
                                                    </div>
                                                    <div className="font-body text-body-md tabular-nums text-text-secondary">
                                                        {student.studentCode || '—'}
                                                    </div>
                                                </td>

                                                {SCORE_TYPES.map((scoreType) => {
                                                    const key = `${studentId}::${scoreType}`;
                                                    const value = draftValues[key] ?? '';
                                                    const init = initialValues[key] ?? '';
                                                    const errorMsg = cellErrors[key] || '';
                                                    const isDirty = value !== init && !errorMsg;
                                                    const isSaved = Boolean(savedCellKeys[key]) && !isDirty && !errorMsg;

                                                    let inputStateClass =
                                                        'border border-border-strong bg-surface text-text-primary focus:border-2 focus:border-primary-navy';
                                                    if (errorMsg) {
                                                        inputStateClass =
                                                            'border-2 border-danger bg-danger-soft text-on-danger-soft focus:border-danger-strong';
                                                    } else if (isDirty) {
                                                        inputStateClass =
                                                            'border border-warning bg-warning-soft text-on-warning-soft focus:border-2 focus:border-primary-navy';
                                                    } else if (isSaved) {
                                                        inputStateClass =
                                                            'border border-success bg-success-soft text-on-success-soft focus:border-2 focus:border-primary-navy';
                                                    }

                                                    return (
                                                        <td key={scoreType} className="px-4 py-3 text-center align-top">
                                                            <div className="inline-flex flex-col items-center gap-1">
                                                                <input
                                                                    type="text"
                                                                    inputMode="decimal"
                                                                    value={value}
                                                                    disabled={isBusy}
                                                                    aria-invalid={Boolean(errorMsg)}
                                                                    aria-label={`Điểm ${scoreType} ${student.fullName}`}
                                                                    onChange={(e) =>
                                                                        handleCellChange?.(studentId, scoreType, e.target.value)
                                                                    }
                                                                    onBlur={() => handleCellBlur?.(studentId, scoreType)}
                                                                    className={`w-20 h-10 px-2 text-center rounded font-body text-body-strong tabular-nums outline-none transition-colors duration-state-change disabled:opacity-60 ${inputStateClass}`}
                                                                />
                                                                {errorMsg && (
                                                                    <span className="font-label text-label-sm text-danger-strong leading-tight max-w-[120px]">
                                                                        {errorMsg}
                                                                    </span>
                                                                )}
                                                            </div>
                                                        </td>
                                                    );
                                                })}
                                            </tr>
                                        );
                                    })}
                                </tbody>
                            </table>
                        </div>
                    </div>
                )}

                {totalStudentsCount > 0 && (
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-2">
                        <div className="min-w-0">
                            {invalidCount > 0 ? (
                                <div
                                    role="alert"
                                    className="inline-flex items-center gap-2 px-3.5 py-2 rounded bg-danger-soft text-on-danger-soft border border-danger/30 font-body text-body-strong"
                                >
                                    <AlertCircle className="w-4 h-4 text-danger-strong shrink-0" aria-hidden="true" />
                                    <span>Còn {invalidCount} ô chưa hợp lệ cần sửa trước khi lưu lại.</span>
                                </div>
                            ) : validDirtyCount > 0 ? (
                                <span className="font-body text-body-strong text-on-warning-soft">
                                    Có {validDirtyCount} ô thay đổi chưa được lưu.
                                </span>
                            ) : saveBanner?.kind === 'saved' ? (
                                <span className="font-body text-body-md text-text-secondary">
                                    Tất cả thay đổi đã được đồng bộ lên máy chủ.
                                </span>
                            ) : null}
                        </div>

                        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 sm:ml-auto">
                            <button
                                type="button"
                                onClick={resetChanges}
                                disabled={isSaving || !hasUnsavedChanges}
                                className="h-control-height w-full sm:w-auto px-5 rounded bg-soft-blue text-text-primary border border-border-strong hover:bg-primary-blue/15 active:border-primary-navy focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-navy font-body text-body-strong inline-flex items-center justify-center transition-colors duration-state-change cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                            >
                                {isPartialErrorMode ? 'Hủy ô lỗi' : 'Hủy thay đổi'}
                            </button>

                            <button
                                type="button"
                                onClick={saveGrades}
                                disabled={isSaving || !hasUnsavedChanges}
                                className="h-control-height w-full sm:w-auto px-5 rounded bg-primary-blue text-on-primary-blue hover:bg-primary-blue-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-navy font-body text-body-strong inline-flex items-center justify-center transition-colors duration-state-change cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                            >
                                {isSaving
                                    ? 'Đang lưu...'
                                    : isPartialErrorMode
                                        ? 'Lưu lại ô lỗi'
                                        : 'Lưu điểm'}
                            </button>
                        </div>
                    </div>
                )}
            </section>

            <UnsavedChangesModal
                isOpen={isUnsavedModalOpen}
                onContinue={cancelDiscardChanges}
                onDiscard={confirmDiscardChanges}
            />
        </div>
    );
}