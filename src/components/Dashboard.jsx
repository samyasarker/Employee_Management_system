import React, { useEffect, useState } from "react";
import "./Dashboard.css";
import People from "./People";
import Activity from "./Activity";
import Organization from "./Organization";
import Reports from "./Reports";
import Settings from "./Settings";
import {
  getEmployees,
  getDepartments,
  getTeamActivityLogs,
  getMyActivityLogs,
} from "../api/ems";

export default function Dashboard({ user, onLogout }) {
  const [todayStr] = useState(() => new Date().toISOString().slice(0, 10));
  const [activeTab, setActiveTab] = useState("overview");
  const [loading, setLoading] = useState(true);
  const [employees, setEmployees] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [teamLogs, setTeamLogs] = useState([]);
  const [myLogs, setMyLogs] = useState([]);

  const isManagerOrAdmin =
    user?.role === "HR_ADMIN" || user?.role === "MANAGER";

  useEffect(() => {
    if (activeTab !== "overview") return;

    const loadOverview = async () => {
      setLoading(true);
      const [empRes, deptRes, teamRes, myRes] = await Promise.allSettled([
        getEmployees(0, 100),
        getDepartments(0, 100),
        isManagerOrAdmin ? getTeamActivityLogs(todayStr) : Promise.resolve([]),
        getMyActivityLogs(0, 20),
      ]);

      if (empRes.status === "fulfilled" && Array.isArray(empRes.value)) {
        setEmployees(empRes.value);
      }
      if (deptRes.status === "fulfilled" && Array.isArray(deptRes.value)) {
        setDepartments(deptRes.value);
      }
      if (teamRes.status === "fulfilled" && Array.isArray(teamRes.value)) {
        setTeamLogs(teamRes.value);
      }
      if (myRes.status === "fulfilled" && Array.isArray(myRes.value)) {
        setMyLogs(myRes.value);
      }
      setLoading(false);
    };

    loadOverview();
  }, [activeTab, isManagerOrAdmin, todayStr]);

  const activeEmployees = employees.filter((e) => e.is_active);
  const unassignedManagers = activeEmployees.filter(
    (e) => e.manager_id === null && e.role !== "HR_ADMIN"
  );

  const submittedTeamLogs = teamLogs.filter((t) => t.status === "submitted");
  const missingTeamLogs = teamLogs.filter((t) => t.status === "missing");
  const pendingReviews = submittedTeamLogs.filter(
    (t) => t.log && !t.log.review_status
  );

  const completionRate =
    teamLogs.length > 0
      ? Math.round((submittedTeamLogs.length / teamLogs.length) * 100)
      : null;

  const submittedToday = myLogs.some(
    (l) => (l.log_date || "").slice(0, 10) === todayStr
  );

  // Per-department activity completion
  const empById = Object.fromEntries(employees.map((e) => [e.id, e]));
  const deptStats = departments.map((dept) => {
    const logsInDept = teamLogs.filter(
      (item) => empById[item.employee_id]?.department_id === dept.id
    );
    const submittedCount = logsInDept.filter(
      (item) => item.status === "submitted"
    ).length;
    const pct =
      logsInDept.length > 0
        ? Math.round((submittedCount / logsInDept.length) * 100)
        : 0;
    return {
      id: dept.id,
      name: dept.name,
      total: logsInDept.length,
      pct,
    };
  });

  const navItems = [
    { id: "overview", label: "Overview" },
    { id: "people", label: "People" },
    { id: "organization", label: "Organization" },
    { id: "activity", label: "Activity" },
    { id: "reports", label: "Reports" },
    { id: "settings", label: "Settings" },
  ];

  return (
    <div className="dashboard-container">
      <aside className="sidebar">
        <div className="sidebar-title">
          <h2>PEOPLE</h2>
          <span>WORKSPACE</span>
        </div>

        <ul className="sidebar-menu">
          {navItems.map((item) => (
            <li
              key={item.id}
              className={activeTab === item.id ? "active" : ""}
            >
              <a
                href={`#${item.id}`}
                onClick={(e) => {
                  e.preventDefault();
                  setActiveTab(item.id);
                }}
              >
                {item.label}
              </a>
            </li>
          ))}
        </ul>

        <div className="sidebar-footer">
          <div className="sidebar-user">
            <div className="sidebar-user-name">{user?.full_name || "User"}</div>
            <div className="sidebar-user-role">
              {user?.role?.replace("_", " ") || ""}
            </div>
          </div>
          <button
            type="button"
            className="logout-btn"
            onClick={onLogout}
          >
            Log out
          </button>
        </div>
      </aside>

      <main className="main-content">
        {activeTab === "people" ? (
          <People user={user} />
        ) : activeTab === "organization" ? (
          <Organization user={user} />
        ) : activeTab === "activity" ? (
          <Activity user={user} />
        ) : activeTab === "reports" ? (
          <Reports user={user} />
        ) : activeTab === "settings" ? (
          <Settings user={user} />
        ) : (
          <>
            <header className="content-header">
              <h1>Dashboard / home</h1>
              <p>Option A • sidebar workspace</p>
            </header>

            {loading ? (
              <p className="overview-note">Loading workspace summary...</p>
            ) : (
              <>
                <div className="metrics-grid">
                  <div className="metric-card">
                    <span className="card-title">EMPLOYEES</span>
                    <h2>{employees.length}</h2>
                    <span className="card-footer positive">
                      {activeEmployees.length} active
                    </span>
                  </div>

                  <div className="metric-card">
                    <span className="card-title">TEAMS</span>
                    <h2>{departments.length}</h2>
                    <span className="card-footer info">
                      Active teams
                    </span>
                  </div>

                  <div className="metric-card">
                    <span className="card-title">TODAY&apos;S LOGS</span>
                    <h2>
                      {completionRate !== null
                        ? `${completionRate}%`
                        : submittedToday
                        ? "Done"
                        : "Pending"}
                    </h2>
                    <span className="card-footer warning">
                      {completionRate !== null
                        ? `${missingTeamLogs.length} missing`
                        : submittedToday
                        ? "Submitted today"
                        : "Not submitted yet"}
                    </span>
                  </div>

                  <div className="metric-card">
                    <span className="card-title">
                      {isManagerOrAdmin ? "REPORTS DUE" : "MY LOGS"}
                    </span>
                    <h2>
                      {isManagerOrAdmin ? pendingReviews.length : myLogs.length}
                    </h2>
                    <span className="card-footer action">
                      {isManagerOrAdmin ? "Review today" : "Recent entries"}
                    </span>
                  </div>
                </div>

                <div className="bottom-grid">
                  <div className="card activity-card">
                    <h3>Activity completion</h3>

                    {deptStats.length === 0 ? (
                      <p className="overview-note">
                        No department activity data available yet.
                      </p>
                    ) : (
                      deptStats.map((dept) => (
                        <div className="progress-item" key={dept.id}>
                          <span className="dept-name">{dept.name}</span>
                          <div className="progress-bar-bg">
                            <div
                              className="progress-bar-fill"
                              style={{ width: `${dept.pct}%` }}
                            ></div>
                          </div>
                          <span className="percentage">{dept.pct}%</span>
                        </div>
                      ))
                    )}
                  </div>

                  <div className="card attention-card">
                    <h3>Needs attention</h3>
                    <ul>
                      {isManagerOrAdmin ? (
                        <>
                          <li>
                            <button
                              type="button"
                              className="attention-link"
                              onClick={() => setActiveTab("activity")}
                            >
                              {pendingReviews.length} approval
                              {pendingReviews.length === 1 ? "" : "s"} awaiting
                              you
                            </button>
                          </li>
                          <li>
                            <button
                              type="button"
                              className="attention-link"
                              onClick={() => setActiveTab("activity")}
                            >
                              {missingTeamLogs.length} activity log
                              {missingTeamLogs.length === 1 ? "" : "s"} missing
                            </button>
                          </li>
                          <li>
                            {user?.role === "HR_ADMIN" ? (
                              <button
                                type="button"
                                className="attention-link"
                                onClick={() => setActiveTab("people")}
                              >
                                {unassignedManagers.length} reporting line
                                {unassignedManagers.length === 1 ? "" : "s"}{" "}
                                unassigned
                              </button>
                            ) : (
                              <button
                                type="button"
                                className="attention-link"
                                onClick={() => setActiveTab("activity")}
                              >
                                {submittedToday
                                  ? "Your daily log is submitted today"
                                  : "Submit your daily activity log"}
                              </button>
                            )}
                          </li>
                        </>
                      ) : (
                        <li>
                          <button
                            type="button"
                            className="attention-link"
                            onClick={() => setActiveTab("activity")}
                          >
                            {submittedToday
                              ? "Your daily log is submitted today"
                              : "Submit your daily activity log"}
                          </button>
                        </li>
                      )}
                    </ul>
                  </div>
                </div>
              </>
            )}
          </>
        )}
      </main>
    </div>
  );
}
