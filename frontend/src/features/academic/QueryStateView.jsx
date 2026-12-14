import { SearchX } from "lucide-react";
import {
  LoadingStateScreen,
  ForbiddenScreen,
  StatusStateCard,
  NetworkErrorScreen,
} from "../../components/status";
export default function QueryStateView({
  loading,
  isRefetching = false,
  error,
  retry,
  children,
  user,
  onGoHome,
  onSwitchAccount,
}) {
  if (loading)
    return (
      <LoadingStateScreen
        title="Đang tải dữ liệu"
        description="Đang đồng bộ dữ liệu từ nhà trường..."
        showFilters={false}
        showKpis={false}
      />
    );
  if (!error) return (
    <div className="min-w-0" aria-busy={isRefetching}>
      {isRefetching && <p role="status" className="text-body-md text-text-secondary">Đang cập nhật dữ liệu…</p>}
      <fieldset disabled={isRefetching} className={`min-w-0 border-0 p-0 m-0 ${isRefetching ? "opacity-60 pointer-events-none" : ""}`}>
        {children}
      </fieldset>
    </div>
  );
  if (error.code === "FORBIDDEN" || error.status === 403)
    return (
      <ForbiddenScreen
        userRole={user?.role === "PARENT" ? "Phụ huynh" : "Giáo viên"}
        userName={user?.fullName || ""}
        targetArea="Dữ liệu học tập"
        onGoHome={onGoHome}
        onSwitchAccount={onSwitchAccount}
      />
    );
  if (error.code === "NOT_FOUND" || error.status === 404)
    return (
      <StatusStateCard
        variant="warning"
        icon={<SearchX size={28} />}
        title="Không tìm thấy dữ liệu trong phạm vi truy cập"
        description="Liên kết hoặc phân công có thể đã thay đổi. Vui lòng tải lại danh sách để tiếp tục."
        primaryAction={{ label: "Tải lại danh sách", onClick: onGoHome }}
        secondaryAction={
          retry ? { label: "Thử lại", onClick: retry } : undefined
        }
        className="p-6 md:p-8"
      />
    );
  if (error.status === 400 || error.status === 409)
    return (
      <div
        role="alert"
        className="bg-danger-soft border border-danger/30 text-on-danger-soft rounded-md p-4"
      >
        <p>{error.message}</p>
        {error.fields?.map((field, i) => (
          <p key={i}>
            {field.field}: {field.message}
          </p>
        ))}
      </div>
    );
  return <NetworkErrorScreen onRetry={retry || onGoHome} onGoHome={onGoHome} />;
}
