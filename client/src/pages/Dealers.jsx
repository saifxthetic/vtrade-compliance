
import { useEffect, useMemo, useState } from "react";
import {
  Search,
  RefreshCw,
  Users,
  ShieldCheck,
  AlertTriangle,
  Eye,
  X,
  Phone,
  Building2,
  ClipboardList,
} from "lucide-react";

import { getDealers, getOrders } from "../services/api";

function DealerStatus({ status }) {
  const active = status === "ACTIVE";

  return (
    <span className={`dealer-status ${active ? "active" : "inactive"}`}>
      <span />
      {status || "UNKNOWN"}
    </span>
  );
}

function DealerDetails({ dealer, orders, onClose }) {
  if (!dealer) return null;

  const dealerOrders = orders.filter(
    (order) => order.dealer_id === dealer.dealer_id
  );

  const violations = dealerOrders.filter(
    (order) => order.compliance_result === "NON_COMPLIANT"
  );

  const compliant = dealerOrders.filter(
    (order) => order.compliance_result === "COMPLIANT"
  );

  return (
    <div className="dealer-modal-backdrop" onClick={onClose}>
      <section
        className="dealer-modal"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="dealer-modal-heading">
          <div>
            <p className="eyebrow">DEALER PROFILE</p>
            <h2>{dealer.name}</h2>
            <span className="dealer-reference">{dealer.dealer_id}</span>
          </div>

          <button
            className="icon-action"
            onClick={onClose}
            aria-label="Close dealer details"
          >
            <X size={19} />
          </button>
        </div>

        <div className="dealer-profile-status">
          <span>Registration status</span>
          <DealerStatus status={dealer.status} />
        </div>

        <div className="dealer-detail-section">
          <h3>Dealer information</h3>

          <div className="dealer-detail-row">
            <span>Dealer ID</span>
            <strong>{dealer.dealer_id}</strong>
          </div>

          <div className="dealer-detail-row">
            <span>Full name</span>
            <strong>{dealer.name}</strong>
          </div>

          <div className="dealer-detail-row">
            <span>Contact number</span>
            <strong>{dealer.phone || "Not recorded"}</strong>
          </div>

          <div className="dealer-detail-row">
            <span>Authorisation records</span>
            <strong>
              {dealer.authorisation_count ??
                dealer.authorization_count ??
                0}
            </strong>
          </div>
        </div>

        <div className="dealer-detail-section">
          <h3>Order activity</h3>

          <div className="dealer-activity-grid">
            <div>
              <span>Total orders</span>
              <strong>{dealerOrders.length}</strong>
            </div>
            <div>
              <span>Compliant</span>
              <strong className="kpi-green">{compliant.length}</strong>
            </div>
            <div>
              <span>Violations</span>
              <strong className="kpi-red">{violations.length}</strong>
            </div>
          </div>
        </div>

        <div className="dealer-detail-section">
          <h3>Recent dealer orders</h3>

          {dealerOrders.length === 0 ? (
            <p className="dealer-empty">
              No dealer-originated orders found for this dealer.
            </p>
          ) : (
            <div className="dealer-order-list">
              {dealerOrders.slice(0, 8).map((order) => (
                <div className="dealer-order-item" key={order.order_id}>
                  <div>
                    <strong>{order.order_id}</strong>
                    <span>
                      {order.order_type} · {order.symbol} · {order.client_id}
                    </span>
                  </div>

                  <span
                    className={`dealer-order-result ${
                      order.compliance_result === "NON_COMPLIANT"
                        ? "violation"
                        : order.compliance_result === "COMPLIANT"
                        ? "verified"
                        : ""
                    }`}
                  >
                    {order.compliance_result || "PENDING"}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        <p className="modal-disclaimer">
          Demonstration profile. Order history is based on locally stored
          prototype records, not verified production dealer records.
        </p>
      </section>
    </div>
  );
}

export default function Dealers() {
  const [dealers, setDealers] = useState([]);
  const [orders, setOrders] = useState([]);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [selectedDealer, setSelectedDealer] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  async function loadData() {
    try {
      setError("");

      const [dealerData, orderData] = await Promise.all([
        getDealers(),
        getOrders(),
      ]);

      setDealers(Array.isArray(dealerData) ? dealerData : []);
      setOrders(Array.isArray(orderData) ? orderData : []);
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Unable to retrieve dealer records. Check the backend."
      );
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadData();
  }, []);

  const activeCount = dealers.filter(
    (dealer) => dealer.status === "ACTIVE"
  ).length;

  const inactiveCount = dealers.length - activeCount;

  const violationCount = orders.filter(
    (order) => order.compliance_result === "NON_COMPLIANT"
  ).length;

  const filteredDealers = useMemo(() => {
    const query = search.trim().toLowerCase();

    return dealers.filter((dealer) => {
      const matchesSearch =
        !query ||
        [dealer.dealer_id, dealer.name, dealer.phone]
          .filter(Boolean)
          .some((value) => String(value).toLowerCase().includes(query));

      const matchesStatus =
        statusFilter === "ALL" || dealer.status === statusFilter;

      return matchesSearch && matchesStatus;
    });
  }, [dealers, search, statusFilter]);

  return (
    <div className="dealers-page">
      <div className="page-intro">
        <div>
          <p className="eyebrow">PARTICIPANT CONTROL / DEALER REGISTER</p>
          <h2>Dealer Management</h2>
          <p className="muted">
            Review registered dealers, authorisation records and order activity.
          </p>
        </div>

        <button className="refresh-button" onClick={loadData}>
          <RefreshCw size={15} />
          Refresh records
        </button>
      </div>

      {error && <div className="error-banner">{error}</div>}

      <div className="dealer-kpi-grid">
        <div className="dealer-kpi">
          <div className="dealer-kpi-icon"><Users size={18} /></div>
          <span>Total dealers</span>
          <strong>{dealers.length}</strong>
          <small>Registered demo records</small>
        </div>

        <div className="dealer-kpi">
          <div className="dealer-kpi-icon green"><ShieldCheck size={18} /></div>
          <span>Active dealers</span>
          <strong className="kpi-green">{activeCount}</strong>
          <small>Currently marked active</small>
        </div>

        <div className="dealer-kpi">
          <div className="dealer-kpi-icon red"><Users size={18} /></div>
          <span>Inactive dealers</span>
          <strong>{inactiveCount}</strong>
          <small>Not marked active</small>
        </div>

        <div className="dealer-kpi">
          <div className="dealer-kpi-icon amber"><AlertTriangle size={18} /></div>
          <span>Order violations</span>
          <strong className="kpi-red">{violationCount}</strong>
          <small>Across retrieved dealer orders</small>
        </div>
      </div>

      <section className="panel dealer-register-panel">
        <div className="dealer-toolbar">
          <div>
            <p className="eyebrow">REGISTERED PARTICIPANTS</p>
            <h3>Dealer directory</h3>
            <p className="muted">
              {filteredDealers.length} of {dealers.length} dealers
            </p>
          </div>

          <div className="orders-search">
            <Search size={16} />
            <input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search dealer ID, name or phone..."
            />
          </div>
        </div>

        <div className="dealer-filter-row">
          <span>REGISTRATION STATUS</span>

          <select
            value={statusFilter}
            onChange={(event) => setStatusFilter(event.target.value)}
          >
            <option value="ALL">All dealers</option>
            <option value="ACTIVE">Active</option>
            <option value="INACTIVE">Inactive</option>
            <option value="SUSPENDED">Suspended</option>
          </select>
        </div>

        {loading ? (
          <div className="orders-empty">
            <RefreshCw size={20} />
            <p>Loading dealer records...</p>
          </div>
        ) : filteredDealers.length === 0 ? (
          <div className="orders-empty">
            <Users size={22} />
            <p>No dealers found.</p>
            <span>Try changing your search or status filter.</span>
          </div>
        ) : (
          <div className="table-scroll">
            <table className="orders-table dealer-table">
              <thead>
                <tr>
                  <th>DEALER</th>
                  <th>DEALER ID</th>
                  <th>CONTACT</th>
                  <th>AUTHORISATIONS</th>
                  <th>ORDERS</th>
                  <th>VIOLATIONS</th>
                  <th>STATUS</th>
                  <th>PROFILE</th>
                </tr>
              </thead>

              <tbody>
                {filteredDealers.map((dealer) => {
                  const dealerOrders = orders.filter(
                    (order) => order.dealer_id === dealer.dealer_id
                  );

                  const violations = dealerOrders.filter(
                    (order) =>
                      order.compliance_result === "NON_COMPLIANT"
                  ).length;

                  return (
                    <tr key={dealer.dealer_id}>
                      <td>
                        <div className="dealer-name-cell">
                          <div className="dealer-avatar">
                            {dealer.name?.charAt(0)?.toUpperCase() || "D"}
                          </div>
                          <strong>{dealer.name}</strong>
                        </div>
                      </td>

                      <td className="order-id">{dealer.dealer_id}</td>

                      <td>{dealer.phone || "—"}</td>

                      <td>
                        {dealer.authorisation_count ??
                          dealer.authorization_count ??
                          0}
                      </td>

                      <td>{dealerOrders.length}</td>

                      <td>
                        <span className={violations > 0 ? "kpi-red" : ""}>
                          {violations}
                        </span>
                      </td>

                      <td><DealerStatus status={dealer.status} /></td>

                      <td>
                        <button
                          className="view-order-button"
                          onClick={() => setSelectedDealer(dealer)}
                        >
                          <Eye size={14} />
                          View
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        <div className="orders-table-footer">
          <span><ClipboardList size={13} /> Dealer records from backend</span>
          <span>{filteredDealers.length} displayed</span>
        </div>
      </section>

      <p className="demo-disclaimer">
        Demonstration environment · Simulated dealer and order records
      </p>

      {selectedDealer && (
        <DealerDetails
          dealer={selectedDealer}
          orders={orders}
          onClose={() => setSelectedDealer(null)}
        />
      )}
    </div>
  );
}
