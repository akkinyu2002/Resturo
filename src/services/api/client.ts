import type {
  AnalyticsSummary,
  ApiResponse,
  CategoryRecord,
  CreateOrderInput,
  CreateServiceRequestInput,
  MenuItemRecord,
  OrderRecord,
  OrderStatus,
  PaymentStatus,
  PublicDirectoryTable,
  RestaurantSettings,
  ServiceRequestRecord,
  ServiceRequestStatus,
  StaffAuthState,
  StaffBootstrapStatus,
  StaffMember,
  StaffTableOverview,
  TableValidationPayload,
} from '../../types/domain';

const APPS_SCRIPT_URL = (import.meta.env.VITE_APPS_SCRIPT_URL ?? '').trim();

export const API_MODE: 'apps_script' | 'express' = APPS_SCRIPT_URL ? 'apps_script' : 'express';

export class ApiError extends Error {
  status: number;
  constructor(message: string, status = 400) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
  }
}

async function parseJsonResponse<T>(res: Response): Promise<T> {
  const json = (await res.json()) as ApiResponse<T>;
  if (!res.ok || !json.success) {
    throw new ApiError(json?.message || `Request failed (${res.status})`, res.status);
  }
  return json.data;
}

async function expressFetch<T>(
  path: string,
  options: RequestInit = {},
  token?: string | null,
): Promise<T> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...((options.headers as Record<string, string>) || {}),
  };
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }
  const res = await fetch(path, { ...options, headers });
  return parseJsonResponse<T>(res);
}

async function gasGet<T>(action: string, params: Record<string, string> = {}): Promise<T> {
  const url = new URL(APPS_SCRIPT_URL);
  url.searchParams.set('action', action);
  for (const [k, v] of Object.entries(params)) {
    url.searchParams.set(k, v);
  }
  const res = await fetch(url.toString(), { method: 'GET', redirect: 'follow' });
  return parseJsonResponse<T>(res);
}

async function gasPost<T>(
  action: string,
  payload: Record<string, unknown> = {},
  token?: string | null,
): Promise<T> {
  // Using text/plain avoids CORS preflight OPTIONS failure on Google Apps Script Web Apps
  const res = await fetch(APPS_SCRIPT_URL, {
    method: 'POST',
    redirect: 'follow',
    headers: { 'Content-Type': 'text/plain;charset=utf-8' },
    body: JSON.stringify({ action, token: token || '', payload }),
  });
  return parseJsonResponse<T>(res);
}

