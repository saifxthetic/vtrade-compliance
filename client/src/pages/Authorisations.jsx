import { useEffect, useMemo, useState } from "react";
import {
  Search,
  Plus,
  RefreshCw,
  X,
  ShieldCheck,
  ShieldAlert,
  CalendarDays,
  Users,
  Pencil,
} from "lucide-react";

import {
  getAuthorisations,
  getClients,
  getDealers,
  createAuthorisation,
  updateAuthorisation,
} from "../services/api";

function formatDate(value) {
  if (!value) return "No expiry";
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? value
    : date.toLocaleDateString("en-GB", {
        day: "2-digit",
        month: "short",
        year: "numeric",
      });
}

function getValidity(record) {
  if (record.status !== "ACTIVE") return "INACTIVE";

  const now = new Date();
  const start = new Date(record.valid_from);
  const end = record.valid_to ? new Date(record.valid_to) : null;

  if (now < start) return "NOT YET VALID";
  if (end && now > end) return "EXPIRED";

  return "VALID";
}

export default function Authorisations() {
  const [records, setRecords] = useState([]);
  const [clients, setClients] = useState([]);
  const [dealers, setDealers] = useState([]);
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("ALL");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState(null);

  const emptyForm = {
    client_id: "",
    dealer_id: "",
    valid_from: new Date().toISOString().slice(0, 10),
    valid_to: "",
    status: "ACTIVE",
  };

  const [form, setForm] = useState(emptyForm);

  async function loadData() {
    setLoading(true);
    setError("");

    try {
      const [authorisationData, clientData, dealerData] =
        await Promise.all([
          getAuthorisations(),
          getClients(),
          getDealers(),
        ]);

      setRecords(authorisationData);
      setClients(clientData);
      setDealers(dealerData);
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Unable to load authorisation data. Check that the backend is running."
      );
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadData();
  }, []);

  const filteredRecords = useMemo(() => {
    return records.filter((record) => {
      const searchText = search.toLowerCase();

      const matchesSearch = [
        record.client_name,
        record.client_id,
        record.dealer_name,
        record.dealer_id,
      ].some((value) => String(value || "").toLowerCase().includes(searchText));

      const validity = getValidity(record);
      const matchesFilter =
        filter === "ALL" ||
        (filter === "ACTIVE" && validity === "VALID") ||
        (filter === "INACTIVE" && validity !== "VALID");

      return matchesSearch && matchesFilter;
    });
  }, [records, search, filter]);

  const validCount = records.filter(
    (record) => getValidity(record) === "VALID"
  ).length;

  const expiredCount = records.filter(
    (record) => getValidity(record) === "EXPIRED"
  ).length;

  function openCreateForm() {
    setEditing(null);
    setForm(emptyForm);
    setShowForm(true);
  }

  function openEditForm(record) {
    setEditing(record);
    setForm({
      client_id: record.client_id,
      dealer_id: record.dealer_id,
      valid_from: record.valid_from.slice(0, 10),
      valid_to: record.valid_to ? record.valid_to.slice(0, 10) : "",
      status: record.status,
    });
    setShowForm(true);
  }

  function closeForm() {
    setShowForm(false);
    setEditing(null);
    setForm(emptyForm);
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setSaving(true);
    setError("");

    try {
      const payload = {
        valid_from: new Date(`${form.valid_from}T00:00:00.000Z`).toISOString(),
        valid_to: form.valid_to
          ? new Date(`${form.valid_to}T23:59:59.999Z`).toISOString()
          : null,
      };

      if (editing) {
        await updateAuthorisation(editing.id, {
          ...payload,
          status: form.status,
        });
      } else {
        await createAuthorisation({
          client_id: form.client_id,
          dealer_id: form.dealer_id,
          ...payload,
        });
      }

      closeForm();
      await loadData();
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Unable to save this authorisation."
      );
    } finally {
      setSaving(false);
    }
  }

  async function toggleStatus(record) {
    const nextStatus = record.status === "ACTIVE" ? "INACTIVE" : "ACTIVE";

    try {
      await updateAuthorisation(record.id, { status: nextStatus });
      await loadData();
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Unable to update authorisation status."
      );
    }
  }

  return (
    <section className="authorisations-page">
      <div className="page-heading">
        <div>
          <div className="eyebrow">COMPLIANCE CONTROL / RELATIONSHIPS</div>
          <h1>Client Authorisations</h1>
          <p>
            Manage dealer permissions and verify the validity of client
            authorisations.
          </p>
        </div>

        <button className="primary-action" onClick={openCreateForm}>
          <Plus size={17} />
          New authorisation
        </button>
      </div>

      {error && <div className="auth-error">{error}</div>}

      <div className="auth-stat-grid">
        <div className="auth-stat-card">
          <div className="auth-stat-icon"><Users size={19} /></div>
          <span>Total authorisations</span>
          <strong>{records.length}</strong>
          <small>Recorded relationships</small>
        </div>

        <div className="auth-stat-card">
          <div className="auth-stat-icon"><ShieldCheck size={19} /></div>
          <span>Currently valid</span>
          <strong>{validCount}</strong>
          <small>Active and within validity dates</small>
        </div>

        <div className="auth-stat-card">
          <div className="auth-stat-icon"><ShieldAlert size={19} /></div>
          <span>Expired</span>
          <strong>{expiredCount}</strong>
          <small>Past their validity end date</small>
        </div>

        <div className="auth-stat-card">
          <div className="auth-stat-icon"><CalendarDays size={19} /></div>
          <span>Clients covered</span>
          <strong>{new Set(records.map((r) => r.client_id)).size}</strong>
          <small>With recorded authorisations</small>
        </div>
      </div>

      <div className="auth-toolbar">
        <div className="auth-search">
          <Search size={17} />
          <input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search client, dealer or ID..."
          />
        </div>

        <select value={filter} onChange={(event) => setFilter(event.target.value)}>
          <option value="ALL">All authorisations</option>
          <option value="ACTIVE">Currently valid</option>
          <option value="INACTIVE">Not currently valid</option>
        </select>

        <button className="secondary-action" onClick={loadData}>
          <RefreshCw size={16} />
          Refresh
        </button>
      </div>

      <div className="auth-table-card">
        <div className="auth-table-heading">
          <div>
            <h2>Authorisation register</h2>
            <p>Client-to-dealer permission records</p>
          </div>
          <span>{filteredRecords.length} records</span>
        </div>

        {loading ? (
          <div className="auth-empty">Loading authorisations...</div>
        ) : filteredRecords.length === 0 ? (
          <div className="auth-empty">No matching authorisations found.</div>
        ) : (
          <div className="table-scroll">
            <table className="auth-table">
              <thead>
                <tr>
                  <th>CLIENT</th>
                  <th>AUTHORISED DEALER</th>
                  <th>VALID FROM</th>
                  <th>VALID UNTIL</th>
                  <th>VALIDITY</th>
                  <th>STATUS</th>
                  <th>ACTIONS</th>
                </tr>
              </thead>
              <tbody>
                {filteredRecords.map((record) => {
                  const validity = getValidity(record);

                  return (
                    <tr key={record.id}>
                      <td>
                        <strong>{record.client_name}</strong>
                        <small>{record.client_id}</small>
                      </td>
                      <td>
                        <strong>{record.dealer_name}</strong>
                        <small>{record.dealer_id}</small>
                      </td>
                      <td>{formatDate(record.valid_from)}</td>
                      <td>{formatDate(record.valid_to)}</td>
                      <td>
                        <span className={`auth-validity ${validity.toLowerCase().replaceAll(" ", "-")}`}>
                          {validity}
                        </span>
                      </td>
                      <td>
                        <span className={`auth-status ${record.status.toLowerCase()}`}>
                          {record.status}
                        </span>
                      </td>
                      <td>
                        <div className="auth-row-actions">
                          <button
                            title="Edit authorisation"
                            onClick={() => openEditForm(record)}
                          >
                            <Pencil size={15} />
                          </button>
                          <button
                            title={record.status === "ACTIVE" ? "Deactivate" : "Activate"}
                            onClick={() => toggleStatus(record)}
                          >
                            {record.status === "ACTIVE" ? (
                              <ShieldAlert size={15} />
                            ) : (
                              <ShieldCheck size={15} />
                            )}
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {showForm && (
        <div className="auth-modal-backdrop" onMouseDown={(event) => {
          if (event.target === event.currentTarget) closeForm();
        }}>
          <div className="auth-modal">
            <div className="auth-modal-heading">
              <div>
                <span className="eyebrow">PERMISSION REGISTER</span>
                <h2>{editing ? "Edit authorisation" : "Create authorisation"}</h2>
                <p>
                  {editing
                    ? "Update the validity period or status."
                    : "Record a dealer's permission to act for a client."}
                </p>
              </div>
              <button className="auth-close" onClick={closeForm}><X size={19} /></button>
            </div>

            <form onSubmit={handleSubmit}>
              <label>
                Client
                <select
                  required
                  value={form.client_id}
                  disabled={Boolean(editing)}
                  onChange={(event) => setForm({ ...form, client_id: event.target.value })}
                >
                  <option value="">Select client</option>
                  {clients.map((client) => (
                    <option key={client.client_id} value={client.client_id}>
                      {client.name} ({client.client_id})
                    </option>
                  ))}
                </select>
              </label>

              <label>
                Authorised dealer
                <select
                  required
                  value={form.dealer_id}
                  disabled={Boolean(editing)}
                  onChange={(event) => setForm({ ...form, dealer_id: event.target.value })}
                >
                  <option value="">Select dealer</option>
                  {dealers.map((dealer) => (
                    <option key={dealer.dealer_id} value={dealer.dealer_id}>
                      {dealer.name} ({dealer.dealer_id})
                    </option>
                  ))}
                </select>
              </label>

              <div className="auth-form-row">
                <label>
                  Valid from
                  <input
                    type="date"
                    required
                    value={form.valid_from}
                    onChange={(event) => setForm({ ...form, valid_from: event.target.value })}
                  />
                </label>

                <label>
                  Valid until
                  <input
                    type="date"
                    min={form.valid_from}
                    value={form.valid_to}
                    onChange={(event) => setForm({ ...form, valid_to: event.target.value })}
                  />
                </label>
              </div>

              {editing && (
                <label>
                  Status
                  <select
                    value={form.status}
                    onChange={(event) => setForm({ ...form, status: event.target.value })}
                  >
                    <option value="ACTIVE">ACTIVE</option>
                    <option value="INACTIVE">INACTIVE</option>
                  </select>
                </label>
              )}

              <div className="auth-form-note">
                An empty Valid Until date means no expiry date is recorded.
              </div>

              <div className="auth-modal-actions">
                <button type="button" className="secondary-action" onClick={closeForm}>
                  Cancel
                </button>
                <button type="submit" className="primary-action" disabled={saving}>
                  {saving ? "Saving..." : editing ? "Save changes" : "Create authorisation"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </section>
  );
}