import { ClipboardCheck } from "lucide-react";
import { EmptyStateScreen } from "../../components/status";
import QueryState from "../../features/academic/QueryState";
import AttendanceTableView from "./AttendanceTableView";
import { primary, secondary } from "./attendanceStyles";

export default function AttendanceEditorView(props) {
  if (props.query)
    return (
      <QueryState {...props.query} onAccessLost={props.onAccessLost}>
        {props.query.data && (
          <props.Editor
            key={props.query.key}
            {...props.editorProps}
            data={props.query.data}
          />
        )}
      </QueryState>
    );
  const {
    data,
    baseline,
    drafts,
    pending,
    busy,
    recordDate,
    invalidDateFilter,
    error,
    message,
    needsReconcile,
    onEdit,
    onFillUnrecorded,
    onDiscard,
    onSave,
    onReconcile,
    onAccessLost,
  } = props;
  if (
    error &&
    (error.status === 403 ||
      error.status === 404 ||
      ["FORBIDDEN", "NOT_FOUND"].includes(error.code))
  )
    return <QueryState error={error} onAccessLost={onAccessLost} />;
  if (!data.students.length)
    return (
      <EmptyStateScreen
        title=""
        description=""
        className="[&>div:first-child]:hidden"
        showFilters={false}
        emptyTitle="Lớp chưa có học sinh"
        emptyDescription="Chưa thể ghi điểm danh khi chưa có danh sách học sinh."
        primaryActionLabel="Tải lại phân công"
        onPrimaryAction={onAccessLost}
        onReload={onAccessLost}
      />
    );
  return (
    <div
      className="bg-surface border border-border rounded-xl p-4 md:p-6 flex flex-col gap-4"
      aria-busy={busy}
    >
      <div className="flex flex-wrap justify-between items-center gap-4">
        <div>
          <h2 className="text-headline-md font-semibold flex items-center gap-2">
            <ClipboardCheck size={24} aria-hidden="true" />
            Danh sách điểm danh
          </h2>
          <p className="text-body-md text-text-secondary">
            {data.students.length} học sinh · {pending} thay đổi chưa lưu
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            className={secondary}
            disabled={busy || needsReconcile}
            onClick={onFillUnrecorded}
          >
            Đánh dấu ô trống có mặt
          </button>
          <button
            className={secondary}
            disabled={busy || !pending}
            onClick={onDiscard}
          >
            Hủy thay đổi
          </button>
          <button
            className={primary}
            disabled={busy || !pending || needsReconcile || invalidDateFilter}
            onClick={onSave}
          >
            {busy ? "Đang xử lý…" : `Lưu điểm danh (${pending})`}
          </button>
        </div>
      </div>
      {message && (
        <p
          role="status"
          className="bg-info-soft border border-info/30 text-on-info-soft rounded-md px-4 py-3 text-body-md"
        >
          {message}
        </p>
      )}
      {error && (
        <div
          role="alert"
          className="bg-danger-soft border border-danger/30 text-on-danger-soft rounded-md px-4 py-3 text-body-md"
        >
          <p>
            {error.message ||
              "Chưa xác nhận được kết quả lưu. Hãy đối chiếu dữ liệu trước khi gửi lại."}
          </p>
          {error.fields?.map((field, i) => (
            <p key={i}>
              {field.field}: {field.message}
            </p>
          ))}
        </div>
      )}
      {needsReconcile && (
        <div className="bg-warning-soft border border-warning/30 rounded-md p-4 flex flex-wrap items-center gap-4">
          <p className="text-body-md text-on-warning-soft">
            Kết quả lưu chưa được xác nhận. Nháp được giữ lại; cần đọc lại đúng
            lớp/ngày trước khi lưu tiếp.
          </p>
          <button className={secondary} disabled={busy} onClick={onReconcile}>
            Đối chiếu dữ liệu
          </button>
        </div>
      )}
      <AttendanceTableView
        data={data} baseline={baseline} drafts={drafts} busy={busy}
        needsReconcile={needsReconcile} recordDate={recordDate} onEdit={onEdit}
      />
      <p className="text-body-md text-text-secondary">
        Ô “Chưa ghi nhận” không tự động được tính là có mặt. Chỉ lưu các học
        sinh đã thay đổi trạng thái.
      </p>
    </div>
  );
}
