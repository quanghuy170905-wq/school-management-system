import { useEffect, useMemo, useRef } from 'react';
import { useNavigate, useOutletContext } from 'react-router-dom';
import ParentAnnouncementsView from './ParentAnnouncementsView';

/**
 * Container điều phối trạng thái xem/đọc thông báo cho màn hình `P-07 · Thông báo lớp`.
 *
 * Luồng 2 tầng:
 * 1. Vừa truy cập màn hình `P-07` (hoặc đổi con): đánh dấu `seen` toàn bộ danh sách để ẩn badge đỏ ở tab & nút 3 sọc.
 * 2. Bấm (active) từng thẻ: đánh dấu `read` riêng thẻ đó để tắt dấu chấm đỏ + icon chuông.
 * 3. Thoát khỏi tab `P-07` hoặc chuyển sang lớp khác: đánh dấu `read` các thẻ đã hiển thị trong phiên.
 *
 * @returns {import('react').JSX.Element} Giao diện danh sách thông báo lớp của học sinh đang chọn.
 */
export default function ParentAnnouncementsPage() {
  const navigate = useNavigate();
  const outletContext = useOutletContext() || {};

  const {
    students = [],
    selectedStudent = null,
    isLoadingStudents = false,
    studentsError = null,
    announcements = [],
    isLoadingAnnouncements = false,
    announcementsError = null,
    readIds = new Set(),
    onSelectStudent,
    onReload,
    onMarkAnnouncementsSeen,
    onMarkAnnouncementsRead,
    onSwitchAccount,
  } = outletContext;

  const activeClassId = selectedStudent?.classId || '';
  const isLoading = Boolean(isLoadingStudents || isLoadingAnnouncements);
  const error = studentsError || announcementsError || null;

  const announcementIds = useMemo(
    () => announcements.map((item) => String(item?.id ?? '')).filter(Boolean),
    [announcements]
  );

  // 1. Vào tab P-07 -> đánh dấu đã thấy danh sách để tắt vòng tròn đỏ trên tab & icon 3 sọc
  useEffect(() => {
    if (isLoading || !activeClassId || announcementIds.length === 0) {
      return;
    }

    onMarkAnnouncementsSeen?.(activeClassId, announcementIds);
  }, [isLoading, activeClassId, announcementIds, onMarkAnnouncementsSeen]);

  // 2. Thoát khỏi tab P-07 hoặc đổi sang lớp khác -> đánh dấu đã đọc để lần sau mở lại không còn chuông
  const mountedAtRef = useRef(Date.now());

  useEffect(() => {
    mountedAtRef.current = Date.now();
  }, []);

  useEffect(() => {
    if (isLoading || !activeClassId || announcementIds.length === 0) {
      return undefined;
    }

    const capturedClassId = activeClassId;
    const capturedIds = [...announcementIds];

    return () => {
      // Bỏ qua cleanup tức thời do React 19 StrictMode giả lập unmount lúc vừa mount
      if (Date.now() - mountedAtRef.current < 250) {
        return;
      }
      onMarkAnnouncementsRead?.(capturedClassId, capturedIds);
    };
  }, [isLoading, activeClassId, announcementIds, onMarkAnnouncementsRead]);

  /**
   * Đánh dấu một thẻ thông báo đã đọc khi phụ huynh bấm chọn (active) thẻ.
   *
   * @param {string} announcementId ID thông báo vừa bấm.
   * @returns {void}
   */
  function handleActivateAnnouncement(announcementId) {
    if (!activeClassId || !announcementId) {
      return;
    }
    onMarkAnnouncementsRead?.(activeClassId, [String(announcementId)]);
  }

  /**
   * Quay về màn hình chính của phân hệ Phụ huynh (`P-01`).
   *
   * @returns {void}
   */
  function handleGoHome() {
    navigate('/parent/students');
  }

  return (
    <ParentAnnouncementsView
      students={students}
      selectedStudent={selectedStudent}
      items={announcements}
      readIds={readIds}
      isLoading={isLoading}
      error={error}
      onSelectStudent={onSelectStudent}
      onActivateAnnouncement={handleActivateAnnouncement}
      onRetry={onReload}
      onGoHome={handleGoHome}
      onSwitchAccount={onSwitchAccount}
    />
  );
}