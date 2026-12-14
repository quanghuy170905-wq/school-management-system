import { useCallback, useEffect, useRef, useState } from 'react';
import { useNavigate, useOutletContext } from 'react-router-dom';
import { useAuth } from '../../../app/AuthContext';
import {
  ForbiddenScreen,
  LoadingStateScreen,
  NetworkErrorScreen,
  StatusStateCard,
} from '../../../components/status';
import { handleLayoutFetchError } from '../../../layouts/layoutErrorHandler';
import { listAuditLogs } from '../../../services/auditService';
import AdminAuditLogsView from './AuditLogsView';

/**
 * Bộ lọc truy vấn nhật ký kiểm toán (`GET /api/admin/audit-logs`).
 *
 * @typedef {object} AuditLogFilters
 * @property {string} action Mã hành động (ví dụ: `USER_CREATE`, `LOGIN_SUCCESS`).
 * @property {string} entityType Loại đối tượng tác động (ví dụ: `USER`, `CLASS`, `STUDENT`).
 * @property {string} from Ngày bắt đầu lọc (`YYYY-MM-DD`).
 * @property {string} to Ngày kết thúc lọc (`YYYY-MM-DD`).
 */

/**
 * Bản ghi nhật ký kiểm toán trả về từ `GET /api/admin/audit-logs`.
 *
 * @typedef {object} AuditLogItem
 * @property {string | number} id ID bản ghi nhật ký.
 * @property {string | number | null} [actorUserId] ID người thực hiện.
 * @property {string} [actorName] Họ tên người thực hiện.
 * @property {string} [actorUsername] Tên đăng nhập người thực hiện.
 * @property {string} [actorRole] Vai trò người thực hiện (`ADMIN`, `TEACHER`, `PARENT`).
 * @property {string} action Mã hành động.
 * @property {string} entityType Loại đối tượng bị tác động.
 * @property {string | null} [entityId] ID đối tượng (giữ nguyên chuỗi ký tự, kể cả số 0 đứng đầu).
 * @property {Record<string, unknown> | string | null} [details] Dữ liệu chi tiết bổ sung.
 * @property {Record<string, unknown> | string | null} [metadata] Trường metadata nếu backend trả theo tên này.
 * @property {string} createdAt Thời điểm ghi nhận ISO 8601 UTC.
 */

/**
 * Giá trị mặc định của bộ lọc nhật ký kiểm toán.
 *
 * @type {AuditLogFilters}
 */
const INITIAL_FILTERS = {
  action: '',
  entityType: '',
  from: '',
  to: '',
};

/**
 * Container điều phối state, bộ lọc, xử lý trạng thái và gọi API cho màn hình `A-07 · Nhật ký kiểm toán`.
 *
 * @returns {import('react').JSX.Element} Màn hình trạng thái hoặc giao diện thuần `AdminAuditLogsView`.
 */
