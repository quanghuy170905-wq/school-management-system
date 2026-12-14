import { Search } from 'lucide-react';
import {
    EmptyStateScreen,
    ForbiddenScreen,
    LoadingStateScreen,
    NetworkErrorScreen,
    StatusStateCard,
} from '../../../components/status';

const STUDENTS_TABLE_COLUMNS = ['Mã học sinh', 'Họ và tên', 'Thao tác'];

export default function TeacherStudentsView({
    userName = 'Giáo viên',
    availableClasses = [],
    selectedClass = null,
    activeClassId = '',
    students = [],
    totalStudentsCount = 0,
    searchQuery = '',
    isInitialLoading = false,
    isRefetching = false,
    pageError = null,
    onSelectClass,
    onChangeSearch,
    onOpenGrades,
    onReload,
    onGoHome,
    onSwitchAccount,
}) {
    if (isInitialLoading) {
        return (
            <LoadingStateScreen
                title="Học sinh"
                description="Đang tải danh sách học sinh của lớp..."
                columns={STUDENTS_TABLE_COLUMNS}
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
                targetArea="Danh sách học sinh"
                onGoHome={onGoHome}
                onSwitchAccount={onSwitchAccount}
            />
        );
    }

    if (pageError?.kind === 'not_found') {
        return (
            <StatusStateCard
                variant="warning"
                badge="HTTP 404 · Not Found"
                title="Không tìm thấy lớp học"
                description={pageError.message || 'Lớp học yêu cầu không tồn tại hoặc ngoài phạm vi phân công.'}
                className="p-8"
                primaryAction={{
                    label: 'Quay về danh sách lớp',
                    onClick: onGoHome,
                }}
                secondaryAction={{
                    label: 'Thử lại',
                    onClick: onReload,
                }}
            />
        );
    }

    if (pageError?.kind === 'network') {
        return <NetworkErrorScreen onRetry={onReload} onGoHome={onGoHome} />;
    }

    if (availableClasses.length === 0) {
        return (
            <div className="flex flex-col gap-6">
                <div className="flex flex-col gap-1">
                    <h1 className="font-headline text-headline-lg text-text-primary">Học sinh</h1>
                    <p className="font-body text-body-md text-text-secondary">
                        Danh sách học sinh của lớp đang chọn.
                    </p>
                </div>

                <EmptyStateScreen
                    title="Danh sách học sinh"
                    description="Bạn cần được phân công giảng dạy hoặc chủ nhiệm để xem danh sách học sinh."
                    showFilters={false}
                    emptyTitle="Chưa được phân công lớp nào"
                    emptyDescription="Tài khoản của bạn hiện chưa có lớp chủ nhiệm hoặc lớp giảng dạy."
                    primaryActionLabel="Quay về lớp / môn"
                    secondaryActionLabel="Tải lại"
                    onPrimaryAction={onGoHome}
                    onReload={onReload}
                />
            </div>
        );
    }

    const canOpenGrades = Boolean(selectedClass && selectedClass.subjects.length > 0);
    const hasSearchKeyword = searchQuery.trim().length > 0;

    return (
        <div className="flex flex-col gap-6">
            <div className="flex flex-col gap-1">
                <h1 className="font-headline text-headline-lg text-text-primary">Học sinh</h1>
                <p className="font-body text-body-md text-text-secondary">
                    Danh sách học sinh của lớp đang chọn.
                </p>
            </div>

            <section className="bg-surface border border-border rounded-md p-5 sm:p-6 flex flex-col gap-5">
                <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
                    <div className="flex flex-col sm:flex-row sm:items-end gap-4 flex-1">
                        <label className="flex flex-col gap-1.5 w-full sm:w-72">
                            <span className="font-label text-label-md text-text-primary">Lớp</span>
                            <select
                                value={activeClassId}
                                disabled={isRefetching}
                                onChange={(event) => onSelectClass?.(event.target.value)}
                                className="h-control-height px-3.5 rounded border border-border-strong bg-surface font-body text-body-strong text-text-primary focus:border-2 focus:border-primary-navy focus:ring-0 outline-none transition-colors duration-state-change cursor-pointer disabled:opacity-60"
                            >
                                {availableClasses.map((cls) => (
                                    <option key={cls.classId} value={cls.classId}>
                                        {cls.classCode ? `${cls.className} · ${cls.classCode}` : cls.className}
                                    </option>
                                ))}
                            </select>
                        </label>

                        <label className="flex flex-col gap-1.5 flex-1 min-w-0 sm:min-w-[260px] sm:max-w-md">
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
                                    onChange={(event) => onChangeSearch?.(event.target.value)}
                                    placeholder="Tìm trong danh sách đã tải"
                                    className="w-full h-control-height pl-10 pr-3.5 rounded border border-border-strong bg-surface font-body text-body-md text-text-primary placeholder:text-text-muted focus:border-2 focus:border-primary-navy focus:ring-0 outline-none transition-colors duration-state-change"
                                />
                            </div>
                        </label>
                    </div>

                    <span className="font-label text-label-sm text-text-secondary shrink-0">
                        {isRefetching
                            ? 'Đang tải danh sách...'
                            : hasSearchKeyword
                                ? `Tìm thấy ${students.length}/${totalStudentsCount} học sinh`
                                : `Sĩ số: ${totalStudentsCount} học sinh`}
                    </span>
                </div>

                {totalStudentsCount === 0 ? (
                    <EmptyStateScreen
                        title="Danh sách học sinh"
                        description="Lớp này hiện chưa có hồ sơ học sinh nào."
                        showFilters={false}
                        emptyTitle="Chưa có học sinh trong lớp"
                        emptyDescription="Lớp đang chọn chưa được thêm học sinh vào danh sách."
                        primaryActionLabel="Tải lại"
                        secondaryActionLabel="Quay về lớp / môn"
                        onPrimaryAction={onReload}
                        onReload={onReload}
                    />
                ) : students.length === 0 ? (
                    <EmptyStateScreen
                        title="Kết quả tìm kiếm"
                        description="Không có học sinh nào khớp với từ khóa vừa nhập."
                        showFilters={false}
                        emptyTitle="Không tìm thấy học sinh phù hợp"
                        emptyDescription={`Không có học sinh nào khớp với "${searchQuery.trim()}".`}
                        primaryActionLabel="Xóa tìm kiếm"
                        secondaryActionLabel="Tải lại"
                        onPrimaryAction={() => onChangeSearch?.('')}
                        onReload={onReload}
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
                                            className="md:sticky md:left-0 md:z-10 bg-soft-blue px-5 py-3.5 font-title text-title-md text-text-primary w-48 whitespace-nowrap"
                                        >
                                            Mã học sinh
                                        </th>
                                        <th
                                            scope="col"
                                            className="px-5 py-3.5 font-title text-title-md text-text-primary whitespace-nowrap"
                                        >
                                            Họ và tên
                                        </th>
                                        {canOpenGrades && (
                                            <th
                                                scope="col"
                                                className="px-5 py-3.5 font-title text-title-md text-text-primary text-right w-56 whitespace-nowrap"
                                            >
                                                Thao tác
                                            </th>
                                        )}
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-border">
                                    {students.map((student) => (
                                        <tr
                                            key={student.id}
                                            className="group hover:bg-background transition-colors duration-state-change"
                                        >
                                            <td className="md:sticky md:left-0 md:z-10 bg-surface group-hover:bg-background px-5 py-3.5 font-body text-body-strong tabular-nums text-text-primary whitespace-nowrap transition-colors duration-state-change">
                                                {student.studentCode || '—'}
                                            </td>

                                            <td className="px-5 py-3.5 font-body text-body-strong text-text-primary whitespace-nowrap">
                                                {student.fullName}
                                            </td>

                                            {canOpenGrades && (
                                                <td className="px-5 py-3.5 text-right whitespace-nowrap">
                                                    <button
                                                        type="button"
                                                        onClick={() => onOpenGrades?.(student)}
                                                        className="h-control-height px-4 rounded bg-soft-blue text-text-primary border border-border-strong hover:bg-primary-blue/15 active:border-primary-navy focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-navy font-body text-body-strong transition-colors duration-state-change inline-flex items-center justify-center cursor-pointer"
                                                    >
                                                        Mở sổ điểm
                                                    </button>
                                                </td>
                                            )}
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    </div>
                )}
            </section>
        </div>
    );
}