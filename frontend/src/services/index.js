import api from './api'

export const activityService = {
  getAll:    (params) => api.get('/activities/', { params }),
  getById:   (id)     => api.get(`/activities/${id}/`),
  create:    (data)   => api.post('/activities/', data),
  update:    (id, d)  => api.patch(`/activities/${id}/`, d),
  delete:    (id)     => api.delete(`/activities/${id}/`),
  lock:      (id)     => api.post(`/activities/${id}/lock/`),
  review:    (id, d)  => api.post(`/activities/${id}/review/`, d),
}

export const requestService = {
  getAll:    (params) => api.get('/requests/', { params }),
  getById:   (id)     => api.get(`/requests/${id}/`),
  create:    (data)   => api.post('/requests/', data),
  review:    (id, d)  => api.post(`/requests/${id}/review/`, d),
  pending:   ()       => api.get('/requests/pending/'),
}

export const expenseService = {
  getAll:  (params) => api.get('/expenses/', { params }),
  getById: (id)     => api.get(`/expenses/${id}/`),
}

export const notificationService = {
  getAll:        (params) => api.get('/notifications/', { params }),
  markRead:      (id)     => api.post(`/notifications/${id}/read/`),
  markAllRead:   ()       => api.post('/notifications/read-all/'),
  unreadCount:   ()       => api.get('/notifications/unread-count/'),
  deleteOne:     (id)     => api.delete(`/notifications/${id}/delete/`),
  deleteAllRead: ()       => api.delete('/notifications/delete-read/'),
}

export const reportService = {
  summary:      ()       => api.get('/reports/summary/'),
  monthly:      ()       => api.get('/reports/monthly/'),
  budgetChart:  ()       => api.get('/reports/budget-chart/'),
  exportPDF:    ()       => api.get('/reports/export/pdf/',   { responseType: 'blob' }),
  exportExcel:  ()       => api.get('/reports/export/excel/', { responseType: 'blob' }),
}

export const dashboardService = {
  stats: () => api.get('/auth/dashboard/stats/'),
}

export const userService = {
  getAll:         (params) => api.get('/auth/users/', { params }),
  getById:        (id)     => api.get(`/auth/users/${id}/`),
  create:         (data)   => api.post('/auth/users/', data),
  update:         (id, d)  => api.patch(`/auth/users/${id}/`, d),
  delete:         (id)     => api.delete(`/auth/users/${id}/`),
  profile:        ()       => api.get('/auth/profile/'),
  updateProfile:  (d)      => api.patch('/auth/profile/', d),
  changePassword: (d)      => api.post('/auth/change-password/', d),
}

// ── Workflow Service ──────────────────────────────────────────────────────
export const workflowService = {
  // Activity Requests (all roles)
  getRequests:         (params) => api.get('/workflow/requests/', { params }),
  getRequest:          (id)     => api.get(`/workflow/requests/${id}/`),
  createRequest:       (data)   => api.post('/workflow/requests/', data),
  updateRequest:       (id, d)  => api.patch(`/workflow/requests/${id}/`, d),
  submitRequest:       (id)     => api.post(`/workflow/requests/${id}/submit/`),
  deleteRequest:       (id)     => api.delete(`/workflow/requests/${id}/`),

  // Budget (linked to a request)
  getBudget:           (requestId)          => api.get(`/workflow/requests/${requestId}/budget/`),
  updateBudget:        (requestId, d)       => api.patch(`/workflow/requests/${requestId}/budget/`, d),
  getBudgetItems:      (requestId)          => api.get(`/workflow/requests/${requestId}/budget/items/`),
  addBudgetItem:       (requestId, d)       => api.post(`/workflow/requests/${requestId}/budget/items/`, d),
  updateBudgetItem:    (requestId, itemId, d) => api.patch(`/workflow/requests/${requestId}/budget/items/${itemId}/`, d),
  deleteBudgetItem:    (requestId, itemId) => api.delete(`/workflow/requests/${requestId}/budget/items/${itemId}/`),

  // Admin workflow actions
  adminReview:         (id, d)  => api.post(`/workflow/requests/${id}/admin-review/`, d),
  submitToERMAX:       (id, d)  => api.post(`/workflow/requests/${id}/submit-to-ermax/`, d),
  recordERMAXResponse: (id, d)  => api.post(`/workflow/requests/${id}/ermax-response/`, d),
  generatePayment:     (id, d)  => api.post(`/workflow/requests/${id}/generate-payment/`, d),

  // HOD action
  hodReview:           (id, d)  => api.post(`/workflow/requests/${id}/hod-review/`, d),

  // Audit history
  adminHistory:        (id)     => api.get(`/workflow/requests/${id}/admin-history/`),
  hodHistory:          (id)     => api.get(`/workflow/requests/${id}/hod-history/`),
  ermaxHistory:        (id)     => api.get(`/workflow/requests/${id}/ermax-history/`),

  // Dashboard stats
  applicantDash:       ()       => api.get('/workflow/dashboard/applicant/'),
  hodDash:             ()       => api.get('/workflow/dashboard/hod/'),
  adminWorkflowDash:   ()       => api.get('/workflow/dashboard/admin/'),
}
