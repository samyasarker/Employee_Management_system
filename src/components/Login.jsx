import React, { useState } from 'react';
import './Login.css';
import { tokenStorage, getApiErrorMessage } from '../api/client';
import {
  loginUser,
  getCurrentUser,
  requestPasswordReset,
  confirmPasswordReset,
} from '../api/ems';

export default function Login({ onLoginSuccess }) {
  const [mode, setMode] = useState('login'); // 'login' | 'reset-request' | 'reset-confirm'
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [resetToken, setResetToken] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  const switchMode = (nextMode) => {
    setMode(nextMode);
    setError('');
    setMessage('');
  };

  const handleLogin = async (e) => {
    e.preventDefault();
    setError('');
    setMessage('');
    setLoading(true);

    try {
      const tokens = await loginUser(email.trim(), password);
      tokenStorage.setTokens(tokens.access_token, tokens.refresh_token);
      const me = await getCurrentUser();
      onLoginSuccess(me);
    } catch (err) {
      tokenStorage.clear();
      setError(getApiErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  const handleResetRequest = async (e) => {
    e.preventDefault();
    setError('');
    setMessage('');
    setLoading(true);

    try {
      const res = await requestPasswordReset(email.trim());
      setMessage(
        res?.message || res?.detail || 'Password reset instructions sent. Enter your reset token below.'
      );
      setMode('reset-confirm');
    } catch (err) {
      setError(getApiErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  const handleResetConfirm = async (e) => {
    e.preventDefault();
    setError('');
    setMessage('');
    setLoading(true);

    try {
      const res = await confirmPasswordReset(resetToken.trim(), newPassword);
      setMessage(res?.message || res?.detail || 'Password updated. You can now log in.');
      setResetToken('');
      setNewPassword('');
      setMode('login');
    } catch (err) {
      setError(getApiErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="login-wrapper">
      <div className="login-container">
        {mode === 'login' && (
          <>
            <h2>Welcome</h2>
            <p className="subtitle">Please log in to your account</p>

            {error && <p className="form-error">{error}</p>}
            {message && <p className="form-success">{message}</p>}

            <form onSubmit={handleLogin}>
              <div className="input-group">
                <label htmlFor="email">Email</label>
                <input
                  type="email"
                  id="email"
                  placeholder="Enter your email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                />
              </div>

              <div className="input-group">
                <label htmlFor="password">Password</label>
                <input
                  type="password"
                  id="password"
                  placeholder="Enter your password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                />
              </div>

              <button type="submit" className="login-btn" disabled={loading}>
                {loading ? 'Logging in...' : 'Log In'}
              </button>
            </form>

            <div className="forgot-password-container">
              <a
                href="#forgot"
                onClick={(e) => {
                  e.preventDefault();
                  switchMode('reset-request');
                }}
              >
                Forgot password?
              </a>
            </div>
          </>
        )}

        {mode === 'reset-request' && (
          <>
            <h2>Reset password</h2>
            <p className="subtitle">Enter your account email to request a reset token</p>

            {error && <p className="form-error">{error}</p>}
            {message && <p className="form-success">{message}</p>}

            <form onSubmit={handleResetRequest}>
              <div className="input-group">
                <label htmlFor="reset-email">Email</label>
                <input
                  type="email"
                  id="reset-email"
                  placeholder="Enter your email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                />
              </div>

              <button type="submit" className="login-btn" disabled={loading}>
                {loading ? 'Sending...' : 'Request Reset'}
              </button>
            </form>

            <div className="forgot-password-container">
              <a
                href="#confirm"
                onClick={(e) => {
                  e.preventDefault();
                  switchMode('reset-confirm');
                }}
              >
                Already have a token?
              </a>
              {' · '}
              <a
                href="#login"
                onClick={(e) => {
                  e.preventDefault();
                  switchMode('login');
                }}
              >
                Back to login
              </a>
            </div>
          </>
        )}

        {mode === 'reset-confirm' && (
          <>
            <h2>Set new password</h2>
            <p className="subtitle">Enter your reset token and new password (min 8 chars)</p>

            {error && <p className="form-error">{error}</p>}
            {message && <p className="form-success">{message}</p>}

            <form onSubmit={handleResetConfirm}>
              <div className="input-group">
                <label htmlFor="reset-token">Reset Token</label>
                <input
                  type="text"
                  id="reset-token"
                  placeholder="Paste reset token"
                  value={resetToken}
                  onChange={(e) => setResetToken(e.target.value)}
                  required
                />
              </div>

              <div className="input-group">
                <label htmlFor="new-password">New Password</label>
                <input
                  type="password"
                  id="new-password"
                  placeholder="At least 8 characters"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  minLength={8}
                  required
                />
              </div>

              <button type="submit" className="login-btn" disabled={loading}>
                {loading ? 'Updating...' : 'Update Password'}
              </button>
            </form>

            <div className="forgot-password-container">
              <a
                href="#login"
                onClick={(e) => {
                  e.preventDefault();
                  switchMode('login');
                }}
              >
                Back to login
              </a>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
