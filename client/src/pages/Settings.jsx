import { useEffect, useState } from "react";
import {
  Settings as SettingsIcon,
  RefreshCw,
  Save,
  RotateCcw,
  Clock,
  FileText,
  Bell,
  Database,
  ShieldCheck,
  CheckCircle2,
} from "lucide-react";

import {
  getSettings,
  updateSettings,
} from "../services/api";

const DEFAULT_SETTINGS = {
  dashboard_refresh_seconds: 10,
  default_report_range: 30,
  audit_page_size: 50,
  notifications_enabled: true,
};

export default function Settings() {
  const [settings, setSettings] = useState(DEFAULT_SETTINGS);
  const [savedSettings, setSavedSettings] = useState(DEFAULT_SETTINGS);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  async function loadSettings() {
    setLoading(true);
    setError("");
    setSuccess("");

    try {
      const data = await getSettings();

      const loaded = {
        dashboard_refresh_seconds: data.dashboard_refresh_seconds,
        default_report_range: data.default_report_range,
        audit_page_size: data.audit_page_size,
        notifications_enabled: data.notifications_enabled,
      };

      setSettings(loaded);
      setSavedSettings(loaded);
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Unable to load application settings."
      );
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadSettings();
  }, []);

  function updateField(key, value) {
    setSettings((current) => ({
      ...current,
      [key]: value,
    }));

    setSuccess("");
  }

  const hasChanges =
    JSON.stringify(settings) !== JSON.stringify(savedSettings);

  async function handleSave() {
    setSaving(true);
    setError("");
    setSuccess("");

    try {
      const response = await updateSettings(settings);
      const updated = {
        dashboard_refresh_seconds:
          response.settings.dashboard_refresh_seconds,
        default_report_range:
          response.settings.default_report_range,
        audit_page_size:
          response.settings.audit_page_size,
        notifications_enabled:
          response.settings.notifications_enabled,
      };

      setSettings(updated);
      setSavedSettings(updated);
      setSuccess("Your settings have been saved successfully.");
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Unable to save your settings."
      );
    } finally {
      setSaving(false);
    }
  }

  function handleReset() {
    setSettings({ ...DEFAULT_SETTINGS });
    setSuccess("");
    setError("");
  }

  return (
    <section className="settings-page">
      <div className="page-heading settings-heading">
        <div>
          <div className="eyebrow">SYSTEM / CONFIGURATION</div>
          <h1>Settings</h1>
          <p>
            Configure application preferences and prototype behaviour.
          </p>
        </div>

        <button
          className="secondary-action"
          onClick={loadSettings}
          disabled={loading || saving}
        >
          <RefreshCw size={16} />
          Reload settings
        </button>
      </div>

      {error && <div className="settings-message error">{error}</div>}
      {success && (
        <div className="settings-message success">
          <CheckCircle2 size={16} />
          {success}
        </div>
      )}

      {loading ? (
        <div className="settings-loading">Loading system settings...</div>
      ) : (
        <>
          <div className="settings-overview">
            <div className="settings-overview-icon">
              <SettingsIcon size={22} />
            </div>
            <div>
              <strong>Application configuration</strong>
              <p>
                These preferences are stored in the V Trade prototype
                database and remain available after a restart.
              </p>
            </div>
            <span className="settings-environment">DEMO ENVIRONMENT</span>
          </div>

          <div className="settings-layout">
            <div className="settings-main">
              <div className="settings-section">
                <div className="settings-section-heading">
                  <div className="settings-section-icon">
                    <Clock size={19} />
                  </div>
                  <div>
                    <h2>Dashboard preferences</h2>
                    <p>Configure how frequently the dashboard refreshes.</p>
                  </div>
                </div>

                <div className="settings-field">
                  <div>
                    <strong>Dashboard refresh interval</strong>
                    <p>Refresh interval for dashboard data, in seconds.</p>
                  </div>

                  <select
                    value={settings.dashboard_refresh_seconds}
                    onChange={(event) =>
                      updateField(
                        "dashboard_refresh_seconds",
                        Number(event.target.value)
                      )
                    }
                  >
                    <option value={5}>Every 5 seconds</option>
                    <option value={10}>Every 10 seconds</option>
                    <option value={30}>Every 30 seconds</option>
                    <option value={60}>Every 60 seconds</option>
                  </select>
                </div>
              </div>

              <div className="settings-section">
                <div className="settings-section-heading">
                  <div className="settings-section-icon">
                    <FileText size={19} />
                  </div>
                  <div>
                    <h2>Reporting preferences</h2>
                    <p>Set default reporting and audit display options.</p>
                  </div>
                </div>

                <div className="settings-field">
                  <div>
                    <strong>Default report period</strong>
                    <p>Preferred date range for future report views.</p>
                  </div>

                  <select
                    value={settings.default_report_range}
                    onChange={(event) =>
                      updateField(
                        "default_report_range",
                        Number(event.target.value)
                      )
                    }
                  >
                    <option value={7}>Last 7 days</option>
                    <option value={30}>Last 30 days</option>
                    <option value={90}>Last 90 days</option>
                    <option value={365}>Last 12 months</option>
                  </select>
                </div>

                <div className="settings-field">
                  <div>
                    <strong>Audit log page size</strong>
                    <p>Number of audit records displayed per page.</p>
                  </div>

                  <select
                    value={settings.audit_page_size}
                    onChange={(event) =>
                      updateField(
                        "audit_page_size",
                        Number(event.target.value)
                      )
                    }
                  >
                    <option value={25}>25 records</option>
                    <option value={50}>50 records</option>
                    <option value={100}>100 records</option>
                  </select>
                </div>
              </div>

              <div className="settings-section">
                <div className="settings-section-heading">
                  <div className="settings-section-icon">
                    <Bell size={19} />
                  </div>
                  <div>
                    <h2>Notification preferences</h2>
                    <p>Configure the prototype's notification preference.</p>
                  </div>
                </div>

                <div className="settings-field">
                  <div>
                    <strong>Notifications enabled</strong>
                    <p>
                      Stores your preference for application notifications.
                      This does not yet send emails or push alerts.
                    </p>
                  </div>

                  <button
                    type="button"
                    role="switch"
                    aria-checked={settings.notifications_enabled}
                    className={`settings-toggle ${
                      settings.notifications_enabled ? "enabled" : ""
                    }`}
                    onClick={() =>
                      updateField(
                        "notifications_enabled",
                        !settings.notifications_enabled
                      )
                    }
                  >
                    <span />
                  </button>
                </div>
              </div>

              <div className="settings-actions">
                <button
                  className="secondary-action"
                  onClick={handleReset}
                  disabled={!hasChanges || saving}
                >
                  <RotateCcw size={15} />
                  Reset changes
                </button>

                <button
                  className="primary-action"
                  onClick={handleSave}
                  disabled={!hasChanges || saving}
                >
                  <Save size={15} />
                  {saving ? "Saving..." : "Save settings"}
                </button>
              </div>
            </div>

            <aside className="settings-sidebar">
              <div className="settings-info-card">
                <Database size={20} />
                <h3>Storage</h3>
                <p>
                  Configuration is stored in the local SQLite database
                  used by this prototype.
                </p>
                <span>SQLite / Local database</span>
              </div>

              <div className="settings-info-card">
                <ShieldCheck size={20} />
                <h3>Configuration scope</h3>
                <p>
                  These options affect stored application preferences.
                  They do not change exchange connectivity, dealer
                  permissions or compliance evaluation rules.
                </p>
                <span>Prototype configuration</span>
              </div>
            </aside>
          </div>
        </>
      )}
    </section>
  );
}