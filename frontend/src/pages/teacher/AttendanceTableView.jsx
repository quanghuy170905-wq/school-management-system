import { ATTENDANCE_OPTIONS } from "../../constants/attendance";
import { control } from "./attendanceStyles";

export default function AttendanceTableView({ data, baseline, drafts, busy, needsReconcile, recordDate, onEdit }) {
  return (
      <div
        className="overflow-x-auto border border-border rounded-lg"
        role="region"
        aria-label="Bảng điểm danh"
        tabIndex={0}
      >
        <table className="w-full min-w-[456px] table-fixed border-separate border-spacing-0 text-left">
          <caption className="text-left p-3 text-body-md text-text-secondary">Ngày đang xem: {recordDate.split('-').reverse().join('/')}</caption>
          <colgroup><col className="w-32"/><col className="w-36"/><col/></colgroup>
          <thead className="bg-background">
            <tr>
              <th
                scope="col"
                className="sticky left-0 z-10 bg-background p-3 border-b border-border text-body-strong"
              >
                Học sinh
              </th>
              <th
                scope="col"
                className="p-3 border-b border-border text-body-strong"
              >
                Mã học sinh
              </th>
              <th
                scope="col"
                className="p-3 border-b border-border text-body-strong"
              >
                Trạng thái
              </th>
            </tr>
          </thead>
          <tbody>
            {data.students.map((student) => {
              const id = String(student.id);
              const changed = Object.hasOwn(drafts, id);
              return (
                <tr
                  key={id}
                  className={changed ? "bg-warning-soft" : "bg-surface"}
                >
                  <th
                    scope="row"
                    className="sticky left-0 z-10 bg-surface w-32 max-w-32 break-words p-3 border-b border-border text-body-strong"
                  >
                    {student.fullName}
                  </th>
                  <td className="p-3 border-b border-border text-body-md">
                    {student.studentCode}
                  </td>
                  <td className="p-3 border-b border-border text-body-md">
                    <select
                      className={`${control} w-40`}
                      aria-label={`Điểm danh ${student.fullName}`}
                      value={changed ? drafts[id] : baseline[id] || ""}
                      disabled={busy || needsReconcile}
                      onChange={(event) => onEdit(id, event.target.value)}
                    >
                      <option value="">Chưa ghi nhận</option>
                      {ATTENDANCE_OPTIONS.map((item) => (
                        <option key={item.value} value={item.value}>
                          {item.label}
                        </option>
                      ))}
                    </select>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
  );
}
