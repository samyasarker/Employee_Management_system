import React, { useEffect, useState } from 'react';
import './People.css';
import { getApiErrorMessage } from '../api/client';
import {
  getEmployees,
  getDepartments,
  createEmployee,
  updateEmployee,
  assignEmployeeManager,
  deactivateEmployee,
  getEmployeeActivity,
} from '../api/ems';

function getInitials(name = '') {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length >= 2) {
    return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
  }
  return name.slice(0, 2).toUpperCase() || '?';
}

function formatRole(role = '') {
  if (role === 'HR_ADMIN') return 'HR Admin';
  return role
    .toLowerCase()
    .replace('_', ' ')
    .replace(/\b\w/g, (c) => c.toUpperCase());
}

const emptyForm = {
  full_name: '',
  email: '',
  password: '',
  role: 'EMPLOYEE',
  department_id: '',
  manager_id: '',
};

function People({ user }) {
  const isAdmin = user?.role === 'HR_ADMIN';

  const [employees, setEmployees] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [showModal, setShowModal] = useState(false);
  const [editingEmployee, setEditingEmployee] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [saving, setSaving] = useState(false);
  const [modalError, setModalError] = useState('');
  const [selectedProfile, setSelectedProfile] = useState(null);
  const [profileLogs, setProfileLogs] = useState([]);
  const [loadingProfileLogs, setLoadingProfileLogs] = useState(false);

  const loadData = async () => {
    setLoading(true);
    setError('');
    try {
      const [empList, deptList] = await Promise.all([
        getEmployees(0, 100),
        getDepartments(0, 100),
      ]);
      setEmployees(empList);
      setDepartments(deptList);
    } catch (err) {
      setError(getApiErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let active = true;
    Promise.all([getEmployees(0, 100), getDepartments(0, 100)])
      .then(([empList, deptList]) => {
        if (!active) return;
        setEmployees(empList);
        setDepartments(deptList);
      })
      .catch((err) => {
        if (active) setError(getApiErrorMessage(err));
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  const deptById = Object.fromEntries(departments.map((d) => [d.id, d.name]));
  const empById = Object.fromEntries(employees.map((e) => [e.id, e]));

  const filteredEmployees = employees.filter((employee) => {
    const q = search.toLowerCase();
    const deptName = (deptById[employee.department_id] || '').toLowerCase();
    return (
      employee.full_name.toLowerCase().includes(q) ||
      employee.email.toLowerCase().includes(q) ||
      employee.role.toLowerCase().includes(q) ||
      deptName.includes(q)
    );
  });

  const openAddModal = () => {
    setEditingEmployee(null);
    setForm(emptyForm);
    setModalError('');
    setShowModal(true);
  };

  const openEditModal = (emp) => {
    setEditingEmployee(emp);
    setForm({
      full_name: emp.full_name,
      email: emp.email,
      password: '',
      role: emp.role,
      department_id: emp.department_id ? String(emp.department_id) : '',
      manager_id: emp.manager_id ? String(emp.manager_id) : '',
    });
    setModalError('');
    setShowModal(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    setModalError('');

    try {
      const department_id = form.department_id ? Number(form.department_id) : null;
      const manager_id = form.manager_id ? Number(form.manager_id) : null;

      if (editingEmployee) {
        await updateEmployee(editingEmployee.id, {
          full_name: form.full_name.trim(),
          email: form.email.trim(),
          role: form.role,
          department_id,
        });

        if (manager_id && manager_id !== editingEmployee.manager_id) {
          await assignEmployeeManager(editingEmployee.id, manager_id);
        }
      } else {
        await createEmployee({
          full_name: form.full_name.trim(),
          email: form.email.trim(),
          password: form.password,
          role: form.role,
          department_id,
          manager_id,
        });
      }

      setShowModal(false);
      await loadData();
    } catch (err) {
      setModalError(getApiErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const handleDeactivate = async (emp) => {
    const confirmed = window.confirm(`Deactivate ${emp.full_name}?`);
    if (!confirmed) return;

    setError('');
    try {
      await deactivateEmployee(emp.id);
      await loadData();
    } catch (err) {
      setError(getApiErrorMessage(err));
    }
  };

  const handleOpenProfile = async (emp) => {
    setSelectedProfile(emp);
    setProfileLogs([]);
    setLoadingProfileLogs(true);
    try {
      const logs = await getEmployeeActivity(emp.id, 0, 20);
      setProfileLogs(Array.isArray(logs) ? logs : []);
    } catch {
      setProfileLogs([]);
    } finally {
      setLoadingProfileLogs(false);
    }
  };

  return (
    <div className="people-content">
      <header className="content-header">
        <h1>Employee directory and profile</h1>
        <p>Option A • sidebar workspace</p>
      </header>

      {error && <p className="people-error">{error}</p>}

      <div className="employee-box">
        <div className="top-area">
          <input
            type="text"
            placeholder="Search employees, teams, titles..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          {isAdmin && (
            <button type="button" className="add-button" onClick={openAddModal}>
              + Add employee
            </button>
          )}
        </div>

        <div className={`table-head ${isAdmin ? 'with-actions' : ''}`}>
          <div>EMPLOYEE</div>
          <div>TITLE / TEAM</div>
          <div>MANAGER</div>
          <div>STATUS</div>
          {isAdmin && <div>ACTIONS</div>}
        </div>

        {loading ? (
          <p className="people-empty">Loading employees...</p>
        ) : filteredEmployees.length === 0 ? (
          <p className="people-empty">No employees found.</p>
        ) : (
          filteredEmployees.map((employee) => (
            <div
              className={`employee-row ${isAdmin ? 'with-actions' : ''}`}
              key={employee.id}
              onClick={() => handleOpenProfile(employee)}
            >
              <div className="employee-name">
                <div className="avatar">{getInitials(employee.full_name)}</div>
                <span>{employee.full_name}</span>
              </div>
              <div className="employee-role-team">
                {formatRole(employee.role)}
                {employee.department_id && deptById[employee.department_id]
                  ? ` • ${deptById[employee.department_id]}`
                  : ''}
              </div>
              <div className="employee-manager">
                <span className="mobile-label">Manager: </span>
                {employee.manager_id && empById[employee.manager_id]
                  ? empById[employee.manager_id].full_name
                  : '—'}
              </div>
              <div className={`status ${employee.is_active ? '' : 'inactive'}`}>
                {employee.is_active ? 'Active' : 'Inactive'}
              </div>
              {isAdmin && (
                <div
                  className="row-actions"
                  onClick={(e) => e.stopPropagation()}
                >
                  <button
                    type="button"
                    className="link-btn"
                    onClick={() => openEditModal(employee)}
                  >
                    Edit
                  </button>
                  {employee.is_active && employee.id !== user?.id && (
                    <button
                      type="button"
                      className="link-btn danger"
                      onClick={() => handleDeactivate(employee)}
                    >
                      Deactivate
                    </button>
                  )}
                </div>
              )}
            </div>
          ))
        )}
      </div>

      {selectedProfile && (
        <div
          className="modal-overlay"
          onClick={() => setSelectedProfile(null)}
        >
          <div className="modal-box" onClick={(e) => e.stopPropagation()}>
            <div className="profile-header">
              <div className="avatar">{getInitials(selectedProfile.full_name)}</div>
              <div>
                <h3>{selectedProfile.full_name}</h3>
                <p style={{ margin: 0, fontSize: '13px', color: '#64748b' }}>
                  {selectedProfile.email}
                </p>
              </div>
            </div>

            <div className="profile-grid">
              <div>
                <div className="profile-field-label">Role</div>
                <div className="profile-field-value">
                  {formatRole(selectedProfile.role)}
                </div>
              </div>
              <div>
                <div className="profile-field-label">Department</div>
                <div className="profile-field-value">
                  {selectedProfile.department_id && deptById[selectedProfile.department_id]
                    ? deptById[selectedProfile.department_id]
                    : '—'}
                </div>
              </div>
              <div>
                <div className="profile-field-label">Manager</div>
                <div className="profile-field-value">
                  {selectedProfile.manager_id && empById[selectedProfile.manager_id]
                    ? empById[selectedProfile.manager_id].full_name
                    : '—'}
                </div>
              </div>
              <div>
                <div className="profile-field-label">Status</div>
                <div
                  className={`profile-field-value status ${
                    selectedProfile.is_active ? '' : 'inactive'
                  }`}
                >
                  {selectedProfile.is_active ? 'Active' : 'Inactive'}
                </div>
              </div>
            </div>

            <div className="profile-activity-title">Recent activity history</div>
            {loadingProfileLogs ? (
              <p className="people-empty" style={{ padding: '6px 0' }}>
                Loading activity...
              </p>
            ) : profileLogs.length === 0 ? (
              <p className="people-empty" style={{ padding: '6px 0' }}>
                No activity logs recorded yet.
              </p>
            ) : (
              <div className="profile-activity-list">
                {profileLogs.map((log) => (
                  <div className="profile-activity-item" key={log.id}>
                    <div className="profile-activity-meta">
                      <span>{new Date(log.log_date).toLocaleDateString()}</span>
                      <span>
                        {log.review_status
                          ? log.review_status.replace('_', ' ')
                          : 'Pending review'}
                      </span>
                    </div>
                    <div>{log.content}</div>
                  </div>
                ))}
              </div>
            )}

            <div className="modal-actions">
              <button
                type="button"
                className="cancel-btn"
                onClick={() => setSelectedProfile(null)}
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal-box" onClick={(e) => e.stopPropagation()}>
            <h3>{editingEmployee ? 'Edit employee' : 'Add employee'}</h3>
            <p>
              {editingEmployee
                ? 'Update employee details and reporting line.'
                : 'Create a new employee account.'}
            </p>

            {modalError && <p className="people-error">{modalError}</p>}

            <form onSubmit={handleSave} className="people-form">
              <label>Full name</label>
              <input
                type="text"
                value={form.full_name}
                onChange={(e) => setForm({ ...form, full_name: e.target.value })}
                required
              />

              <label>Email</label>
              <input
                type="email"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                required
              />

              {!editingEmployee && (
                <>
                  <label>Password (min 8 characters)</label>
                  <input
                    type="password"
                    value={form.password}
                    onChange={(e) => setForm({ ...form, password: e.target.value })}
                    minLength={8}
                    required
                  />
                </>
              )}

              <label>Role</label>
              <select
                value={form.role}
                onChange={(e) => setForm({ ...form, role: e.target.value })}
              >
                <option value="EMPLOYEE">Employee</option>
                <option value="MANAGER">Manager</option>
                <option value="HR_ADMIN">HR Admin</option>
              </select>

              <label>Department</label>
              <select
                value={form.department_id}
                onChange={(e) => setForm({ ...form, department_id: e.target.value })}
              >
                <option value="">None</option>
                {departments.map((dept) => (
                  <option key={dept.id} value={dept.id}>
                    {dept.name}
                  </option>
                ))}
              </select>

              <label>Manager</label>
              <select
                value={form.manager_id}
                onChange={(e) => setForm({ ...form, manager_id: e.target.value })}
              >
                <option value="">None</option>
                {employees
                  .filter((e) => !editingEmployee || e.id !== editingEmployee.id)
                  .map((emp) => (
                    <option key={emp.id} value={emp.id}>
                      {emp.full_name} ({emp.role.replace('_', ' ')})
                    </option>
                  ))}
              </select>

              <div className="modal-actions">
                <button
                  type="button"
                  className="cancel-btn"
                  onClick={() => setShowModal(false)}
                >
                  Cancel
                </button>
                <button type="submit" className="add-button" disabled={saving}>
                  {saving ? 'Saving...' : 'Save'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export default People;