export const restaurantApi = {
  // Public endpoints
  getDirectory(): Promise<{ settings: RestaurantSettings; tables: PublicDirectoryTable[] }> {
    if (API_MODE === 'apps_script') return gasGet('directory');
    return expressFetch('/api/directory');
  },

  getSettings(): Promise<RestaurantSettings> {
    if (API_MODE === 'apps_script') return gasGet('settings');
    return expressFetch('/api/settings');
  },

  getMenu(): Promise<{ categories: CategoryRecord[]; items: MenuItemRecord[] }> {
    if (API_MODE === 'apps_script') return gasGet('menu');
    return expressFetch('/api/menu');
  },

  validateTable(tableToken: string): Promise<TableValidationPayload> {
    if (API_MODE === 'apps_script') return gasPost('validate_table', { table_token: tableToken });
    return expressFetch('/api/table/validate', {
      method: 'POST',
      body: JSON.stringify({ table_token: tableToken }),
    });
  },

  createOrder(input: CreateOrderInput): Promise<OrderRecord> {
    if (API_MODE === 'apps_script') return gasPost('create_order', input as unknown as Record<string, unknown>);
    return expressFetch('/api/orders', {
      method: 'POST',
      body: JSON.stringify(input),
    });
  },

  getSessionOrders(tableToken: string, sessionId: string): Promise<OrderRecord[]> {
    if (API_MODE === 'apps_script') {
      return gasGet('session_orders', { table_token: tableToken, session_id: sessionId });
    }
    const qs = new URLSearchParams({ table_token: tableToken, session_id: sessionId }).toString();
    return expressFetch(`/api/orders/session?${qs}`);
  },

  getSessionRequests(tableToken: string, sessionId: string): Promise<ServiceRequestRecord[]> {
    if (API_MODE === 'apps_script') {
      return gasGet('session_requests', { table_token: tableToken, session_id: sessionId });
    }
    const qs = new URLSearchParams({ table_token: tableToken, session_id: sessionId }).toString();
    return expressFetch(`/api/requests/session?${qs}`);
  },

  createServiceRequest(input: CreateServiceRequestInput): Promise<ServiceRequestRecord> {
    if (API_MODE === 'apps_script') {
      return gasPost('create_request', input as unknown as Record<string, unknown>);
    }
    return expressFetch('/api/requests', {
      method: 'POST',
      body: JSON.stringify(input),
    });
  },

  cancelServiceRequest(
    requestId: string,
    tableToken: string,
    sessionId: string,
  ): Promise<ServiceRequestRecord> {
    if (API_MODE === 'apps_script') {
      return gasPost('cancel_request', {
        request_id: requestId,
        table_token: tableToken,
        session_id: sessionId,
      });
    }
    return expressFetch(`/api/requests/${encodeURIComponent(requestId)}/cancel`, {
      method: 'POST',
      body: JSON.stringify({ table_token: tableToken, session_id: sessionId }),
    });
  },

  // Staff auth endpoints
  getStaffBootstrapStatus(): Promise<StaffBootstrapStatus> {
    if (API_MODE === 'apps_script') return gasGet('staff_bootstrap');
    return expressFetch('/api/staff/bootstrap-status');
  },

  setupOwner(payload: {
    name: string;
    email: string;
    password: string;
    confirmPassword: string;
  }): Promise<StaffAuthState> {
    if (API_MODE === 'apps_script') {
      return Promise.reject(
        new ApiError('On Google Apps Script, run setStaffCredential_() once in the Apps Script Editor.'),
      );
    }
    return expressFetch('/api/staff/setup-owner', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  staffLogin(email: string, password: string): Promise<StaffAuthState> {
    if (API_MODE === 'apps_script') return gasPost('staff_login', { email, password });
    return expressFetch('/api/staff/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    });
  },

  staffLogout(token: string): Promise<null> {
    if (API_MODE === 'apps_script') return gasPost('staff_logout', {}, token);
    return expressFetch('/api/staff/logout', { method: 'POST' }, token);
  },

  getStaffMe(token: string): Promise<StaffMember> {
    if (API_MODE === 'apps_script') return gasPost('staff_me', {}, token);
    return expressFetch('/api/staff/me', {}, token);
  },

  setStaffPassword(token: string, email: string, password: string): Promise<{ email: string }> {
    if (API_MODE === 'apps_script') {
      return Promise.reject(
        new ApiError('Manage staff passwords in Apps Script via setStaffCredential_(email, password).'),
      );
    }
    return expressFetch(
      '/api/staff/set-password',
      { method: 'POST', body: JSON.stringify({ email, password }) },
      token,
    );
  },

  // Protected staff operations
  getStaffOrders(token: string): Promise<OrderRecord[]> {
    if (API_MODE === 'apps_script') return gasPost('staff_orders', {}, token);
    return expressFetch('/api/staff/orders', {}, token);
  },

  updateOrder(
    token: string,
    orderId: string,
    updates: { order_status?: OrderStatus; payment_status?: PaymentStatus },
  ): Promise<OrderRecord> {
    if (API_MODE === 'apps_script') {
      return gasPost('staff_update_order', { order_id: orderId, ...updates }, token);
    }
    return expressFetch(
      `/api/staff/orders/${encodeURIComponent(orderId)}`,
      { method: 'PATCH', body: JSON.stringify(updates) },
      token,
    );
  },

  getStaffRequests(token: string): Promise<ServiceRequestRecord[]> {
    if (API_MODE === 'apps_script') return gasPost('staff_requests', {}, token);
    return expressFetch('/api/staff/requests', {}, token);
  },

  updateServiceRequest(
    token: string,
    requestId: string,
    status: ServiceRequestStatus,
    staffNote?: string,
  ): Promise<ServiceRequestRecord> {
    if (API_MODE === 'apps_script') {
      return gasPost(
        'staff_update_request',
        { request_id: requestId, status, staff_note: staffNote },
        token,
      );
    }
    return expressFetch(
      `/api/staff/requests/${encodeURIComponent(requestId)}`,
      { method: 'PATCH', body: JSON.stringify({ status, staff_note: staffNote }) },
      token,
    );
  },

  getStaffTables(token: string): Promise<StaffTableOverview[]> {
    if (API_MODE === 'apps_script') return gasPost('staff_tables', {}, token);
    return expressFetch('/api/staff/tables', {}, token);
  },

  resetTable(token: string, tableId: string): Promise<{ table_id: string; table_number: string }> {
    if (API_MODE === 'apps_script') return gasPost('staff_reset_table', { table_id: tableId }, token);
    return expressFetch(`/api/staff/tables/${encodeURIComponent(tableId)}/reset`, { method: 'POST' }, token);
  },

  regenerateTableToken(
    token: string,
    tableId: string,
  ): Promise<{ table_id: string; table_number: string; unique_token: string }> {
    if (API_MODE === 'apps_script') {
      return gasPost('staff_regenerate_token', { table_id: tableId }, token);
    }
    return expressFetch(
      `/api/staff/tables/${encodeURIComponent(tableId)}/regenerate-token`,
      { method: 'POST' },
      token,
    );
  },

  getAnalytics(token: string): Promise<AnalyticsSummary> {
    if (API_MODE === 'apps_script') return gasPost('staff_analytics', {}, token);
    return expressFetch('/api/staff/analytics', {}, token);
  },

  toggleMenuAvailability(token: string, productId: string, available: boolean): Promise<MenuItemRecord> {
    if (API_MODE === 'apps_script') {
      return Promise.reject(
        new ApiError('Update product availability directly in the Menu worksheet of Google Sheets.'),
      );
    }
    return expressFetch(
      `/api/staff/menu/${encodeURIComponent(productId)}/availability`,
      { method: 'PATCH', body: JSON.stringify({ available }) },
      token,
    );
  },
};
