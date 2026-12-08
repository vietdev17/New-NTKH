import api from '@/lib/api';

export interface AuditLogFilter {
  page?: number;
  limit?: number;
  userEmail?: string;
  entity?: string;
  method?: string;
  from?: string;
  to?: string;
}

export const auditService = {
  getLogs: async (params?: AuditLogFilter): Promise<{ data: any[]; meta: any }> => {
    const response = await api.get('/audit-logs', { params });
    return { data: response.data, meta: (response as any).meta };
  },
};
