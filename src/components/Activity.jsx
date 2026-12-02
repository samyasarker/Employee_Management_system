import React, { useState } from 'react';
import './Activity.css';
 
const initialActivities = [
    {
        id: 1,
        name: 'Ava Martin',
        team: 'Product',
        status: 'Submitted 4:12 PM',
        isMissing: false,
        details: 'Completed Q4 roadmap prioritization and reviewed design specs with engineering.'
    },
    {
        id: 2,
        name: 'Jordan Lee',
        team: 'Platform',
        status: 'Submitted 3:48 PM',
        isMissing: false,
        details: 'Migrated authentication service to the new cluster and fixed latency spikes.'
    },
    {
        id: 3,
        name: 'Sam Kim',
        team: 'Operations',
        status: 'Missing',
        isMissing: true,
        details: 'No activity log has been submitted for today yet.'
    }
];
 
export default function Activity() {
    const [activities, setActivities] = useState(initialActivities);
    const [selectedDay, setSelectedDay] = useState('Today');
    const [selectedTeam, setSelectedTeam] = useState('All teams');
    const [showModal, setShowModal] = useState(false);
    const [logText, setLogText] = useState('');
    const [selectedLog, setSelectedLog] = useState(null);
 
    
    const filteredActivities = activities.filter((item) => {
        if (selectedTeam === 'All teams') return true;
        return item.team === selectedTeam;
    });
 
    const handleSubmitLog = (e) => {
        e.preventDefault();
        if (!logText.trim()) return;
 
        const now = new Date().toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
        const newEntry = {
            id: Date.now(),
            name: 'You (Current User)',
            team: 'Engineering',
            status: `Submitted ${now}`,
            isMissing: false,
            details: logText
        };
 
        setActivities([newEntry, ...activities]);
        setLogText('');
        setShowModal(false);
    };
 
    return (
        <div className="activity-page">
            <header className="content-header">
                <h1>Daily activity tracking</h1>
                <p>Option A • sidebar workspace</p>
            </header>
 
            <div className="activity-container-card">
                <div className="activity-card-header">
                    <h2>Daily activity</h2>
 
                    <div className="filter-group">
                        <select
                            value={selectedDay}
                            onChange={(e) => setSelectedDay(e.target.value)}
                            className="filter-select"
                        >
                            <option value="Today">Today</option>
                            <option value="Yesterday">Yesterday</option>
                            <option value="This week">This week</option>
                        </select>
 
                        <select
                            value={selectedTeam}
                            onChange={(e) => setSelectedTeam(e.target.value)}
                            className="filter-select"
                        >
                            <option value="All teams">All teams</option>
                            <option value="Product">Product</option>
                            <option value="Platform">Platform</option>
                            <option value="Operations">Operations</option>
                            <option value="Engineering">Engineering</option>
                        </select>
                    </div>
                </div>
 
                <div className="log-prompt-banner">
                    <div className="prompt-text">
                        <h4>What did you work on today?</h4>
                        <p>Add a brief, work-related update for your manager.</p>
                    </div>
                    <button
                        className="submit-log-btn"
                        onClick={() => setShowModal(true)}
                    >
                        Submit daily log
                    </button>
                </div>
 
                <div className="activity-list">
                    {filteredActivities.map((item) => (
                        <div className="activity-row" key={item.id}>
                            <span className="emp-name">{item.name}</span>
                            <span className="emp-team">{item.team}</span>
                            <span className={`emp-status ${item.isMissing ? 'missing' : 'submitted'}`}>
                                {item.status}
                            </span>
                            <button
                                className="view-details-btn"
                                onClick={() => setSelectedLog(item)}
                            >
                                View details &rarr;
                            </button>
                        </div>
                    ))}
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
                                placeholder="e.g., Finished the dashboard UI and reviewed pull requests..."
                                value={logText}
                                onChange={(e) => setLogText(e.target.value)}
                                required
                            />
                            <div className="modal-actions">
                                <button type="button" className="cancel-btn" onClick={() => setShowModal(false)}>
                                    Cancel
                                </button>
                                <button type="submit" className="submit-log-btn">
                                    Submit
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
 
            {selectedLog && (
                <div className="modal-overlay" onClick={() => setSelectedLog(null)}>
                    <div className="modal-box" onClick={(e) => e.stopPropagation()}>
                        <h3>{selectedLog.name} — {selectedLog.team}</h3>
                        <p className={`status-badge ${selectedLog.isMissing ? 'missing' : 'submitted'}`}>
                            {selectedLog.status}
                        </p>
                        <div className="log-detail-content">
                            {selectedLog.details}
                        </div>
                        <div className="modal-actions">
                            <button className="submit-log-btn" onClick={() => setSelectedLog(null)}>
                                Close
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}