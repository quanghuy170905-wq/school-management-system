import { useCallback, useEffect, useState } from 'react';
import { useNavigate, useOutletContext } from 'react-router-dom';
import { useAuth } from '../../../app/AuthContext';
import { createClassAnnouncement, listClassAnnouncements } from '../../../services/announcementService';
import TeacherAnnouncementsView from './TeacherAnnouncementsView';

/**
 * Bản ghi thông báo lớp trả về từ `GET /api/classes/:id/announcements`.
 *
 * @typedef {object} TeacherAnnouncementItem
 * @property {string} id ID thông báo.
 * @property {string} [classId] ID lớp học.
 * @property {string} title Tiêu đề thông báo.
 * @property {string} content Nội dung chi tiết thông báo.
 * @property {string} [priority] Mức độ ưu tiên (`IMPORTANT` / `NORMAL`).
 * @property {string} [category] Nhãn phân loại thông báo.
 * @property {boolean} [isImportant] Cờ đánh dấu thông báo quan trọng.
 * @property {string} [authorName] Tên giáo viên đăng thông báo.
 * @property {string} [createdByName] Tên người tạo thông báo.
 * @property {string} createdAt Thời điểm tạo dạng ISO 8601 UTC.
 */

/**
 * Trạng thái lỗi tải trang của màn hình `T-06`.
 *
 * @typedef {object} TeacherAnnouncementPageError
 * @property {'forbidden' | 'not_found' | 'network'} kind Phân loại lỗi để map sang `components/status`.
 * @property {string} [message] Thông điệp lỗi chi tiết.
 */

/**
 * Sắp xếp danh sách thông báo theo thời gian tạo mới nhất lên đầu (`createdAt` giảm dần).
 *
 * @param {TeacherAnnouncementItem[]} list Danh sách thông báo thô từ API.
 * @returns {TeacherAnnouncementItem[]} Danh sách thông báo đã sắp xếp.
 */
function sortAnnouncementsNewestFirst(list) {
  return [...list].sort((a, b) => {
    const timeA = a?.createdAt ? new Date(a.createdAt).getTime() : 0;
    const timeB = b?.createdAt ? new Date(b.createdAt).getTime() : 0;
    return Number.isNaN(timeA) || Number.isNaN(timeB) ? 0 : timeB - timeA;
  });
}

/**
 * Container điều phối state và gọi API cho màn hình `T-06 · Thông báo lớp` (`/teacher/announcements`).
 *
 * @returns {import('react').JSX.Element} Component giao diện thuần `TeacherAnnouncementsView`.
 */
