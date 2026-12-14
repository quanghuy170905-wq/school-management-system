/**
 * Định dạng timestamp ISO 8601 UTC sang giờ Việt Nam (`DD/MM/YYYY · HH:mm`).
 *
 * @param {string | undefined} isoString Chuỗi thời gian ISO 8601 từ API.
 * @returns {string} Chuỗi ngày giờ hiển thị hoặc `'—'` nếu không hợp lệ.
 */
function formatAnnouncementTimestamp(isoString) {
  if (!isoString) {
    return '—';
  }

  const parsed = new Date(isoString);
  if (Number.isNaN(parsed.getTime())) {
    return String(isoString);
  }

  const formatter = new Intl.DateTimeFormat('vi-VN', {
    timeZone: 'Asia/Ho_Chi_Minh',
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  });

  const parts = formatter.formatToParts(parsed);
  const map = Object.fromEntries(parts.map((part) => [part.type, part.value]));
  return `${map.day}/${map.month}/${map.year} · ${map.hour}:${map.minute}`;
}

/**
 * Lấy 2 chữ cái viết tắt của tên học sinh cho avatar thẻ thông tin.
 *
 * @param {string | undefined} fullName Họ tên học sinh.
 * @returns {string} Hai ký tự viết tắt.
 */
function getStudentInitials(fullName) {
  const parts = String(fullName || '')
    .trim()
    .split(/\s+/)
    .filter(Boolean);

  if (parts.length === 0) {
    return 'HS';
  }
  if (parts.length === 1) {
    return parts[0].slice(0, 2).toUpperCase();
  }
  return `${parts[parts.length - 2].charAt(0)}${parts[parts.length - 1].charAt(0)}`.toUpperCase();
}

/**
 * Xác định thông báo có nhãn "Quan trọng" hay không.
 *
 * @param {Record<string, unknown>} item Bản ghi thông báo.
 * @returns {boolean} `true` nếu thông báo ở mức quan trọng.
 */
function isImportantAnnouncement(item) {
  if (item?.isImportant === true) {
    return true;
  }
  const tag = String(item?.priority ?? item?.category ?? '').toUpperCase();
  return tag === 'IMPORTANT' || tag === 'QUAN_TRONG';
}

/**
 * Giao diện thuần cho nội dung chính màn hình `P-07 · Thông báo lớp`.
 *
 * @param {object} props Props từ `ParentAnnouncementsPage`.
 * @param {Array<Record<string, any>>} props.students Danh sách học sinh liên kết.
 * @param {Record<string, any> | null} props.selectedStudent Học sinh đang chọn.
 * @param {Array<Record<string, any>>} props.items Danh sách thông báo của lớp.
 * @param {Set<string>} props.readIds Tập ID thông báo đã đọc chi tiết.
 * @param {boolean} props.isLoading Cờ đang tải dữ liệu.
 * @param {{ kind: 'forbidden' | 'not_found' | 'server', message: string } | null} props.error Lỗi tải dữ liệu nếu có.
 * @param {(studentId: string) => void} [props.onSelectStudent] Callback đổi học sinh đang xem.
 * @param {(announcementId: string) => void} [props.onActivateAnnouncement] Callback khi bấm vào thẻ thông báo.
 * @param {() => void} [props.onRetry] Callback thử tải lại dữ liệu.
 * @param {() => void} [props.onGoHome] Callback quay về `P-01`.
 * @param {() => void} [props.onSwitchAccount] Callback đổi tài khoản.
 * @returns {import('react').JSX.Element} Nội dung chính bên trong `<main>`.
 */
