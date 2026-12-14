import { api } from './api';

export function getUsers({ role, search } = {}, { signal } = {}) {
    const params = new URLSearchParams();
    if (role) params.set('role', role);
    if (search && search.trim()) params.set('search', search.trim());

    const query = params.toString();
    const path = query ? `/admin/users?${query}` : '/admin/users';
    return api.get(path, undefined, { signal });
}

export function createUser(payload, { signal } = {}) {
    return api.post('/admin/users', payload, { signal });
}

export function updateUser(id, payload, { signal } = {}) {
    return api.patch(`/admin/users/${encodeURIComponent(id)}`, payload, { signal });
}