export default function TeacherAnnouncementsPage() {
  const navigate = useNavigate();
  const { clearSession } = useAuth();
  const outletContext = useOutletContext() || {};

  const {
    user = null,
    homeroomClasses = [],
    selectedHomeroomClass = null,
    isLoadingClasses = false,
    onSelectClass,
    onSwitchAccount,
  } = outletContext;

  const activeClassId = selectedHomeroomClass?.classId || '';

  /** @type {[TeacherAnnouncementItem[], import('react').Dispatch<import('react').SetStateAction<TeacherAnnouncementItem[]>>]} */
  const [items, setItems] = useState([]);
  const [isLoadingList, setIsLoadingList] = useState(false);
  /** @type {[TeacherAnnouncementPageError | null, import('react').Dispatch<import('react').SetStateAction<TeacherAnnouncementPageError | null>>]} */
  const [pageError, setPageError] = useState(null);
  const [reloadTick, setReloadTick] = useState(0);
  const [successMessage, setSuccessMessage] = useState('');

  // State hộp thoại Đăng thông báo mới
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [titleInput, setTitleInput] = useState('');
  const [contentInput, setContentInput] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});
  const [submitError, setSubmitError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Tải danh sách thông báo của lớp chủ nhiệm đang chọn (GET /api/classes/:id/announcements)
  useEffect(() => {
    if (isLoadingClasses || !activeClassId) {
      setItems([]);
      setIsLoadingList(false);
      setPageError(null);
      return undefined;
    }

    const controller = new AbortController();

    async function fetchAnnouncements() {
      setIsLoadingList(true);
      setPageError(null);

      try {
        const data = await listClassAnnouncements(activeClassId, {
          signal: controller.signal,
        });

        if (controller.signal.aborted) {
          return;
        }

        const rawItems = Array.isArray(data?.items)
          ? data.items
          : Array.isArray(data)
            ? data
            : [];
        setItems(sortAnnouncementsNewestFirst(rawItems));
      } catch (err) {
        if (controller.signal.aborted || err?.name === 'AbortError') {
          return;
        }

        const code = err?.code;
        const status = err?.status;

        if (code === 'UNAUTHENTICATED' || status === 401) {
          clearSession();
          return;
        }

        if (code === 'FORBIDDEN' || status === 403) {
          setPageError({ kind: 'forbidden' });
          return;
        }

        if (code === 'NOT_FOUND' || status === 404) {
          setPageError({
            kind: 'not_found',
            message: err?.message || 'Không tìm thấy lớp học hoặc danh sách thông báo.',
          });
          return;
        }

        setPageError({ kind: 'network' });
      } finally {
        if (!controller.signal.aborted) {
          setIsLoadingList(false);
        }
      }
    }

    fetchAnnouncements();

    return () => {
      controller.abort();
    };
  }, [isLoadingClasses, activeClassId, reloadTick, clearSession]);

  /**
   * Đổi lớp chủ nhiệm đang xem thông báo.
   *
   * @param {string} nextClassId ID lớp chủ nhiệm được chọn từ dropdown.
   * @returns {void}
   */
  const handleSelectHomeroomClass = useCallback(
    (nextClassId) => {
      setSuccessMessage('');
      onSelectClass?.(nextClassId);
    },
    [onSelectClass]
  );

  /**
   * Tải lại danh sách thông báo của lớp hiện tại.
   *
   * @returns {void}
   */
  const handleRetry = useCallback(() => {
    setPageError(null);
    setReloadTick((prev) => prev + 1);
  }, []);

  /**
   * Điều hướng về màn hình chính của phân hệ Giáo viên (`T-01`).
   *
   * @returns {void}
   */
  const handleGoHome = useCallback(() => {
    navigate('/teacher/classes', { replace: true });
  }, [navigate]);

  /**
   * Mở hộp thoại soạn thông báo mới và đặt lại dữ liệu biểu mẫu.
   *
   * @returns {void}
   */
  const handleOpenCreateModal = useCallback(() => {
    setTitleInput('');
    setContentInput('');
    setFieldErrors({});
    setSubmitError('');
    setIsCreateModalOpen(true);
  }, []);

  /**
   * Đóng hộp thoại soạn thông báo mới.
   *
   * @returns {void}
   */
  const handleCloseCreateModal = useCallback(() => {
    if (isSubmitting) {
      return;
    }
    setIsCreateModalOpen(false);
    setFieldErrors({});
    setSubmitError('');
  }, [isSubmitting]);

  /**
   * Kiểm tra dữ liệu hợp lệ phía client trước khi gửi request tạo thông báo.
   *
   * @param {string} rawTitle Giá trị tiêu đề người dùng nhập.
   * @param {string} rawContent Giá trị nội dung người dùng nhập.
   * @returns {{ title?: string, content?: string }} Đối tượng chứa thông báo lỗi từng trường.
   */
  function validateAnnouncementForm(rawTitle, rawContent) {
    /** @type {{ title?: string, content?: string }} */
    const errors = {};
    const trimmedTitle = rawTitle.trim();
    const trimmedContent = rawContent.trim();

    if (!trimmedTitle) {
      errors.title = 'Vui lòng nhập tiêu đề thông báo.';
    } else if (trimmedTitle.length > 200) {
      errors.title = 'Tiêu đề thông báo không được vượt quá 200 ký tự.';
    }

    if (!trimmedContent) {
      errors.content = 'Vui lòng nhập nội dung thông báo.';
    } else if (trimmedContent.length > 2000) {
      errors.content = 'Nội dung thông báo không được vượt quá 2000 ký tự.';
    }

    return errors;
  }

  /**
   * Xử lý submit biểu mẫu đăng thông báo mới (`POST /api/classes/:id/announcements`).
   *
   * @param {import('react').FormEvent<HTMLFormElement>} event Sự kiện submit form.
   * @returns {Promise<void>}
   */
  async function handleCreateSubmit(event) {
    event.preventDefault();
    if (isSubmitting || !activeClassId) {
      return;
    }

    const clientErrors = validateAnnouncementForm(titleInput, contentInput);
    if (Object.keys(clientErrors).length > 0) {
      setFieldErrors(clientErrors);
      return;
    }

    setIsSubmitting(true);
    setFieldErrors({});
    setSubmitError('');

    try {
      const created = await createClassAnnouncement(activeClassId, {
        title: titleInput.trim(),
        content: contentInput.trim(),
      });

      const createdItem = created?.item ?? created;
      if (createdItem && createdItem.id != null) {
        setItems((prev) => sortAnnouncementsNewestFirst([createdItem, ...prev]));
      } else {
        setReloadTick((prev) => prev + 1);
      }

      setIsCreateModalOpen(false);
      setTitleInput('');
      setContentInput('');
      setSuccessMessage('Đã đăng thông báo mới tới phụ huynh lớp.');
    } catch (err) {
      const code = err?.code;
      const status = err?.status;

      if (code === 'UNAUTHENTICATED' || status === 401) {
        clearSession();
        return;
      }

      if (code === 'VALIDATION_ERROR' || status === 400) {
        const details = err?.details && typeof err.details === 'object' ? err.details : {};
        setFieldErrors({
          title: details.title ? String(details.title) : undefined,
          content: details.content ? String(details.content) : undefined,
        });
        setSubmitError(err?.message || 'Dữ liệu thông báo chưa hợp lệ. Vui lòng kiểm tra lại.');
        return;
      }

      if (code === 'FORBIDDEN' || status === 403) {
        setSubmitError(
          err?.message || 'Bạn chỉ có thể đăng thông báo cho lớp mà mình làm giáo viên chủ nhiệm.'
        );
        return;
      }

      setSubmitError(
        status === 502 || status === 503 || status === 504
          ? 'Không kết nối được tới máy chủ backend. Vui lòng thử lại.'
          : err?.message || 'Không thể đăng thông báo lúc này. Vui lòng thử lại.'
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  const isNotHomeroomTeacher = !isLoadingClasses && homeroomClasses.length === 0;

  return (
    <TeacherAnnouncementsView
      userName={user?.fullName || 'Giáo viên'}
      homeroomClasses={homeroomClasses}
      selectedHomeroomClass={selectedHomeroomClass}
      items={items}
      isLoading={isLoadingClasses || isLoadingList}
      isNotHomeroomTeacher={isNotHomeroomTeacher}
      pageError={pageError}
      successMessage={successMessage}
      isCreateModalOpen={isCreateModalOpen}
      titleInput={titleInput}
      contentInput={contentInput}
      fieldErrors={fieldErrors}
      submitError={submitError}
      isSubmitting={isSubmitting}
      onSelectClass={handleSelectHomeroomClass}
      onRetry={handleRetry}
      onGoHome={handleGoHome}
      onSwitchAccount={onSwitchAccount}
      onDismissSuccess={() => setSuccessMessage('')}
      onOpenCreateModal={handleOpenCreateModal}
      onCloseCreateModal={handleCloseCreateModal}
      onChangeTitle={(value) => {
        setTitleInput(value);
        if (fieldErrors.title) {
          setFieldErrors((prev) => ({ ...prev, title: undefined }));
        }
      }}
      onChangeContent={(value) => {
        setContentInput(value);
        if (fieldErrors.content) {
          setFieldErrors((prev) => ({ ...prev, content: undefined }));
        }
      }}
      onSubmitCreate={handleCreateSubmit}
    />
  );
}