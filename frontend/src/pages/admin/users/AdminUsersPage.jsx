import { useCallback, useEffect, useRef, useState } from 'react';
import { useNavigate, useOutletContext, useSearchParams } from 'react-router-dom';
import { useAuth } from '../../../app/AuthContext';
import {
    ForbiddenScreen,
    LoadingStateScreen,
    NetworkErrorScreen,
    StatusStateCard,
} from '../../../components/status';
import { handleLayoutFetchError } from '../../../layouts/layoutErrorHandler';
import { createUser, getUsers, updateUser } from '../../../services/userService';
import AdminUsersView from './AdminUsersView';

export default function AdminUsersPage() {
    const navigate = useNavigate();
    const { user, onSwitchAccount } = useOutletContext() || {};
    const { clearSession } = useAuth();
    const [searchParams, setSearchParams] = useSearchParams();

    const roleFilter = searchParams.get('role') || '';
    const searchQuery = searchParams.get('search') || '';

    const [searchInput, setSearchInput] = useState(searchQuery);
    const [users, setUsers] = useState([]);
    const [isInitialLoading, setIsInitialLoading] = useState(true);
    const [isRefetching, setIsRefetching] = useState(false);
    const [error, setError] = useState(null);
    const [reloadTick, setReloadTick] = useState(0);

    const [activeModal, setActiveModal] = useState(null);
    const [selectedUser, setSelectedUser] = useState(null);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [toastMessage, setToastMessage] = useState('');

    const hasLoadedOnceRef = useRef(false);
    const refetch = useCallback(() => setReloadTick((n) => n + 1), []);

    useEffect(() => {
        setSearchInput(searchQuery);
    }, [searchQuery]);

    useEffect(() => {
        const timer = setTimeout(() => {
            const trimmed = searchInput.trim();
            if (trimmed === searchQuery) return;
            const next = new URLSearchParams(searchParams);
            if (trimmed) next.set('search', trimmed);
            else next.delete('search');
            setSearchParams(next, { replace: true });
        }, 300);
        return () => clearTimeout(timer);
    }, [searchInput, searchQuery, searchParams, setSearchParams]);

    useEffect(() => {
        const controller = new AbortController();
        setError(null);
        if (!hasLoadedOnceRef.current) setIsInitialLoading(true);
        else setIsRefetching(true);

        getUsers({ role: roleFilter, search: searchQuery }, { signal: controller.signal })
            .then((res) => {
                setUsers(res?.items || []);
                hasLoadedOnceRef.current = true;
            })
            .catch((err) => {
                handleLayoutFetchError(err, { signal: controller.signal, clearSession, setError });
            })
            .finally(() => {
                if (!controller.signal.aborted) {
                    setIsInitialLoading(false);
                    setIsRefetching(false);
                }
            });

        return () => controller.abort();
    }, [roleFilter, searchQuery, reloadTick, clearSession]);

    const handleRoleChange = (nextRole) => {
        const next = new URLSearchParams(searchParams);
        if (nextRole) next.set('role', nextRole);
        else next.delete('role');
        setSearchParams(next, { replace: true });
    };

    const handleResetFilters = () => {
        setSearchInput('');
        setSearchParams({}, { replace: true });
    };

    const runMutation = async (fn, successMsg, { onConflict, setFormError } = {}) => {
        setIsSubmitting(true);
        try {
            await fn();
            setActiveModal(null);
            setSelectedUser(null);
            setToastMessage(successMsg);
            refetch();
        } catch (err) {
            const code = err?.code || err?.error?.code;
            if ((err?.status === 409 || code === 'CONFLICT') && onConflict) {
                onConflict();
            } else if (err?.status === 401 || code === 'UNAUTHENTICATED') {
                clearSession?.();
            } else {
                setFormError?.(err?.message || err?.error?.message || 'Thao tác thất bại. Vui lòng thử lại.');
            }
        } finally {
            setIsSubmitting(false);
        }
    };

    const handleCreate = (payload, helpers) =>
        runMutation(() => createUser(payload), 'Đã tạo tài khoản thành công.', {
            onConflict: () => helpers.setFieldErrors((p) => ({ ...p, email: 'Email này đã được sử dụng.' })),
            setFormError: helpers.setFormError,
        });

    const handlePatch = (payload, successMsg, helpers) => {
        if (!selectedUser) return;
        if (payload.isActive === false && String(selectedUser.id) === String(user?.id)) {
            helpers?.setFormError?.('Không thể tự vô hiệu hóa tài khoản quản trị đang đăng nhập.');
            return;
        }
        runMutation(() => updateUser(selectedUser.id, payload), successMsg, helpers);
    };

    const errKind = error?.kind || error?.type;
    if (errKind === 'forbidden') {
        return (
            <ForbiddenScreen
                userRole="Quản trị viên"
                userName={user?.fullName || 'Quản trị viên'}
                targetArea="Quản lý tài khoản"
                onGoHome={() => navigate('/')}
                onSwitchAccount={onSwitchAccount}
            />
        );
    }
    if (errKind === 'not_found') {
        return <StatusStateCard variant="warning" title={error.message || 'Không tìm thấy dữ liệu.'} />;
    }
    if (errKind === 'network' || errKind === 'server') {
        return <NetworkErrorScreen onRetry={refetch} onGoHome={() => navigate('/')} />;
    }
    if (isInitialLoading) {
        return (
            <LoadingStateScreen
                title="Tài khoản"
                description="Đang tải danh sách tài khoản hệ thống..."
                columns={['Họ và tên / Email', 'Vai trò', 'Hoạt động', 'Thao tác']}
                rowsCount={5}
                showKpis={false}
            />
        );
    }

    return (
        <AdminUsersView
            users={users}
            currentUserId={user?.id}
            roleFilter={roleFilter}
            searchInput={searchInput}
            onSearchInputChange={setSearchInput}
            onRoleChange={handleRoleChange}
            onResetFilters={handleResetFilters}
            onReload={refetch}
            isRefetching={isRefetching}
            toastMessage={toastMessage}
            onClearToast={() => setToastMessage('')}
            activeModal={activeModal}
            selectedUser={selectedUser}
            isSubmitting={isSubmitting}
            onOpenCreate={() => { setSelectedUser(null); setActiveModal('create'); }}
            onOpenManage={(item) => { setSelectedUser(item); setActiveModal('edit'); }}
            onSetModal={setActiveModal}
            onCloseAllModals={() => { if (!isSubmitting) { setActiveModal(null); setSelectedUser(null); } }}
            onCreate={handleCreate}
            onPatch={handlePatch}
        />
    );
}