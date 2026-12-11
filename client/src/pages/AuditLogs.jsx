import { useEffect, useState } from "react";
import {
  Search,
  RefreshCw,
  ChevronLeft,
  ChevronRight,
  Activity,
  FileClock,
  Layers,
  Clock3,
  X,
  Eye,
} from "lucide-react";

import {
  getAuditLogs,
  getAuditSummary,
} from "../services/api";

function formatDate(value) {
  if (!value) return "—";

  const date = new Date(value);

  return Number.isNaN(date.getTime())
    ? value
    : date.toLocaleString("en-GB", {
        day: "2-digit",
        month: "short",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      });
}

function parseDetails(value) {
  if (!value) return null;

  try {
    return JSON.parse(value);
  } catch {
    return value;
  }
}

function humanize(value) {
  return String(value || "UNKNOWN")
    .replaceAll("_", " ")
    .toLowerCase()
    .replace(/\b\w/g, (letter) => letter.toUpperCase());
}

export default function AuditLogs() {
  const [logs, setLogs] = useState([]);
  const [summary, setSummary] = useState(null);
  const [pagination, setPagination] = useState({
    page: 1,
    limit: 50,
    total: 0,
    totalPages: 0,
  });

  const [search, setSearch] = useState("");
  const [entityType, setEntityType] = useState("");
  const [action, setAction] = useState("");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [selectedLog, setSelectedLog] = useState(null);

  async function loadSummary() {
    try {
      const data = await getAuditSummary();
      setSummary(data);
    } catch (err) {
      console.error("Audit summary error:", err);
    }
  }

  async function loadLogs(page = 1) {
    if (from && to && from > to) {
      setError("The start date cannot be after the end date.");
      return;
    }

    setLoading(true);
    setError("");

    const params = {
      page,
      limit: 50,
    };

    if (search.trim()) params.search = search.trim();
    if (entityType) params.entity_type = entityType;
    if (action) params.action = action;
    if (from) params.from = from;
    if (to) params.to = to;

    try {
      const data = await getAuditLogs(params);

      setLogs(data.logs || []);
      setPagination(
        data.pagination || {
          page: 1,
          limit: 50,
          total: 0,
          totalPages: 0,
        }
      );
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Unable to retrieve audit logs. Check the backend connection."
      );
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadSummary();
    loadLogs(1);
  }, []);

  function applyFilters(event) {
    event.preventDefault();
    loadLogs(1);
  }

  function clearFilters() {
    setSearch("");
    setEntityType("");
    setAction("");
    setFrom("");
    setTo("");

    setLoading(true);
    setError("");

    getAuditLogs({ page: 1, limit: 50 })
      .then((data) => {
        setLogs(data.logs || []);
        setPagination(data.pagination);
      })
      .catch((err) => {
        setError(
          err.response?.data?.message || "Unable to retrieve audit logs."
        );
      })
      .finally(() => setLoading(false));
  }

  const startRecord =
    pagination.total === 0
      ? 0
      : (pagination.page - 1) * pagination.limit + 1;

  const endRecord = Math.min(
    pagination.page * pagination.limit,
    pagination.total
  );

  return (
    <section className="audit-page">
      <div className="page-heading audit-heading">
        <div>
          <div className="eyebrow">GOVERNANCE / SYSTEM ACTIVITY</div>
          <h1>Audit Logs</h1>
          <p>
            Review recorded system actions and changes to compliance records.
          </p>
        </div>

        <button
          className="secondary-action"
          onClick={() => {
            loadSummary();
            loadLogs(pagination.page);
          }}
          disabled={loading}
        >
          <RefreshCw size={16} />
          Refresh activity
        </button>
      </div>

      {error && <div className="audit-error">{error}</div>}

      <div className="audit-stat-grid">
        <div className="audit-stat-card">
          <div className="audit-stat-top">
            <span>Total events</span>
            <Activity size={18} />
          </div>
          <strong>{summary?.total_events ?? "—"}</strong>
          <small>Recorded audit entries</small>
        </div>

        <div className="audit-stat-card">
          <div className="audit-stat-top">
            <span>Last 24 hours</span>
            <Clock3 size={18} />
          </div>
          <strong>{summary?.recent_events ?? "—"}</strong>
          <small>Recent recorded activity</small>
        </div>

        <div className="audit-stat-card">
          <div className="audit-stat-top">
            <span>Entity types</span>
            <Layers size={18} />
          </div>
          <strong>{summary?.entity_types ?? "—"}</strong>
          <small>Types of affected records</small>
        </div>

        <div className="audit-stat-card">
          <div className="audit-stat-top">
            <span>Action types</span>
            <FileClock size={18} />
          </div>
          <strong>{summary?.action_types ?? "—"}</strong>
          <small>Distinct recorded actions</small>
        </div>
      </div>

      <div className="audit-panel">
        <div className="audit-panel-heading">
          <div>
            <h2>Activity register</h2>
            <p>Search and review recorded system events</p>
          </div>
          <span className="audit-record-count">
            {pagination.total} total records
          </span>
        </div>

        <form className="audit-filters" onSubmit={applyFilters}>
          <div className="audit-search">
            <Search size={16} />
            <input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search action, entity or record ID..."
            />
          </div>

          <select
            value={entityType}
            onChange={(event) => setEntityType(event.target.value)}
          >
            <option value="">All entities</option>
            <option value="ORDER">Order</option>
            <option value="AUTHORISATION">Authorisation</option>
            <option value="DEALER">Dealer</option>
            <option value="CLIENT">Client</option>
          </select>

          <input
            type="date"
            aria-label="From date"
            value={from}
            onChange={(event) => setFrom(event.target.value)}
          />

          <input
            type="date"
            aria-label="To date"
            min={from || undefined}
            value={to}
            onChange={(event) => setTo(event.target.value)}
          />

          <button type="submit" className="primary-action" disabled={loading}>
            Apply
          </button>

          <button
            type="button"
            className="secondary-action"
            onClick={clearFilters}
          >
            Clear
          </button>
        </form>

        <div className="audit-table-scroll">
          <table className="audit-table">
            <thead>
              <tr>
                <th>EVENT</th>
                <th>ENTITY</th>
                <th>RECORD ID</th>
                <th>DETAILS</th>
                <th>DATE & TIME</th>
                <th>VIEW</th>
              </tr>
            </thead>

            <tbody>
              {loading ? (
                <tr>
                  <td colSpan="6" className="audit-empty">
                    Loading audit activity...
                  </td>
                </tr>
              ) : logs.length === 0 ? (
                <tr>
                  <td colSpan="6" className="audit-empty">
                    No audit records match your filters.
                  </td>
                </tr>
              ) : (
                logs.map((log) => (
                  <tr key={log.id}>
                    <td>
                      <div className="audit-event">
                        <span className="audit-event-dot" />
                        <strong>{humanize(log.action)}</strong>
                      </div>
                      <small className="audit-id">Event #{log.id}</small>
                    </td>

                    <td>
                      <span className="audit-entity">
                        {humanize(log.entity_type)}
                      </span>
                    </td>

                    <td>
                      <strong>{log.entity_id || "—"}</strong>
                    </td>

                    <td className="audit-details-cell">
                      {(() => {
                        const details = parseDetails(log.details);
                        if (!details) return "No details recorded";
                        if (typeof details === "string") return details;
                        return Object.entries(details)
                          .slice(0, 2)
                          .map(([key, value]) => `${humanize(key)}: ${value ?? "—"}`)
                          .join(" · ");
                      })()}
                    </td>

                    <td>{formatDate(log.created_at)}</td>

                    <td>
                      <button
                        className="audit-view-button"
                        title="View event details"
                        onClick={() => setSelectedLog(log)}
                      >
                        <Eye size={15} />
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        <div className="audit-pagination">
          <span>
            Showing {startRecord}–{endRecord} of {pagination.total}
          </span>

          <div>
            <button
              className="secondary-action"
              disabled={loading || pagination.page <= 1}
              onClick={() => loadLogs(pagination.page - 1)}
            >
              <ChevronLeft size={15} />
              Previous
            </button>

            <span className="audit-page-number">
              Page {pagination.page} of {Math.max(1, pagination.totalPages)}
            </span>

            <button
              className="secondary-action"
              disabled={
                loading ||
                pagination.page >= pagination.totalPages ||
                pagination.totalPages === 0
              }
              onClick={() => loadLogs(pagination.page + 1)}
            >
              Next
              <ChevronRight size={15} />
            </button>
          </div>
        </div>
      </div>

      {selectedLog && (
        <div
          className="audit-modal-backdrop"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) setSelectedLog(null);
          }}
        >
          <div className="audit-modal">
            <div className="audit-modal-heading">
              <div>
                <span className="eyebrow">AUDIT EVENT #{selectedLog.id}</span>
                <h2>{humanize(selectedLog.action)}</h2>
                <p>{formatDate(selectedLog.created_at)}</p>
              </div>

              <button
                className="audit-close"
                onClick={() => setSelectedLog(null)}
              >
                <X size={19} />
              </button>
            </div>

            <div className="audit-detail-grid">
              <div>
                <span>Entity type</span>
                <strong>{humanize(selectedLog.entity_type)}</strong>
              </div>

              <div>
                <span>Entity ID</span>
                <strong>{selectedLog.entity_id || "—"}</strong>
              </div>

              <div>
                <span>Recorded at</span>
                <strong>{formatDate(selectedLog.created_at)}</strong>
              </div>
            </div>

            <div className="audit-json-heading">Event details</div>

            <pre className="audit-json">
              {(() => {
                const details = parseDetails(selectedLog.details);
                return typeof details === "string"
                  ? details
                  : JSON.stringify(details ?? {}, null, 2);
              })()}
            </pre>

            <div className="audit-modal-actions">
              <button
                className="secondary-action"
                onClick={() => setSelectedLog(null)}
              >
                Close details
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}