import { CheckCircle2, Search, UserPlus, X } from 'lucide-react';
import { EmptyStateScreen } from '../../../components/status';
import AdminStudentModals from './AdminStudentModals';

/**
 * Giao diện thuần cho màn hình `A-04 · Hồ sơ học sinh` (Quản trị viên).
 *
 * @param {object} props Props từ `AdminStudentsPage`.
 * @returns {import('react').JSX.Element} Nội dung chính bên trong `<main>` của `AdminLayout`.
 */
export default function AdminStudentsView({
    students,
    classes,
    searchInput,
    classFilter,
    onSearchInputChange,
    onClassFilterChange,
    onResetFilters,
    onReload,
    isRefetching,
    toastMessage,
    onClearToast,
    activeModal,
    selectedStudent,
    isSubmitting,
    onOpenCreate,
    onOpenEdit,
    onCloseModal,
    onCreate,
    onUpdate,
}) {
    const hasFilters = Boolean(searchInput.trim() || classFilter);

    return (
        <div className="flex flex-col gap-6">
            <div className="flex flex-col gap-1">
                <h1 className="font-headline text-headline-lg text-text-primary">Hồ sơ học sinh</h1>
                <p className="font-body text-body-md text-text-secondary">
                    Quản lý mã học sinh, họ tên, ngày sinh và lớp.
                </p>
            </div>

            {toastMessage && (
                <div
                    role="status"
                    className="flex items-center justify-between gap-3 px-4 py-3 rounded bg-success-soft border border-success/30 text-on-success-soft"
                >
                    <div className="flex items-center gap-2.5 text-body-strong">
                        <CheckCircle2 className="w-5 h-5 shrink-0" />
                        <span>{toastMessage}</span>
                    </div>
                    <button
                        type="button"
                        onClick={onClearToast}
                        aria-label="Đóng thông báo"
                        className="p-1 rounded hover:bg-success/10 cursor-pointer"
                    >
                        <X className="w-4 h-4" />
                    </button>
                </div>
            )}

            <section className="bg-surface border border-border rounded-md p-6 flex flex-col gap-5">
                <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
                    <div className="flex flex-col sm:flex-row sm:items-end gap-4 flex-1">
                        <label className="flex flex-col gap-1.5 flex-1 sm:max-w-md">
                            <span className="font-label text-label-md text-text-primary">Tìm học sinh</span>
                            <div className="relative flex items-center">
                                <Search className="w-5 h-5 text-text-secondary absolute left-3 pointer-events-none" />
                                <input
                                    type="search"
                                    value={searchInput}
                                    onChange={(e) => onSearchInputChange(e.target.value)}
                                    placeholder="Nhập tên hoặc mã học sinh"
                                    className="w-full h-control-height pl-10 pr-3.5 rounded border border-border-strong bg-surface font-body text-body-md text-text-primary placeholder:text-text-muted focus:border-2 focus:border-primary-navy focus:ring-0 outline-none transition-colors duration-state-change"
                                />
                            </div>
                        </label>

                        <label className="flex flex-col gap-1.5 w-full sm:w-64">
                            <span className="font-label text-label-md text-text-primary">Lớp</span>
                            <select
                                value={classFilter}
                                onChange={(e) => onClassFilterChange(e.target.value)}
                                className="h-control-height px-3.5 rounded border border-border-strong bg-surface font-body text-body-md text-text-primary truncate whitespace-nowrap overflow-hidden focus:border-2 focus:border-primary-navy focus:ring-0 outline-none transition-colors duration-state-change cursor-pointer"
                            >
                                <option value="">Tất cả lớp</option>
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
                        </label>
                    </div>

                    <button
                        type="button"
                        onClick={onOpenCreate}
                        className="h-control-height px-5 rounded bg-primary-blue text-on-primary-blue hover:bg-primary-blue-hover active:ring-2 active:ring-primary-navy transition-colors duration-state-change inline-flex items-center justify-center gap-2 cursor-pointer shrink-0"
                    >
                        <UserPlus className="w-5 h-5" />
                        <span className="font-body text-body-strong">Tạo học sinh</span>
                    </button>
                </div>

                <div
                    className={`transition-opacity duration-state-change ${isRefetching ? 'opacity-60 pointer-events-none' : ''
                        }`}
                >
                    {students.length === 0 ? (
                        <EmptyStateScreen
                            title="Danh sách hồ sơ học sinh"
                            description="Quản lý mã học sinh, họ tên, ngày sinh và lớp."
                            showFilters={false}
                            emptyTitle="Không tìm thấy học sinh phù hợp"
                            emptyDescription={
                                hasFilters
                                    ? 'Không có hồ sơ học sinh nào khớp với từ khóa hoặc lớp đang chọn. Hãy thử xóa bộ lọc.'
                                    : 'Chưa có hồ sơ học sinh nào trong hệ thống.'
                            }
                            primaryActionLabel={hasFilters ? 'Xóa bộ lọc' : 'Tạo học sinh'}
                            secondaryActionLabel="Tải lại"
                            onPrimaryAction={hasFilters ? onResetFilters : onOpenCreate}
                            onReload={onReload}
                        />
                    ) : (
                        <div className="border border-border-strong rounded-md overflow-x-auto bg-surface">
                            <table className="w-full text-left border-collapse">
                                <thead className="bg-soft-blue border-b border-border-strong">
                                    <tr>
                                        <th
                                            scope="col"
                                            className="md:sticky md:left-0 md:z-10 bg-soft-blue px-5 py-3.5 font-title text-title-md text-text-primary whitespace-nowrap"
                                        >
                                            Mã học sinh
                                        </th>
                                        <th
                                            scope="col"
                                            className="px-5 py-3.5 font-title text-title-md text-text-primary whitespace-nowrap"
                                        >
                                            Họ và tên
                                        </th>
                                        <th
                                            scope="col"
                                            className="px-5 py-3.5 font-title text-title-md text-text-primary whitespace-nowrap"
                                        >
                                            Ngày sinh
                                        </th>
                                        <th
                                            scope="col"
                                            className="px-5 py-3.5 font-title text-title-md text-text-primary whitespace-nowrap"
                                        >
                                            Lớp
                                        </th>
                                        <th
                                            scope="col"
                                            className="px-5 py-3.5 font-title text-title-md text-text-primary text-center w-36 whitespace-nowrap"
                                        >
                                            Thao tác
                                        </th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-border">
                                    {students.map((item) => (
                                        <tr
                                            key={item.id}
                                            className="group hover:bg-background transition-colors duration-state-change"
                                        >
                                            <td className="md:sticky md:left-0 md:z-10 bg-surface group-hover:bg-background px-5 py-3.5 font-body text-body-md tabular-nums text-text-primary whitespace-nowrap transition-colors duration-state-change">
                                                {item.studentCode}
                                            </td>
                                            <td className="px-5 py-3.5 font-body text-body-strong text-text-primary whitespace-nowrap">
                                                {item.fullName}
                                            </td>
                                            <td className="px-5 py-3.5 font-body text-body-md tabular-nums text-text-primary whitespace-nowrap">
                                                {item.dobDisplay}
                                            </td>
                                            <td className="px-5 py-3.5 font-body text-body-md tabular-nums text-text-primary whitespace-nowrap">
                                                {item.classCode}
                                            </td>
                                            <td className="px-5 py-3.5 text-center whitespace-nowrap">
                                                <button
                                                    type="button"
                                                    onClick={() => onOpenEdit(item)}
                                                    className="h-control-height px-5 rounded bg-soft-blue text-text-primary border border-border-strong hover:bg-primary-blue/15 font-body text-body-strong transition-colors duration-state-change cursor-pointer"
                                                >
                                                    Sửa
                                                </button>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    )}
                </div>
            </section>

            <AdminStudentModals
                activeModal={activeModal}
                student={selectedStudent}
                classes={classes}
                defaultClassId={classFilter}
                isSubmitting={isSubmitting}
                onClose={onCloseModal}
                onCreate={onCreate}
                onUpdate={onUpdate}
            />
        </div>
    );
}