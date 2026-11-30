// lib/reportService.ts
import api from './api';

export const reportService = {
  async getSalesReport(params: any) {
    const res = await api.get('/reports/sales', { params });
    return res.data.data;
  },

  async getInventoryReport(params: any) {
    const res = await api.get('/reports/inventory', { params });
    return res.data.data;
  },

  async getFinancialReport(params: any) {
    const res = await api.get('/reports/financial', { params });
    return res.data.data;
  },

  async getAuditReport(params: any) {
    const res = await api.get('/reports/audit', { params });
    return res.data.data;
  },

  async downloadPDF(kind: 'sales' | 'inventory' | 'financial' | 'audit', params: any) {
    const res = await api.get(`/reports/${kind}/download`, {
      params,
      responseType: 'blob',
    });
    return res.data;
  },
};