export default function AdminAuditLogsPage() {
  const navigate = useNavigate();
  const { clearSession } = useAuth();
  const outletContext = useOutletContext() || {};

  const { user = null, onSwitchAccount } = outletContext;

  /** @type {[AuditLogFilters, import('react').Dispatch<import('react').SetStateAction<AuditLogFilters>>]} */
  const [draftFilters, setDraftFilters] = useState(INITIAL_FILTERS);
  /** @type {[AuditLogFilters, import('react').Dispatch<import('react').SetStateAction<AuditLogFilters>>]} */
  const [appliedFilters, setAppliedFilters] = useState(INITIAL_FILTERS);
  const [filterValidationError, setFilterValidationError] = useState('');

  /** @type {[AuditLogItem[], import('react').Dispatch<import('react').SetStateAction<AuditLogItem[]>>]} */
  const [items, setItems] = useState([]);
  const [isInitialLoading, setIsInitialLoading] = useState(true);
  const [isRefetching, setIsRefetching] = useState(false);
  const [pageError, setPageError] = useState(null);
  const [reloadTick, setReloadTick] = useState(0);

  /** @type {[AuditLogItem | null, import('react').Dispatch<import('react').SetStateAction<AuditLogItem | null>>]} */
  const [selectedLog, setSelectedLog] = useState(null);

  const hasLoadedOnceRef = useRef(false);

  useEffect(() => {
    const controller = new AbortController();

    async function fetchAuditLogs() {
      setPageError(null);
      if (!hasLoadedOnceRef.current) {
        setIsInitialLoading(true);
      } else {
        setIsRefetching(true);
      }

      try {
        const data = await listAuditLogs(appliedFilters, {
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
        setItems(rawItems);
        hasLoadedOnceRef.current = true;
      } catch (err) {
        handleLayoutFetchError(err, {
          signal: controller.signal,
          clearSession,
          setError: setPageError,
        });
      } finally {
        if (!controller.signal.aborted) {
          setIsInitialLoading(false);
          setIsRefetching(false);
        }
      }
    }

    fetchAuditLogs();

    return () => {
      controller.abort();
    };
  }, [appliedFilters, reloadTick, clearSession]);

  /**
   * Cập nhật một trường trong bộ lọc nháp trên giao diện.
   *
   * @param {keyof AuditLogFilters} field Tên trường bộ lọc.
   * @param {string} value Giá trị mới.
   * @returns {void}
   */
  const handleChangeDraftFilter = useCallback((field, value) => {
    setFilterValidationError('');
    setDraftFilters((prev) => ({
      ...prev,
      [field]: value,
    }));
  }, []);

  /**
   * Áp dụng bộ lọc nháp hiện tại và gọi lại API.
   *
   * @param {import('react').FormEvent<HTMLFormElement>} [event] Sự kiện submit form lọc.
   * @returns {void}
   */
  const handleApplyFilters = useCallback(
    (event) => {
      if (event) {
        event.preventDefault();
      }

      if (draftFilters.from && draftFilters.to && draftFilters.from > draftFilters.to) {
        setFilterValidationError('Ngày bắt đầu không được lớn hơn ngày kết thúc.');
        return;
      }

      setFilterValidationError('');
      setAppliedFilters({ ...draftFilters });
      setReloadTick((prev) => prev + 1);
    },
    [draftFilters]
  );

  /**
   * Đặt lại toàn bộ bộ lọc về mặc định và tải lại danh sách đầy đủ.
   *
   * @returns {void}
   */
  const handleResetFilters = useCallback(() => {
    setFilterValidationError('');
    setDraftFilters(INITIAL_FILTERS);
    setAppliedFilters(INITIAL_FILTERS);
    setReloadTick((prev) => prev + 1);
  }, []);

  /**
   * Tải lại danh sách nhật ký theo bộ lọc đang áp dụng.
   *
   * @returns {void}
   */
  const handleReload = useCallback(() => {
    setPageError(null);
    setReloadTick((prev) => prev + 1);
  }, []);

  /**
   * Quay về trang mặc định của phân hệ Quản trị viên (`A-02`).
   *
   * @returns {void}
   */
  const handleGoHome = useCallback(() => {
    navigate('/admin/users', { replace: true });
  }, [navigate]);

  const errKind = pageError?.kind || pageError?.type;
  if (errKind === 'forbidden') {
    return (
      <ForbiddenScreen
        userRole="Quản trị viên"
        userName={user?.fullName || 'Quản trị viên'}
        targetArea="Nhật ký kiểm toán"
        onGoHome={handleGoHome}
        onSwitchAccount={onSwitchAccount}
      />
    );
  }

  if (errKind === 'not_found') {
    return (
      <StatusStateCard
        variant="warning"
        title={pageError.message || 'Không tìm thấy dữ liệu.'}
      />
    );
  }

  if (errKind === 'network' || errKind === 'server') {
    return <NetworkErrorScreen onRetry={handleReload} onGoHome={handleGoHome} />;
  }

  if (isInitialLoading) {
    return (
      <LoadingStateScreen
        title="Nhật ký kiểm toán"
        description="Đang tải dữ liệu nhật ký hệ thống..."
        columns={['Người thực hiện', 'Hành động', 'Đối tượng', 'ID đối tượng', 'Thời điểm', 'Thao tác']}
        rowsCount={5}
        showKpis={false}
      />
    );
  }

  const hasActiveFilters = Boolean(
    appliedFilters.action ||
    appliedFilters.entityType ||
    appliedFilters.from ||
    appliedFilters.to
  );

  return (
    <AdminAuditLogsView
      userName={user?.fullName || 'Quản trị viên'}
      draftFilters={draftFilters}
      hasActiveFilters={hasActiveFilters}
      filterValidationError={filterValidationError}
      items={items}
      isRefetching={isRefetching}
      selectedLog={selectedLog}
      onChangeDraftFilter={handleChangeDraftFilter}
      onApplyFilters={handleApplyFilters}
      onResetFilters={handleResetFilters}
      onReload={handleReload}
      onOpenDetail={setSelectedLog}
      onCloseDetail={() => setSelectedLog(null)}
    />
  );
}