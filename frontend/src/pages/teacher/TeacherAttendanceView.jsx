import UnsavedChangesModal from "../../components/UnsavedChangesModal";
import { EmptyStateScreen, ForbiddenScreen } from "../../components/status";
import AcademicLayout from "../../features/academic/AcademicLayout";
import { control } from "./attendanceStyles";

export default function TeacherAttendanceView({
  user,
  classes,
  selected,
  classId,
  date,
  inputDate,
  today,
  validation,
  dateInvalid,
  logoutError,
  onSelectContext,
  onDateBlur,
  onReload,
  onGoHome,
  onSwitchAccount,
  isModalOpen,
  onContinue,
  onDiscard,
  Editor,
  editorProps,
  busy,
}) {
  return (
    <>
      <AcademicLayout
        title="Điểm danh lớp chủ nhiệm"
        description="Ghi nhận tình trạng học sinh theo từng ngày học. Có thể điểm danh bù các ngày trước."
      >
        {!classes.length ? (
          <EmptyStateScreen
            title=""
            description=""
            className="[&>div:first-child]:hidden"
            showFilters={false}
            emptyTitle="Chưa có lớp chủ nhiệm"
            emptyDescription="Chỉ giáo viên chủ nhiệm được điểm danh. Liên hệ nhà trường để kiểm tra phân công."
            primaryActionLabel="Về danh sách lớp"
            onPrimaryAction={onGoHome}
            onReload={onReload}
          />
        ) : (
          <>
            <div className="bg-surface border border-border rounded-xl p-4 md:p-6 flex flex-wrap items-end gap-4">
              <label className="grid gap-2 w-full md:w-auto">
                <span className="text-body-strong">Lớp chủ nhiệm</span>
                <select
                  aria-label="Lớp chủ nhiệm"
                  className={control}
                  value={classId}
                  disabled={busy}
                  onChange={(event) =>
                    onSelectContext("classId", event.target.value)
                  }
                >
                  {!selected && (
                    <option value={classId}>Lớp ngoài phạm vi chủ nhiệm</option>
                  )}
                  {classes.map((item) => (
                    <option key={item.classId} value={item.classId}>
                      {item.className}
                    </option>
                  ))}
                </select>
              </label>
              <label className="grid gap-2 w-full md:w-auto">
                <span className="text-body-strong">Ngày điểm danh</span>
                <input
                  className={control}
                  type="date"
                  max={today}
                  value={inputDate}
                  disabled={busy}
                  aria-invalid={Boolean(validation)}
                  aria-describedby={
                    validation ? "attendance-date-error" : undefined
                  }
                  onChange={(event) =>
                    onSelectContext("date", event.target.value)
                  }
                  onBlur={onDateBlur}
                />
              </label>
              <p className="text-body-md text-text-secondary">
                Thứ Hai–thứ Sáu, không chọn ngày tương lai.
              </p>
            </div>
            {validation && (
              <p
                id="attendance-date-error"
                role="alert"
                className="bg-danger-soft border border-danger/30 text-on-danger-soft rounded-md px-4 py-3 text-body-md"
              >
                {validation}
                {' '}Dữ liệu bên dưới vẫn thuộc ngày {date.split('-').reverse().join('/')}.
              </p>
            )}
            {!selected ? (
              <ForbiddenScreen
                userRole="Giáo viên"
                userName={user?.fullName || ""}
                targetArea="Điểm danh lớp chủ nhiệm"
                onGoHome={onGoHome}
                onSwitchAccount={onSwitchAccount}
              />
            ) : (
              !dateInvalid && (
                <Editor key={`${classId}:${date}`} {...editorProps} />
              )
            )}
          </>
        )}
        {logoutError && (
          <p role="alert" className="text-body-md text-on-danger-soft">
            {logoutError}
          </p>
        )}
      </AcademicLayout>
      <UnsavedChangesModal
        isOpen={isModalOpen}
        onContinue={onContinue}
        onDiscard={onDiscard}
      />
    </>
  );
}