export default function ParentAnnouncementsView({
  students = [],
  selectedStudent = null,
  items = [],
  readIds = new Set(),
  isLoading = false,
  error = null,
  onSelectStudent,
  onActivateAnnouncement,
  onRetry,
  onGoHome,
  onSwitchAccount,
}) {
  const unreadBellCount = items.reduce((count, item) => {
    const id = String(item?.id ?? '');
    return id && !readIds.has(id) ? count + 1 : count;
  }, 0);

  return (
    <div className="flex flex-col gap-6">
      {/* Tiêu đề trang */}
      <div className="flex items-start justify-between gap-4 flex-wrap">
        <div className="flex flex-col gap-1">
          <h1 className="font-headline text-headline-lg text-text-primary">Thông báo lớp</h1>
          <p className="font-body text-body-md text-text-secondary">
            Tin tức và nhắc việc từ giáo viên chủ nhiệm lớp đang theo dõi.
          </p>
        </div>

        {!isLoading && !error && unreadBellCount > 0 && (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-danger-soft text-on-danger-soft font-label text-label-sm">
            <span className="w-2 h-2 rounded-full bg-danger-strong" aria-hidden="true" />
            <span>{unreadBellCount} thông báo chưa đọc</span>
          </span>
        )}
      </div>

      {/* Trạng thái lỗi 403 / 404 / 500 */}
      {error && (
        <section
          role="alert"
          className="bg-surface border border-border-strong rounded-md p-6 flex flex-col gap-4 max-w-2xl"
        >
          <div className="flex items-start gap-3">
            <span
              className="material-symbols-outlined text-[24px] text-danger-strong shrink-0 mt-0.5"
              aria-hidden="true"
            >
              {error.kind === 'forbidden' ? 'lock' : 'error'}
            </span>
            <div className="flex flex-col gap-1">
              <h2 className="font-headline text-headline-md text-text-primary">
                {error.kind === 'forbidden'
                  ? 'Không có quyền truy cập'
                  : error.kind === 'not_found'
                    ? 'Không tìm thấy dữ liệu'
                    : 'Không tải được thông báo lớp'}
              </h2>
              <p className="font-body text-body-md text-text-secondary">{error.message}</p>
            </div>
          </div>

          <div className="flex items-center gap-3 flex-wrap">
            {error.kind === 'server' && (
              <button
                type="button"
                onClick={onRetry}
                className="h-control-height px-4 rounded bg-primary-blue hover:bg-primary-blue-hover text-on-primary-blue font-label text-label-md transition-colors duration-state-change cursor-pointer"
              >
                Thử lại
              </button>
            )}
            <button
              type="button"
              onClick={onGoHome}
              className="h-control-height px-4 rounded border border-border-strong bg-surface hover:bg-soft-blue/40 hover:border-primary-blue text-text-primary font-label text-label-md transition-colors duration-state-change cursor-pointer"
            >
              Quay về trang chính
            </button>
            {error.kind === 'forbidden' && (
              <button
                type="button"
                onClick={onSwitchAccount}
                className="h-control-height px-4 rounded border border-border-strong bg-surface hover:bg-soft-blue/40 hover:border-primary-blue text-text-primary font-label text-label-md transition-colors duration-state-change cursor-pointer"
              >
                Đổi tài khoản
              </button>
            )}
          </div>
        </section>
      )}

      {/* Trạng thái đang tải */}
      {!error && isLoading && (
        <div className="flex flex-col gap-4" aria-busy="true" aria-label="Đang tải thông báo lớp">
          <div className="h-24 rounded-md bg-surface border border-border animate-pulse" />
          <div className="h-36 rounded-md bg-surface border border-border animate-pulse" />
          <div className="h-36 rounded-md bg-surface border border-border animate-pulse" />
        </div>
      )}

      {/* Phụ huynh chưa có học sinh liên kết */}
      {!error && !isLoading && students.length === 0 && (
        <section className="bg-surface border border-border rounded-md p-8 flex flex-col items-center text-center gap-3">
          <span
            className="material-symbols-outlined text-[36px] text-text-muted"
            aria-hidden="true"
          >
            school
          </span>
          <h2 className="font-headline text-headline-md text-text-primary">
            Chưa có học sinh liên kết
          </h2>
          <p className="font-body text-body-md text-text-secondary max-w-md">
            Chưa có học sinh liên kết. Vui lòng liên hệ nhà trường để được cập nhật hồ sơ con.
          </p>
        </section>
      )}

      {/* Thẻ học sinh đang xem + danh sách thông báo */}
      {!error && !isLoading && selectedStudent && (
        <>
          <section
            aria-label="Thông tin học sinh đang xem"
            className="bg-surface border border-border rounded-md p-5 flex flex-col md:flex-row md:items-center justify-between gap-4"
          >
            <div className="flex items-center gap-4">
              <div className="w-11 h-11 rounded-full bg-soft-blue text-on-soft-blue flex items-center justify-center font-title text-title-md shrink-0">
                {getStudentInitials(selectedStudent.fullName)}
              </div>
              <div className="flex flex-col gap-0.5">
                <div className="flex items-center gap-2.5 flex-wrap">
                  <h2 className="font-headline text-headline-md text-text-primary">
                    {selectedStudent.fullName}
                  </h2>
                  <span className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-soft-blue text-on-soft-blue font-label text-label-sm">
                    Đang theo dõi
                  </span>
                </div>
                <p className="font-mono text-mono-sm text-text-primary">
                  {[
                    selectedStudent.studentCode,
                    selectedStudent.className,
                    selectedStudent.classCode,
                  ]
                    .filter(Boolean)
                    .join(' · ')}
                </p>
              </div>
            </div>

            <label className="flex flex-col gap-1.5 min-w-[280px]">
              <span className="font-label text-label-sm text-text-secondary">
                Học sinh đang xem
              </span>
              <select
                value={selectedStudent.id}
                onChange={(event) => onSelectStudent?.(event.target.value)}
                className="h-control-height px-3.5 rounded border border-border-strong bg-surface font-body text-body-strong text-text-primary focus:border-2 focus:border-primary-navy focus:ring-0 outline-none transition-colors duration-state-change cursor-pointer"
              >
                {students.map((student) => (
                  <option key={student.id} value={student.id}>
                    {student.studentCode
                      ? `${student.fullName} · ${student.studentCode}`
                      : student.fullName}
                  </option>
                ))}
              </select>
            </label>
          </section>

          {items.length === 0 ? (
            <section className="bg-surface border border-border rounded-md p-8 flex flex-col items-center text-center gap-3">
              <span
                className="material-symbols-outlined text-[36px] text-text-muted"
                aria-hidden="true"
              >
                campaign
              </span>
              <h2 className="font-headline text-headline-md text-text-primary">Chưa có dữ liệu</h2>
              <p className="font-body text-body-md text-text-secondary max-w-md">
                Lớp hiện chưa có thông báo mới từ giáo viên chủ nhiệm.
              </p>
            </section>
          ) : (
            <section aria-label="Danh sách thông báo lớp" className="flex flex-col gap-4">
              {items.map((item) => {
                const itemId = String(item?.id ?? '');
                const isUnread = itemId !== '' && !readIds.has(itemId);
                const important = isImportantAnnouncement(item);
                const authorLabel = item?.authorName || item?.createdByName || 'Giáo viên chủ nhiệm';

                return (
                  <article
                    key={itemId}
                    role="button"
                    tabIndex={0}
                    aria-pressed={!isUnread}
                    onClick={() => onActivateAnnouncement?.(itemId)}
                    onKeyDown={(event) => {
                      if (event.key === 'Enter' || event.key === ' ') {
                        event.preventDefault();
                        onActivateAnnouncement?.(itemId);
                      }
                    }}
                    className={[
                      'group bg-surface rounded-md p-6 flex flex-col gap-3 cursor-pointer transition-all duration-state-change',
                      'hover:bg-soft-blue/40 hover:border-primary-blue hover:shadow-sm active:bg-soft-blue/70',
                      'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-navy',
                      isUnread ? 'border border-border-strong' : 'border border-border',
                    ].join(' ')}
                  >
                    <div className="flex items-center justify-between gap-4 flex-wrap">
                      <div className="flex items-center gap-2 flex-wrap">
                        {isUnread && (
                          <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-danger-soft text-on-danger-soft font-label text-label-sm">
                            <span
                              className="w-2 h-2 rounded-full bg-danger-strong"
                              aria-hidden="true"
                            />
                            <span
                              className="material-symbols-outlined text-[15px] text-danger-strong"
                              style={{ fontVariationSettings: "'FILL' 1" }}
                              aria-hidden="true"
                            >
                              notifications_active
                            </span>
                            <span>Mới</span>
                          </span>
                        )}

                        {important ? (
                          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-info-soft text-on-info-soft font-label text-label-sm">
                            Quan trọng
                          </span>
                        ) : (
                          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-soft-blue text-on-soft-blue font-label text-label-sm">
                            Thông báo lớp
                          </span>
                        )}

                        <span className="font-mono text-mono-sm text-text-secondary">
                          {formatAnnouncementTimestamp(item?.createdAt)}
                        </span>
                      </div>

                      <div className="flex items-center gap-3">
                        {isUnread && (
                          <span className="font-label text-label-sm text-primary-blue opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100 transition-opacity duration-state-change">
                            Bấm để đánh dấu đã đọc
                          </span>
                        )}
                        <span className="font-label text-label-sm text-text-secondary">
                          {authorLabel}
                        </span>
                      </div>
                    </div>

                    <h3 className="font-headline text-headline-md text-text-primary group-hover:text-primary-navy transition-colors duration-state-change">
                      {item?.title}
                    </h3>

                    <p className="font-body text-body-md text-text-primary w-full text-pretty whitespace-pre-line">
                      {item?.content}
                    </p>
                  </article>
                );
              })}
            </section>
          )}
        </>
      )}
    </div>
  );
}