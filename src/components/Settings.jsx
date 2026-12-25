import React, { useEffect, useState } from 'react';
import './Settings.css';
import { getApiErrorMessage } from '../api/client';
import {
  getDepartments,
  createDepartment,
  getEmployees,
  updateEmployee,
  assignEmployeeManager,
  checkHealth,
} from '../api/ems';

export default function Settings({ user }) {
  const isAdmin = user?.role === 'HR_ADMIN';

  const [departments, setDepartments] = useState([]);
  const [employees, setEmployees] = useState([]);
  const [loadingDepts, setLoadingDepts] = useState(true);
  const [health, setHealth] = useState('Checking...');
  const [activeModal, setActiveModal] = useState(null); // 'departments' | 'roles' | 'reporting'
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [saving, setSaving] = useState(false);

  // Modal form states
  const [newDeptName, setNewDeptName] = useState('');
  const [selectedEmpId, setSelectedEmpId] = useState('');
  const [selectedRole, setSelectedRole] = useState('EMPLOYEE');
  const [selectedManagerId, setSelectedManagerId] = useState('');

  const loadData = async () => {
    const [deptRes, empRes, healthRes] = await Promise.allSettled([
      getDepartments(0, 100),
      getEmployees(0, 100),
      checkHealth(),
    ]);

    if (deptRes.status === 'fulfilled' && Array.isArray(deptRes.value)) {
      setDepartments(deptRes.value);
    }
    if (empRes.status === 'fulfilled' && Array.isArray(empRes.value)) {
      setEmployees(empRes.value);
    }
    if (healthRes.status === 'fulfilled') {
      const status =
        typeof healthRes.value === 'string'
          ? healthRes.value
          : healthRes.value?.status || 'Online';
      setHealth(status);
    } else {
      setHealth('Unavailable');
    }
  };

  useEffect(() => {
    let active = true;
    Promise.allSettled([
      getDepartments(0, 100),
      getEmployees(0, 100),
      checkHealth(),
    ]).then(([deptRes, empRes, healthRes]) => {
      if (!active) return;
      if (deptRes.status === 'fulfilled' && Array.isArray(deptRes.value)) {
        setDepartments(deptRes.value);
      }
      if (empRes.status === 'fulfilled' && Array.isArray(empRes.value)) {
        setEmployees(empRes.value);
      }
      if (healthRes.status === 'fulfilled') {
        const status =
          typeof healthRes.value === 'string'
            ? healthRes.value
            : healthRes.value?.status || 'Online';
        setHealth(status);
      } else {
        setHealth('Unavailable');
      }
      setLoadingDepts(false);
    });

    return () => {
      active = false;
    };
  }, []);

  const openModal = (type) => {
    setError('');
    setMessage('');
    setNewDeptName('');
    const firstEmp = employees[0];
    setSelectedEmpId(firstEmp ? String(firstEmp.id) : '');
    setSelectedRole(firstEmp ? firstEmp.role : 'EMPLOYEE');
    setSelectedManagerId(
      firstEmp?.manager_id ? String(firstEmp.manager_id) : ''
    );
    setActiveModal(type);
  };

  const handleCreateDepartment = async (e) => {
    e.preventDefault();
    if (!newDeptName.trim()) return;

    setSaving(true);
    setError('');
    try {
      await createDepartment(newDeptName.trim());
      setNewDeptName('');
      setMessage('Department created.');
      await loadData();
    } catch (err) {
      setError(getApiErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const handleUpdateRole = async (e) => {
    e.preventDefault();
    if (!selectedEmpId) return;

    setSaving(true);
    setError('');
    try {
      await updateEmployee(Number(selectedEmpId), { role: selectedRole });
      setMessage('Employee role updated.');
      await loadData();
    } catch (err) {
      setError(getApiErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const handleAssignManager = async (e) => {
    e.preventDefault();
    if (!selectedEmpId || !selectedManagerId) return;

    setSaving(true);
    setError('');
    try {
      await assignEmployeeManager(Number(selectedEmpId), Number(selectedManagerId));
      setMessage('Reporting line updated.');
      await loadData();
    } catch (err) {
      setError(getApiErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="settings-page">
      <header className="content-header">
        <h1>HR administration and notifications</h1>
        <p>Option A • sidebar workspace</p>
      </header>

      <div className="settings-container-card">
        <h2 className="settings-section-title">Access &amp; reporting settings</h2>

        <div className="settings-list">
          <div className="settings-row">
            <span className="setting-label">Departments</span>
            <span className="setting-value">
              {loadingDepts
                ? 'Loading...'
                : departments.length > 0
                ? departments.map((d) => d.name).join(', ')
                : 'No departments created yet'}
            </span>
            <button
              type="button"
              className="setting-edit-btn"
              onClick={() => openModal('departments')}
            >
              {isAdmin ? 'Manage →' : 'View →'}
            </button>
          </div>

          <div className="settings-row">
            <span className="setting-label">Roles</span>
            <span className="setting-value">HR admin, manager, employee</span>
            {isAdmin ? (
              <button
                type="button"
                className="setting-edit-btn"
                onClick={() => openModal('roles')}
              >
                Edit →
              </button>
            ) : (
              <span className="setting-readonly">Admin only</span>
            )}
          </div>

          <div className="settings-row">
            <span className="setting-label">Reporting lines</span>
            <span className="setting-value">Manager assignments and hierarchy</span>
            {isAdmin ? (
              <button
                type="button"
                className="setting-edit-btn"
                onClick={() => openModal('reporting')}
              >
                Edit →
              </button>
            ) : (
              <span className="setting-readonly">Admin only</span>
            )}
          </div>

          <div className="settings-row">
            <span className="setting-label">Account &amp; API status</span>
            <span className="setting-value">
              {user?.email} ({user?.role?.replace('_', ' ')}) · API: {health}
            </span>
            <span
              className={`setting-status ${
                health === 'Unavailable'
                  ? 'disconnected'
                  : health === 'Checking...'
                  ? 'checking'
                  : 'connected'
              }`}
            >
              {health === 'Unavailable'
                ? 'Disconnected'
                : health === 'Checking...'
                ? 'Checking'
                : 'Connected'}
            </span>
          </div>
        </div>
      </div>

      {activeModal === 'departments' && (
        <div
          className="settings-modal-overlay"
          onClick={() => setActiveModal(null)}
        >
          <div
            className="settings-modal-box"
            onClick={(e) => e.stopPropagation()}
          >
            <h3>Departments</h3>
            <p className="settings-modal-help">
              Existing departments ({departments.length})
            </p>

            {error && <p className="settings-error">{error}</p>}
            {message && <p className="settings-success">{message}</p>}

            <div className="dept-chip-list">
              {departments.length === 0 ? (
                <span className="setting-value">None yet</span>
              ) : (
                departments.map((d) => (
                  <span key={d.id} className="dept-chip">
                    {d.name}
                  </span>
                ))
              )}
            </div>

            {isAdmin && (
              <form onSubmit={handleCreateDepartment}>
                <label className="settings-input-label" htmlFor="dept-name">
                  New department name
                </label>
                <input
                  id="dept-name"
                  type="text"
                  className="settings-input"
                  placeholder="e.g. Engineering"
                  maxLength={100}
                  value={newDeptName}
                  onChange={(e) => setNewDeptName(e.target.value)}
                  required
                />

                <div className="settings-modal-actions">
                  <button
                    type="button"
                    className="settings-cancel-btn"
                    onClick={() => setActiveModal(null)}
                  >
                    Close
                  </button>
                  <button
                    type="submit"
                    className="settings-save-btn"
                    disabled={saving}
                  >
                    {saving ? 'Adding...' : 'Add department'}
                  </button>
                </div>
              </form>
            )}

            {!isAdmin && (
              <div className="settings-modal-actions">
                <button
                  type="button"
                  className="settings-cancel-btn"
                  onClick={() => setActiveModal(null)}
                >
                  Close
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {activeModal === 'roles' && (
        <div
          className="settings-modal-overlay"
          onClick={() => setActiveModal(null)}
        >
          <div
            className="settings-modal-box"
            onClick={(e) => e.stopPropagation()}
          >
            <h3>Update employee role</h3>
            <p className="settings-modal-help">
              Select an employee and assign their permission level.
            </p>

            {error && <p className="settings-error">{error}</p>}
            {message && <p className="settings-success">{message}</p>}

            <form onSubmit={handleUpdateRole}>
              <label className="settings-input-label">Employee</label>
              <select
                className="settings-input"
                value={selectedEmpId}
                onChange={(e) => {
                  const id = e.target.value;
                  setSelectedEmpId(id);
                  const found = employees.find((emp) => String(emp.id) === id);
                  if (found) setSelectedRole(found.role);
                }}
                required
              >
                {employees.map((emp) => (
                  <option key={emp.id} value={emp.id}>
                    {emp.full_name} ({emp.role.replace('_', ' ')})
                  </option>
                ))}
              </select>

              <label className="settings-input-label">Role</label>
              <select
                className="settings-input"
                value={selectedRole}
                onChange={(e) => setSelectedRole(e.target.value)}
              >
                <option value="EMPLOYEE">Employee</option>
                <option value="MANAGER">Manager</option>
                <option value="HR_ADMIN">HR Admin</option>
              </select>

              <div className="settings-modal-actions">
                <button
                  type="button"
                  className="settings-cancel-btn"
                  onClick={() => setActiveModal(null)}
                >
                  Close
                </button>
                <button
                  type="submit"
                  className="settings-save-btn"
                  disabled={saving}
                >
                  {saving ? 'Saving...' : 'Save changes'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {activeModal === 'reporting' && (
        <div
          className="settings-modal-overlay"
          onClick={() => setActiveModal(null)}
        >
          <div
            className="settings-modal-box"
            onClick={(e) => e.stopPropagation()}
          >
            <h3>Assign reporting line</h3>
            <p className="settings-modal-help">
              Choose an employee and assign their direct manager.
            </p>

            {error && <p className="settings-error">{error}</p>}
            {message && <p className="settings-success">{message}</p>}

            <form onSubmit={handleAssignManager}>
              <label className="settings-input-label">Employee</label>
              <select
                className="settings-input"
                value={selectedEmpId}
                onChange={(e) => {
                  const id = e.target.value;
                  setSelectedEmpId(id);
                  const found = employees.find((emp) => String(emp.id) === id);
                  setSelectedManagerId(
                    found?.manager_id ? String(found.manager_id) : ''
                  );
                }}
                required
              >
                {employees.map((emp) => (
                  <option key={emp.id} value={emp.id}>
                    {emp.full_name}
                  </option>
                ))}
              </select>

              <label className="settings-input-label">Manager</label>
              <select
                className="settings-input"
                value={selectedManagerId}
                onChange={(e) => setSelectedManagerId(e.target.value)}
                required
              >
                <option value="">Select manager...</option>
                {employees
                  .filter((emp) => String(emp.id) !== selectedEmpId)
                  .map((emp) => (
                    <option key={emp.id} value={emp.id}>
                      {emp.full_name} ({emp.role.replace('_', ' ')})
                    </option>
                  ))}
              </select>

              <div className="settings-modal-actions">
                <button
                  type="button"
                  className="settings-cancel-btn"
                  onClick={() => setActiveModal(null)}
                >
                  Close
                </button>
                <button
                  type="submit"
                  className="settings-save-btn"
                  disabled={saving}
                >
                  {saving ? 'Saving...' : 'Assign manager'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
