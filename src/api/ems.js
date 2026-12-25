import { apiClient } from './client';

export const checkHealth = () => apiClient.get('/api/v1/health').then((r) => r.data);

export const loginUser = (email, password) =>
  apiClient.post('/api/v1/auth/login', { email, password }).then((r) => r.data);

export const logoutUser = (refreshToken) =>
  apiClient
    .post('/api/v1/auth/logout', refreshToken ? { refresh_token: refreshToken } : {})
    .then((r) => r.data);

export const getCurrentUser = () =>
  apiClient.get('/api/v1/auth/me').then((r) => r.data);

export const requestPasswordReset = (email) =>
  apiClient.post('/api/v1/auth/password-reset/request', { email }).then((r) => r.data);

export const confirmPasswordReset = (token, new_password) =>
  apiClient
    .post('/api/v1/auth/password-reset/confirm', { token, new_password })
    .then((r) => r.data);

export const getEmployees = (skip = 0, limit = 100) =>
  apiClient.get('/api/v1/employees', { params: { skip, limit } }).then((r) => r.data);

export const getEmployeeById = (employeeId) =>
  apiClient.get(`/api/v1/employees/${employeeId}`).then((r) => r.data);

export const createEmployee = (payload) =>
  apiClient.post('/api/v1/employees', payload).then((r) => r.data);

export const updateEmployee = (employeeId, payload) =>
  apiClient.put(`/api/v1/employees/${employeeId}`, payload).then((r) => r.data);

export const assignEmployeeManager = (employeeId, managerId) =>
  apiClient
    .patch(`/api/v1/employees/${employeeId}/manager`, { manager_id: managerId })
    .then((r) => r.data);

export const deactivateEmployee = (employeeId) =>
  apiClient.post(`/api/v1/employees/${employeeId}/deactivate`).then((r) => r.data);

export const getEmployeeActivity = (employeeId, skip = 0, limit = 100) =>
  apiClient
    .get(`/api/v1/employees/${employeeId}/activity`, { params: { skip, limit } })
    .then((r) => r.data);

export const getDepartments = (skip = 0, limit = 100) =>
  apiClient.get('/api/v1/departments', { params: { skip, limit } }).then((r) => r.data);

export const createDepartment = (name) =>
  apiClient.post('/api/v1/departments', { name }).then((r) => r.data);

export const getOrganizationTree = () =>
  apiClient.get('/api/v1/organization/tree').then((r) => r.data);

export const getManagerReports = (managerId, skip = 0, limit = 100) =>
  apiClient
    .get(`/api/v1/managers/${managerId}/reports`, { params: { skip, limit } })
    .then((r) => r.data);
 
export const submitActivityLog = (content) =>
  apiClient.post('/api/v1/activity-logs', { content }).then((r) => r.data);

export const getMyActivityLogs = (skip = 0, limit = 50) =>
  apiClient
    .get('/api/v1/activity-logs/mine', { params: { skip, limit } })
    .then((r) => r.data);

const getTodayIsoDate = () => new Date().toISOString().slice(0, 10);

export const getTeamActivityLogs = (logDate = null, skip = 0, limit = 100) => {
  const params = {
    log_date: logDate || getTodayIsoDate(),
    skip,
    limit,
  };
  return apiClient.get('/api/v1/activity-logs/team', { params }).then((r) => r.data);
};

export const getActivityLogById = (logId) =>
  apiClient.get(`/api/v1/activity-logs/${logId}`).then((r) => r.data);

export const reviewActivityLog = (logId, review_status, comment = null) =>
  apiClient
    .patch(`/api/v1/activity-logs/${logId}/review`, {
      review_status,
      comment: comment || null,
    })
    .then((r) => r.data);
