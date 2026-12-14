import { CheckCircle2, Plus, Search, X } from 'lucide-react';
import { EmptyStateScreen } from '../../../components/status';
import AdminClassModals from './AdminClassModals';

/**
 * Giao diện thuần cho màn hình `A-03 · Lớp học` (Quản trị viên).
 *
 * @param {object} props Props từ `AdminClassesPage`.
 * @returns {import('react').JSX.Element} Nội dung chính bên trong `<main>` của `AdminLayout`.
 */
export default function AdminClassesView({
    classes,
    teachers,
    searchInput,
    onSearchInputChange,
    onResetSearch,
    onReload,
    isRefetching,
    toastMessage,
    onClearToast,
    activeModal,
    selectedClass,
    isSubmitting,
    onOpenCreate,
    onOpenEdit,
    onCloseModal,
    onCreate,
    onUpdate,
}) {
    const hasSearch = Boolean(searchInput.trim());

    return (
        <div className="flex flex-col gap-6">
            <div className="flex flex-col gap-1">
                <h1 className="font-headline text-headline-lg text-text-primary">Lớp học</h1>
                <p className="font-body text-body-md text-text-secondary">
                    Quản lý lớp, khóa học và giáo viên chủ nhiệm.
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
                <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
                    <label className="flex flex-col gap-1.5 flex-1 sm:max-w-md">
                        <span className="font-label text-label-md text-text-primary">Tìm lớp</span>
                        <div className="relative flex items-center">
                            <Search className="w-5 h-5 text-text-secondary absolute left-3 pointer-events-none" />
                            <input
                                type="search"
                                value={searchInput}
                                onChange={(e) => onSearchInputChange(e.target.value)}
                                placeholder="Nhập tên hoặc mã lớp"
                                className="w-full h-control-height pl-10 pr-3.5 rounded border border-border-strong bg-surface font-body text-body-md text-text-primary placeholder:text-text-muted focus:border-2 focus:border-primary-navy focus:ring-0 outline-none transition-colors duration-state-change"
                            />
                        </div>
                    </label>

                    <button
                        type="button"
                        onClick={onOpenCreate}
                        className="h-control-height px-5 rounded bg-primary-blue text-on-primary-blue hover:bg-primary-blue-hover active:ring-2 active:ring-primary-navy transition-colors duration-state-change inline-flex items-center justify-center gap-2 cursor-pointer shrink-0"
                    >
                        <Plus className="w-5 h-5" />
                        <span className="font-body text-body-strong">Tạo lớp</span>
                    </button>
                </div>

                <div
                    className={`transition-opacity duration-state-change ${isRefetching ? 'opacity-60 pointer-events-none' : ''
                        }`}
                >
                    {classes.length === 0 ? (
                        <EmptyStateScreen
                            title="Danh sách lớp học"
                            description="Quản lý lớp, khóa học và giáo viên chủ nhiệm."
                            showFilters={false}
                            emptyTitle="Không tìm thấy lớp học phù hợp"
                            emptyDescription={
                                hasSearch
                                    ? 'Không có lớp học nào khớp với từ khóa tìm kiếm. Hãy thử từ khóa khác hoặc xóa tìm kiếm.'
                                    : 'Chưa có lớp học nào trong hệ thống.'
                            }
                            primaryActionLabel={hasSearch ? 'Xóa tìm kiếm' : 'Tạo lớp'}
                            secondaryActionLabel="Tải lại"
                            onPrimaryAction={hasSearch ? onResetSearch : onOpenCreate}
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
                                            Tên lớp
                                        </th>
                                        <th
                                            scope="col"
                                            className="px-5 py-3.5 font-title text-title-md text-text-primary whitespace-nowrap"
                                        >
                                            Mã lớp
                                        </th>
                                        <th
                                            scope="col"
                                            className="px-5 py-3.5 font-title text-title-md text-text-primary whitespace-nowrap"
                                        >
                                            Khóa học
                                        </th>
                                        <th
                                            scope="col"
                                            className="px-5 py-3.5 font-title text-title-md text-text-primary whitespace-nowrap"
                                        >
                                            Giáo viên chủ nhiệm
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
                                    {classes.map((item) => (
                                        <tr
                                            key={item.id}
                                            className="group hover:bg-background transition-colors duration-state-change"
                                        >
                                            <td className="md:sticky md:left-0 md:z-10 bg-surface group-hover:bg-background px-5 py-3.5 font-body text-body-strong text-text-primary whitespace-nowrap transition-colors duration-state-change">
                                                {item.name}
                                            </td>
                                            <td className="px-5 py-3.5 font-body text-body-md tabular-nums text-text-primary whitespace-nowrap">
                                                {item.classCode}
                                            </td>
                                            <td className="px-5 py-3.5 font-body text-body-md tabular-nums text-text-primary whitespace-nowrap">
                                                {item.schoolYear}
                                            </td>
                                            <td className="px-5 py-3.5 font-body text-body-md text-text-primary whitespace-nowrap">
                                                {item.homeroomTeacherName}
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

            <AdminClassModals
                activeModal={activeModal}
                classItem={selectedClass}
                classes={classes}
                teachers={teachers}
                isSubmitting={isSubmitting}
                onClose={onCloseModal}
                onCreate={onCreate}
                onUpdate={onUpdate}
            />
        </div>
    );
}