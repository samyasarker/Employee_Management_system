import React, { useEffect, useState } from 'react';
import './Reports.css';
import { getApiErrorMessage } from '../api/client';
import {
  getEmployees,
  getDepartments,
  getManagerReports,
  getEmployeeActivity,
  getMyActivityLogs,
} from '../api/ems';

function formatRole(role = '') {
  if (role === 'HR_ADMIN') return 'HR Admin';
  return role
    .toLowerCase()
    .replace('_', ' ')
    .replace(/\b\w/g, (c) => c.toUpperCase());
}

export default function Reports({ user }) {
  const isAdmin = user?.role === 'HR_ADMIN';
  const isManager = user?.role === 'MANAGER';

  const [managers, setManagers] = useState([]);
  const [selectedManagerId, setSelectedManagerId] = useState(
    isManager ? String(user.id) : ''
  );
  const [departments, setDepartments] = useState([]);
  const [reports, setReports] = useState([]);
  const [myLogs, setMyLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [selectedEmployee, setSelectedEmployee] = useState(null);
  const [employeeLogs, setEmployeeLogs] = useState([]);
  const [loadingLogs, setLoadingLogs] = useState(false);

  useEffect(() => {
    const loadInitial = async () => {
      setLoading(true);
      setError('');
      try {
        if (isAdmin || isManager) {
          const [empList, deptList] = await Promise.all([
            getEmployees(0, 100),
            getDepartments(0, 100),
          ]);
          setDepartments(deptList);
          const managerOptions = empList.filter(
            (e) => e.role === 'MANAGER' || e.role === 'HR_ADMIN'
          );
          setManagers(managerOptions);

          const initialId = isManager
            ? String(user.id)
            : managerOptions[0]
            ? String(managerOptions[0].id)
            : '';
          setSelectedManagerId(initialId);

          if (initialId) {
            const directReports = await getManagerReports(Number(initialId));
            setReports(directReports);
          } else {
            setReports([]);
          }
        } else {
          const logs = await getMyActivityLogs(0, 50);
          setMyLogs(logs);
        }
      } catch (err) {
        setError(getApiErrorMessage(err));
      } finally {
        setLoading(false);
      }
    };

    loadInitial();
  }, [isAdmin, isManager, user?.id]);

  const handleManagerChange = async (managerId) => {
    setSelectedManagerId(managerId);
    if (!managerId) {
      setReports([]);
      return;
    }
    setLoading(true);
    setError('');
    try {
      const directReports = await getManagerReports(Number(managerId));
      setReports(directReports);
    } catch (err) {
      setError(getApiErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  const handleViewEmployeeLogs = async (emp) => {
    setSelectedEmployee(emp);
    setEmployeeLogs([]);
    setLoadingLogs(true);
    try {
      const logs = await getEmployeeActivity(emp.id, 0, 50);
      setEmployeeLogs(logs);
    } catch (err) {
      setError(getApiErrorMessage(err));
    } finally {
      setLoadingLogs(false);
    }
  };

  const deptNameById = Object.fromEntries(departments.map((d) => [d.id, d.name]));

  return (
    <div className="reports-page">
      <header className="content-header">
        <h1>{isAdmin || isManager ? 'Direct reports' : 'My activity report'}</h1>
        <p>Option A • sidebar workspace</p>
      </header>

      {error && <p className="reports-error">{error}</p>}

      {isAdmin || isManager ? (
        <div className="reports-card">
          <div className="reports-header">
            <h2>Team reporting list</h2>
            {isAdmin && managers.length > 0 && (
              <select
                className="reports-select"
                value={selectedManagerId}
                onChange={(e) => handleManagerChange(e.target.value)}
              >
                {managers.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.full_name} ({m.role.replace('_', ' ')})
                  </option>
                ))}
              </select>
            )}
          </div>

          {loading ? (
            <p className="reports-empty">Loading direct reports...</p>
          ) : reports.length === 0 ? (
            <p className="reports-empty">No direct reports found for this manager.</p>
          ) : (
            <div className="reports-list">
              <div className="reports-table-head">
                <div>EMPLOYEE</div>
                <div>ROLE / DEPARTMENT</div>
                <div>STATUS</div>
                <div>ACTIVITY</div>
              </div>
              {reports.map((emp) => (
                <div className="reports-row" key={emp.id}>
                  <div>
                    <div className="reports-emp-name">{emp.full_name}</div>
                    <div className="reports-emp-email">{emp.email}</div>
                  </div>
                  <div>
                    {formatRole(emp.role)}
                    {emp.department_id && deptNameById[emp.department_id]
                      ? ` • ${deptNameById[emp.department_id]}`
                      : ''}
                  </div>
                  <div className={emp.is_active ? 'reports-active' : 'reports-inactive'}>
                    {emp.is_active ? 'Active' : 'Inactive'}
                  </div>
                  <div>
                    <button
                      type="button"
                      className="reports-action-btn"
                      onClick={() => handleViewEmployeeLogs(emp)}
                    >
                      View activity →
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      ) : (
        <div className="reports-card">
          <div className="reports-header">
            <h2>My submitted logs</h2>
          </div>

          {loading ? (
            <p className="reports-empty">Loading your logs...</p>
          ) : myLogs.length === 0 ? (
            <p className="reports-empty">You have not submitted any activity logs yet.</p>
          ) : (
            <div className="reports-log-list">
              {myLogs.map((log) => (
                <div className="reports-log-item" key={log.id}>
                  <div className="reports-log-meta">
                    <span>{new Date(log.log_date).toLocaleDateString()}</span>
                    <span className="reports-review-badge">
                      {log.review_status
                        ? log.review_status.replace('_', ' ')
                        : 'Pending review'}
                    </span>
                  </div>
                  <p className="reports-log-body">{log.content}</p>
                  {log.review_comment && (
                    <p className="reports-review-comment">
                      Manager note: {log.review_comment}
                    </p>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {selectedEmployee && (
        <div
          className="modal-overlay"
          onClick={() => setSelectedEmployee(null)}
        >
          <div className="modal-box reports-modal" onClick={(e) => e.stopPropagation()}>
            <h3>{selectedEmployee.full_name} — Activity History</h3>
            <p>{selectedEmployee.email}</p>

            {loadingLogs ? (
              <p className="reports-empty">Loading logs...</p>
            ) : employeeLogs.length === 0 ? (
              <p className="reports-empty">No activity logs submitted yet.</p>
            ) : (
              <div className="reports-modal-logs">
                {employeeLogs.map((log) => (
                  <div className="reports-log-item" key={log.id}>
                    <div className="reports-log-meta">
                      <span>{new Date(log.log_date).toLocaleDateString()}</span>
                      <span className="reports-review-badge">
                        {log.review_status
                          ? log.review_status.replace('_', ' ')
                          : 'Pending review'}
                      </span>
                    </div>
                    <p className="reports-log-body">{log.content}</p>
                    {log.review_comment && (
                      <p className="reports-review-comment">
                        Review note: {log.review_comment}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            )}

            <div className="modal-actions">
              <button
                type="button"
                className="cancel-btn"
                onClick={() => setSelectedEmployee(null)}
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
