import React, { useEffect, useState } from 'react';
import './Activity.css';
import { getApiErrorMessage } from '../api/client';
import {
  submitActivityLog,
  getMyActivityLogs,
  getTeamActivityLogs,
  getActivityLogById,
  reviewActivityLog,
  getEmployees,
  getDepartments,
} from '../api/ems';

function getTodayDate() {
  return new Date().toISOString().slice(0, 10);
}

export default function Activity({ user }) {
  const isManagerOrAdmin =
    user?.role === 'HR_ADMIN' || user?.role === 'MANAGER';

  const [view, setView] = useState(isManagerOrAdmin ? 'team' : 'mine');
  const [selectedDate, setSelectedDate] = useState(getTodayDate());
  const [teamLogs, setTeamLogs] = useState([]);
  const [myLogs, setMyLogs] = useState([]);
  const [deptByEmpId, setDeptByEmpId] = useState({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [showModal, setShowModal] = useState(false);
  const [logText, setLogText] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const [selectedLog, setSelectedLog] = useState(null);
  const [reviewStatus, setReviewStatus] = useState('reviewed');
  const [reviewComment, setReviewComment] = useState('');
  const [reviewing, setReviewing] = useState(false);

  const loadLogs = async () => {
    setLoading(true);
    setError('');
    try {
      if (view === 'team' && isManagerOrAdmin) {
        const data = await getTeamActivityLogs(selectedDate, 0, 100);
        setTeamLogs(data);
      } else {
        const data = await getMyActivityLogs(0, 50);
        setMyLogs(data);
      }
    } catch (err) {
      setError(getApiErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let active = true;
    const request =
      view === 'team' && isManagerOrAdmin
        ? getTeamActivityLogs(selectedDate, 0, 100)
        : getMyActivityLogs(0, 50);

    Promise.all([
      request,
      getEmployees(0, 100).catch(() => []),
      getDepartments(0, 100).catch(() => []),
    ])
      .then(([data, empList, deptList]) => {
        if (!active) return;
        const deptNameById = Object.fromEntries(
          (Array.isArray(deptList) ? deptList : []).map((d) => [d.id, d.name])
        );
        const empDeptMap = Object.fromEntries(
          (Array.isArray(empList) ? empList : []).map((emp) => [
            emp.id,
            emp.department_id ? deptNameById[emp.department_id] || '' : '',
          ])
        );
        setDeptByEmpId(empDeptMap);

        if (view === 'team' && isManagerOrAdmin) {
          setTeamLogs(data);
        } else {
          setMyLogs(data);
        }
        setError('');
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
  }, [view, selectedDate, isManagerOrAdmin]);

  const handleSubmitLog = async (e) => {
    e.preventDefault();
    if (!logText.trim()) return;

    setSubmitting(true);
    setError('');
    try {
      await submitActivityLog(logText.trim());
      setLogText('');
      setShowModal(false);
      await loadLogs();
    } catch (err) {
      setError(getApiErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  const handleOpenDetails = async (item) => {
    if (!item.log && !item.content) {
      setSelectedLog({
        name: item.full_name || user?.full_name,
        log: null,
        isMissing: true,
      });
      return;
    }

    const logObj = item.log || item;
    setSelectedLog({
      name: item.full_name || user?.full_name,
      log: logObj,
      isMissing: false,
    });
    setReviewStatus(logObj.review_status || 'reviewed');
    setReviewComment(logObj.review_comment || '');

    try {
      const fresh = await getActivityLogById(logObj.id);
      setSelectedLog({
        name: item.full_name || user?.full_name,
        log: fresh,
        isMissing: false,
      });
      setReviewStatus(fresh.review_status || 'reviewed');
      setReviewComment(fresh.review_comment || '');
    } catch {
      // Keep already-loaded log data if detail refresh fails
    }
  };

  const handleReviewSubmit = async (e) => {
    e.preventDefault();
    if (!selectedLog?.log?.id) return;

    setReviewing(true);
    setError('');
    try {
      const updated = await reviewActivityLog(
        selectedLog.log.id,
        reviewStatus,
        reviewComment.trim() || null
      );
      setSelectedLog((prev) => (prev ? { ...prev, log: updated } : null));
      await loadLogs();
    } catch (err) {
      setError(getApiErrorMessage(err));
    } finally {
      setReviewing(false);
    }
  };

  const formatTime = (iso) => {
    if (!iso) return '';
    return new Date(iso).toLocaleTimeString([], {
      hour: 'numeric',
      minute: '2-digit',
    });
  };

  return (
    <div className="activity-page">
      <header className="content-header">
        <h1>Daily activity tracking</h1>
        <p>Option A • sidebar workspace</p>
      </header>

      {error && <p className="activity-error">{error}</p>}

      <div className="activity-container-card">
        <div className="activity-card-header">
          <h2>Daily activity</h2>

          <div className="filter-group">
            {isManagerOrAdmin && (
              <select
                value={view}
                onChange={(e) => setView(e.target.value)}
                className="filter-select"
              >
                <option value="team">Team logs</option>
                <option value="mine">My logs</option>
              </select>
            )}

            {view === 'team' && isManagerOrAdmin && (
              <input
                type="date"
                value={selectedDate}
                onChange={(e) => setSelectedDate(e.target.value)}
                className="filter-select"
              />
            )}
          </div>
        </div>

        <div className="log-prompt-banner">
          <div className="prompt-text">
            <h4>What did you work on today?</h4>
            <p>Add a brief, work-related update for your manager.</p>
          </div>
          <button
            type="button"
            className="submit-log-btn"
            onClick={() => setShowModal(true)}
          >
            Submit daily log
          </button>
        </div>

        <div className="activity-list">
          {loading ? (
            <p className="activity-empty">Loading activity logs...</p>
          ) : view === 'team' && isManagerOrAdmin ? (
            teamLogs.length === 0 ? (
              <p className="activity-empty">No team activity logs for this date.</p>
            ) : (
              teamLogs.map((item) => {
                const isMissing = item.status === 'missing';
                const deptLabel = deptByEmpId[item.employee_id] || 'Team';
                const reviewLabel = item.log?.review_status
                  ? ` • ${item.log.review_status.replace('_', ' ')}`
                  : '';
                return (
                  <div className="activity-row" key={item.employee_id}>
                    <span className="emp-name">{item.full_name}</span>
                    <span className="emp-team">
                      {deptLabel}
                      {reviewLabel}
                    </span>
                    <span
                      className={`emp-status ${
                        isMissing ? 'missing' : 'submitted'
                      }`}
                    >
                      {isMissing
                        ? 'Missing'
                        : `Submitted ${formatTime(item.log?.updated_at)}`}
                    </span>
                    <button
                      type="button"
                      className="view-details-btn"
                      onClick={() => handleOpenDetails(item)}
                    >
                      View details →
                    </button>
                  </div>
                );
              })
            )
          ) : myLogs.length === 0 ? (
            <p className="activity-empty">You have not submitted any logs yet.</p>
          ) : (
            myLogs.map((log) => (
              <div className="activity-row" key={log.id}>
                <span className="emp-name">
                  {new Date(log.log_date).toLocaleDateString()}
                </span>
                <span className="emp-team">
                  {log.review_status
                    ? log.review_status.replace('_', ' ')
                    : 'Pending review'}
                </span>
                <span className="emp-status submitted">
                  Updated {formatTime(log.updated_at)}
                </span>
                <button
                  type="button"
                  className="view-details-btn"
                  onClick={() => handleOpenDetails(log)}
                >
                  View details →
                </button>
              </div>
            ))
          )}
        </div>
      </div>

      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal-box" onClick={(e) => e.stopPropagation()}>
            <h3>Submit daily log</h3>
            <p>Share a quick summary of what you accomplished today.</p>
            <form onSubmit={handleSubmitLog}>
              <textarea
                rows="4"
                maxLength={2000}
                placeholder="Finished the dashboard UI and reviewed pull requests..."
                value={logText}
                onChange={(e) => setLogText(e.target.value)}
                required
              />
              <div className="modal-actions">
                <button
                  type="button"
                  className="cancel-btn"
                  onClick={() => setShowModal(false)}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="submit-log-btn"
                  disabled={submitting}
                >
                  {submitting ? 'Submitting...' : 'Submit'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {selectedLog && (
        <div className="modal-overlay" onClick={() => setSelectedLog(null)}>
          <div className="modal-box" onClick={(e) => e.stopPropagation()}>
            <h3>{selectedLog.name}</h3>
            <p>
              {selectedLog.isMissing
                ? 'No activity log submitted for this date.'
                : `Logged on ${new Date(
                    selectedLog.log.log_date
                  ).toLocaleDateString()}`}
            </p>

            {!selectedLog.isMissing && (
              <>
                <div className="log-detail-content">
                  {selectedLog.log.content}
                </div>

                {selectedLog.log.review_status && (
                  <p className="review-meta">
                    Status: <strong>{selectedLog.log.review_status.replace('_', ' ')}</strong>
                    {selectedLog.log.review_comment
                      ? ` — ${selectedLog.log.review_comment}`
                      : ''}
                  </p>
                )}

                {isManagerOrAdmin &&
                  selectedLog.log.employee_id !== user?.id && (
                    <form onSubmit={handleReviewSubmit} className="review-form">
                      <label className="review-label">Review status</label>
                      <select
                        className="review-select"
                        value={reviewStatus}
                        onChange={(e) => setReviewStatus(e.target.value)}
                      >
                        <option value="reviewed">Reviewed</option>
                        <option value="follow_up_needed">Follow up needed</option>
                      </select>

                      <label className="review-label">Comment (optional)</label>
                      <textarea
                        rows="2"
                        maxLength={1000}
                        placeholder="Add feedback or follow-up note..."
                        value={reviewComment}
                        onChange={(e) => setReviewComment(e.target.value)}
                      />

                      <div className="modal-actions">
                        <button
                          type="button"
                          className="cancel-btn"
                          onClick={() => setSelectedLog(null)}
                        >
                          Close
                        </button>
                        <button
                          type="submit"
                          className="submit-log-btn"
                          disabled={reviewing}
                        >
                          {reviewing ? 'Saving...' : 'Save review'}
                        </button>
                      </div>
                    </form>
                  )}
              </>
            )}

            {(selectedLog.isMissing ||
              !isManagerOrAdmin ||
              selectedLog.log?.employee_id === user?.id) && (
              <div className="modal-actions">
                <button
                  type="button"
                  className="cancel-btn"
                  onClick={() => setSelectedLog(null)}
                >
                  Close
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
