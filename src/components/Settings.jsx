import React, { useState } from 'react';
import './Settings.css';
 
const initialSettings = [
    {
        id: 'roles',
        title: 'Roles',
        description: 'HR admin, manager, employee',
        actionLabel: 'Edit',
        details: 'Configure permission levels for HR admin, manager, and employee roles.'
    },
    {
        id: 'reporting-lines',
        title: 'Reporting lines',
        description: 'Manager assignments and hierarchy',
        actionLabel: 'Edit',
        details: 'Manage team reporting structure, direct reports, and approval chains.'
    },
    {
        id: 'email-schedule',
        title: 'Email schedule',
        description: 'Manager summary at 5:30 PM local time',
        actionLabel: 'Edit',
        details: 'Set automated daily or weekly digest delivery times and recipients.'
    },
    {
        id: 'audit-history',
        title: 'Audit history',
        description: 'View security and change events',
        actionLabel: 'Edit',
        details: 'Recent events: Roles updated by HR Admin (Today, 10:15 AM); Email schedule set to 5:30 PM (Yesterday).'
    }
];
 
export default function Settings() {
    const [settingsList, setSettingsList] = useState(initialSettings);
    const [activeSetting, setActiveSetting] = useState(null);
    const [editValue, setEditValue] = useState('');
 
    const handleOpenEdit = (item) => {
        setActiveSetting(item);
        setEditValue(item.description);
    };
 
    const handleSave = (e) => {
        e.preventDefault();
        if (!editValue.trim() || !activeSetting) return;
 
        setSettingsList((prev) =>
            prev.map((item) =>
                item.id === activeSetting.id
                    ? { ...item, description: editValue.trim() }
                    : item
            )
        );
        setActiveSetting(null);
    };
 
    return (
        <div className="settings-page">
            <header className="content-header">
                <h1>HR administration and notifications</h1>
                <p>Option A . sidebar workspace</p>
            </header>
 
            <div className="settings-container-card">
                <h2 className="settings-section-title">Access & 
                    reporting settings</h2>
 
                <div className="settings-list">
                    {settingsList.map((item) => (
                        <div className="settings-row" key={item.id}>
                            <span className="setting-label">{item.title}</span>
                            <span className="setting-value">{item.description}</span>
                            <button
                                type="button"
                                className="setting-edit-btn"
                                onClick={() => handleOpenEdit(item)}
                            >
                                {item.actionLabel}
                            </button>
                        </div>
                    ))}
                </div>
            </div>
 
            {activeSetting && (
                <div className="settings-modal-overlay" onClick={() => setActiveSetting(null)}>
                    <div className="settings-modal-box" onClick={(e) => e.stopPropagation()}>
                        <h3>{activeSetting.title}</h3>
                        <p className="settings-modal-help">{activeSetting.details}</p>
 
                        <form onSubmit={handleSave}>
                            <label className="settings-input-label" htmlFor="setting-input">
                                Configuration value
                            </label>
                            <input
                                id="setting-input"
                                type="text"
                                className="settings-input"
                                value={editValue}
                                onChange={(e) => setEditValue(e.target.value)}
                                required
                            />
 
                            <div className="settings-modal-actions">
                                <button
                                    type="button"
                                    className="settings-cancel-btn"
                                    onClick={() => setActiveSetting(null)}
                                >
                                    Cancel
                                </button>
                                <button type="submit" className="settings-save-btn">
                                    Save changes
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
}