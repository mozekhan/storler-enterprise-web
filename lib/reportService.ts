import api from './api';

export interface ReportFilterParams {
  period?: string;
  startDate?: string;
  endDate?: string;
  compare?: string;
  groupBy?: string;
  storeId?: string;
  dimension?: string;
  category?: string;
  search?: string;
  page?: number;
  limit?: number;
  horizonDays?: number;
}

export const reportService = {
  // Executive & Health
  getOverview: (params: ReportFilterParams) => api.get('/v1/reports/overview', { params }).then((r) => r.data.data),
  getBusinessHealth: (params: ReportFilterParams) => api.get('/v1/reports/business-health', { params }).then((r) => r.data.data),
  getReconciliation: (params: ReportFilterParams) => api.get('/v1/reports/reconciliation', { params }).then((r) => r.data.data),
  getMetricDefinitions: () => api.get('/v1/reports/meta/definitions').then((r) => r.data.data),

  // Sales
  getSalesSummary: (params: ReportFilterParams) => api.get('/v1/reports/sales/summary', { params }).then((r) => r.data.data),
  getSalesTrends: (params: ReportFilterParams) => api.get('/v1/reports/sales/trends', { params }).then((r) => r.data.data),
  getSalesBreakdown: (params: ReportFilterParams) => api.get('/v1/reports/sales/breakdown', { params }).then((r) => r.data.data),
  getSalesTransactions: (params: ReportFilterParams) => api.get('/v1/reports/sales/transactions', { params }).then((r) => r.data.data),
  getSalesIntelligence: (params: ReportFilterParams) => api.get('/v1/reports/sales/intelligence', { params }).then((r) => r.data.data),

  // Financials & Accounting
  getProfitLoss: (params: ReportFilterParams) => api.get('/v1/reports/financial/profit-loss', { params }).then((r) => r.data.data),
  getCashFlow: (params: ReportFilterParams) => api.get('/v1/reports/financial/cash-flow', { params }).then((r) => r.data.data),
  getBalanceSheet: (params: ReportFilterParams) => api.get('/v1/reports/financial/balance-sheet', { params }).then((r) => r.data.data),
  getExpenses: (params: ReportFilterParams) => api.get('/v1/reports/financial/expenses', { params }).then((r) => r.data.data),
  getProfitability: (params: ReportFilterParams) => api.get('/v1/reports/financial/profitability', { params }).then((r) => r.data.data),

  // Inventory & Products
  getInventorySummary: (params: ReportFilterParams) => api.get('/v1/reports/inventory/summary', { params }).then((r) => r.data.data),
  getInventoryValuation: (params: ReportFilterParams) => api.get('/v1/reports/inventory/valuation', { params }).then((r) => r.data.data),
  getInventoryMovements: (params: ReportFilterParams) => api.get('/v1/reports/inventory/movements', { params }).then((r) => r.data.data),
  getInventoryTurnover: (params: ReportFilterParams) => api.get('/v1/reports/inventory/turnover', { params }).then((r) => r.data.data),
  getInventoryReorder: (params: ReportFilterParams) => api.get('/v1/reports/inventory/reorder', { params }).then((r) => r.data.data),
  getInventoryAgeing: (params: ReportFilterParams) => api.get('/v1/reports/inventory/ageing', { params }).then((r) => r.data.data),
  getProductPerformance: (params: ReportFilterParams) => api.get('/v1/reports/products/performance', { params }).then((r) => r.data.data),
  getAbcXyz: (params: ReportFilterParams) => api.get('/v1/reports/products/abc-xyz', { params }).then((r) => r.data.data),

  // Customers, Employees, Stores, Purchases, Payments, Credit
  getCustomersSummary: (params: ReportFilterParams) => api.get('/v1/reports/customers/summary', { params }).then((r) => r.data.data),
  getCustomerRetention: (params: ReportFilterParams) => api.get('/v1/reports/customers/retention', { params }).then((r) => r.data.data),
  getEmployeePerformance: (params: ReportFilterParams) => api.get('/v1/reports/employees/performance', { params }).then((r) => r.data.data),
  getStoresComparison: (params: ReportFilterParams) => api.get('/v1/reports/stores/comparison', { params }).then((r) => r.data.data),
  getPurchasesSummary: (params: ReportFilterParams) => api.get('/v1/reports/purchases/summary', { params }).then((r) => r.data.data),
  getPaymentsSummary: (params: ReportFilterParams) => api.get('/v1/reports/payments/summary', { params }).then((r) => r.data.data),
  getCreditSummary: (params: ReportFilterParams) => api.get('/v1/reports/credit/summary', { params }).then((r) => r.data.data),

  // Returns, Tax, Budgets, Operations, Audit, Forecast, Industry
  getReturnsSummary: (params: ReportFilterParams) => api.get('/v1/reports/returns/summary', { params }).then((r) => r.data.data),
  getTaxSummary: (params: ReportFilterParams) => api.get('/v1/reports/tax/summary', { params }).then((r) => r.data.data),
  getBudgets: (params: ReportFilterParams) => api.get('/v1/reports/budgets', { params }).then((r) => r.data.data),
  getOperations: (params: ReportFilterParams) => api.get('/v1/reports/operations', { params }).then((r) => r.data.data),
  getAudit: (params: ReportFilterParams) => api.get('/v1/reports/audit', { params }).then((r) => r.data.data),
  getForecast: (params: ReportFilterParams) => api.get('/v1/reports/forecast', { params }).then((r) => r.data.data),
  getIndustry: (params: ReportFilterParams) => api.get('/v1/reports/industry', { params }).then((r) => r.data.data),

  // AI BI Assistant
  getAiInsights: (params: ReportFilterParams) => api.get('/v1/reports/ai/insights', { params }).then((r) => r.data.data),
  queryAi: (question: string, params: ReportFilterParams) =>
    api.post('/v1/reports/ai/query', { question, ...params }).then((r) => r.data.data),
  getManagementReport: (reportType: string, params: ReportFilterParams) =>
    api.get('/v1/reports/ai/management-report', { params: { reportType, ...params } }).then((r) => r.data.data),

  // Exports, Saved, Schedules
  async downloadExport(reportType: string, format: 'PDF' | 'XLSX' | 'CSV', params: ReportFilterParams) {
    const res = await api.post(
      '/v1/reports/exports',
      { reportType, format, ...params },
      { responseType: 'blob' },
    );
    return res.data;
  },
  getSavedReports: () => api.get('/v1/reports/saved').then((r) => r.data.data),
  saveReport: (payload: any) => api.post('/v1/reports/saved', payload).then((r) => r.data.data),
  deleteSavedReport: (id: string) => api.delete(`/v1/reports/saved/${id}`).then((r) => r.data),
  getSchedules: () => api.get('/v1/reports/schedules').then((r) => r.data.data),
  createSchedule: (payload: any) => api.post('/v1/reports/schedules', payload).then((r) => r.data.data),
  deleteSchedule: (id: string) => api.delete(`/v1/reports/schedules/${id}`).then((r) => r.data),

  // Legacy compatibility helpers
  getSalesReport: (params: any) => api.get('/reports/sales', { params }).then((r) => r.data.data),
  getInventoryReport: (params: any) => api.get('/reports/inventory', { params }).then((r) => r.data.data),
  getFinancialReport: (params: any) => api.get('/reports/financial', { params }).then((r) => r.data.data),
  getAuditReport: (params: any) => api.get('/reports/audit', { params }).then((r) => r.data.data),
  downloadPDF: (kind: string, params: any) =>
    api.get(`/reports/${kind}/download`, { params, responseType: 'blob' }).then((r) => r.data),
};
