import {
    EmptyStateScreen,
    ForbiddenScreen,
    LoadingStateScreen,
    NetworkErrorScreen,
} from '../../../components/status';

export default function TeacherClassesView({
    userName = 'Giáo viên',
    classes = [],
    selectedClassId = '',
    isLoading = false,
    pageError = null,
    onReload,
    onOpenStudents,
    onOpenGrades,
    onGoHome,
    onSwitchAccount,
}) {
    if (isLoading) {
        return (
            <LoadingStateScreen
                title="Lớp / môn được phân công"
                description="Đang tải danh sách lớp và môn được phân công..."
                columns={['Lớp học', 'Mã lớp', 'Môn phụ trách', 'Vai trò', 'Thao tác']}
                rowsCount={3}
                showKpis={false}
            />
        );
    }

    if (pageError?.kind === 'forbidden') {
        return (
            <ForbiddenScreen
                userRole="Giáo viên"
                userName={userName}
                targetArea="Lớp / môn được phân công"
                onGoHome={onGoHome}
                onSwitchAccount={onSwitchAccount}
            />
        );
    }

    if (pageError?.kind === 'network') {
        return <NetworkErrorScreen onRetry={onReload} onGoHome={onGoHome} />;
    }

    return (
        <div className="flex flex-col gap-6">
            <div className="flex flex-col gap-1">
                <h1 className="font-headline text-headline-lg text-text-primary">
                    Lớp / môn được phân công
                </h1>
                <p className="font-body text-body-md text-text-secondary text-pretty">
                    Chọn lớp để xem học sinh và thực hiện công việc theo phân công.
                </p>
            </div>

            {classes.length === 0 ? (
                <EmptyStateScreen
                    title="Danh sách lớp phụ trách"
                    description="Các lớp bạn được phân công giảng dạy hoặc chủ nhiệm sẽ hiển thị tại đây."
                    showFilters={false}
                    emptyTitle="Chưa được phân công"
                    emptyDescription="Tài khoản của bạn hiện chưa được phân công lớp chủ nhiệm hoặc môn giảng dạy nào."
                    primaryActionLabel="Tải lại"
                    secondaryActionLabel="Tải lại"
                    onPrimaryAction={onReload}
                    onReload={onReload}
                />
            ) : (
                <div className="flex flex-col gap-4">
                    {classes.map((cls) => {
                        const isSelected = String(cls.classId) === String(selectedClassId);
                        const hasSubjects = cls.subjects.length > 0;
                        const subjectLine = hasSubjects
                            ? cls.subjects.map((s) => s.subjectName).join('  ·  ')
                            : 'Lớp chủ nhiệm (chưa phân công môn giảng dạy)';

                        return (
                            <section
                                key={cls.classId}
                                className={`bg-surface rounded-md p-5 sm:p-6 flex flex-col gap-4 border transition-colors duration-state-change ${isSelected ? 'border-primary-blue' : 'border-border'
                                    }`}
                            >
                                <div className="flex items-center justify-between gap-4 flex-wrap">
                                    <div className="flex items-center gap-3 flex-wrap">
                                        <h2 className="font-headline text-headline-md text-text-primary">
                                            {cls.className}
                                        </h2>

                                        {cls.classCode && (
                                            <span className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-info-soft text-on-info-soft border border-info/30 font-mono text-mono-sm">
                                                {cls.classCode}
                                            </span>
                                        )}

                                        {cls.isHomeroom && (
                                            <span className="inline-flex items-center px-3 py-1 rounded-full bg-success-soft text-on-success-soft border border-success/25 font-label text-label-sm">
                                                Lớp chủ nhiệm
                                            </span>
                                        )}
                                    </div>

                                    {hasSubjects && (
                                        <span className="font-label text-label-sm text-text-secondary">
                                            {cls.subjects.length} môn phụ trách
                                        </span>
                                    )}
                                </div>

                                <p className="font-body text-body-md text-text-secondary text-pretty">
                                    {subjectLine}
                                </p>

                                <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 pt-1">
                                    <button
                                        type="button"
                                        onClick={() => onOpenStudents?.(cls)}
                                        className="h-control-height w-full sm:w-auto px-5 rounded bg-soft-blue text-text-primary border border-border-strong hover:bg-primary-blue/15 active:border-primary-navy focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-navy font-body text-body-strong inline-flex items-center justify-center transition-colors duration-state-change cursor-pointer"
                                    >
                                        Xem học sinh
                                    </button>

                                    {hasSubjects && (
                                        <button
                                            type="button"
                                            onClick={() => onOpenGrades?.(cls)}
                                            className="h-control-height w-full sm:w-auto px-5 rounded bg-primary-blue text-on-primary-blue hover:bg-primary-blue-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-navy font-body text-body-strong inline-flex items-center justify-center transition-colors duration-state-change cursor-pointer"
                                        >
                                            Mở sổ điểm
                                        </button>
                                    )}
                                </div>
                            </section>
                        );
                    })}
                </div>
            )}
        </div>
    );
}