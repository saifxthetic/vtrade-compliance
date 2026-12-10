
import { useEffect, useMemo, useState } from "react";
import {
  Search,
  RefreshCw,
  Eye,
  X,
  ShieldCheck,
  ShieldAlert,
  Clock3,
  Filter,
  ArrowUpDown,
} from "lucide-react";

import { getOrders } from "../services/api";

function StatusBadge({ status }) {
  const normalized = status || "PENDING";

  const className =
    normalized === "COMPLIANT"
      ? "status-compliant"
      : normalized === "NON_COMPLIANT"
      ? "status-non-compliant"
      : "status-pending";

  return (
    <span className={`status-badge ${className}`}>
      {normalized.replaceAll("_", " ")}
    </span>
  );
}

function DetailRow({ label, value }) {
  return (
    <div className="order-detail-row">
      <span>{label}</span>
      <strong>{value ?? "—"}</strong>
    </div>
  );
}

function OrderDetails({ order, onClose }) {
  if (!order) return null;

  return (
    <div className="order-modal-backdrop" onClick={onClose}>
      <section
        className="order-modal"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="order-modal-heading">
          <div>
            <p className="eyebrow">ORDER INVESTIGATION</p>
            <h2>{order.order_id}</h2>
          </div>

          <button
            className="icon-action"
            onClick={onClose}
            aria-label="Close order details"
          >
            <X size={19} />
          </button>
        </div>

        <div className="order-detail-status">
          <span>Compliance result</span>
          <StatusBadge status={order.compliance_result} />
        </div>

        <div className="order-detail-section">
          <h3>Order information</h3>
          <DetailRow label="Order ID" value={order.order_id} />
          <DetailRow label="Order type" value={order.order_type} />
          <DetailRow label="Symbol" value={order.symbol} />
          <DetailRow label="Quantity" value={order.quantity} />
          <DetailRow
            label="Price"
            value={order.price == null ? "Not provided" : order.price}
          />
          <DetailRow label="Origin" value={order.origin} />
          <DetailRow label="Timestamp" value={order.order_timestamp} />
        </div>

        <div className="order-detail-section">
          <h3>Client and dealer</h3>
          <DetailRow
            label="Client"
            value={`${order.client_name || "Unknown"} (${order.client_id})`}
          />
          <DetailRow
            label="Dealer"
            value={
              order.dealer_id
                ? `${order.dealer_name || "Unknown"} (${order.dealer_id})`
                : "No dealer — client placed order"
            }
          />
        </div>

        <div className="compliance-reason">
          <div className="compliance-reason-heading">
            {order.compliance_result === "COMPLIANT" ? (
              <ShieldCheck size={18} />
            ) : order.compliance_result === "NON_COMPLIANT" ? (
              <ShieldAlert size={18} />
            ) : (
              <Clock3 size={18} />
            )}
            <strong>Compliance assessment</strong>
          </div>

          <p>
            {order.compliance_reason ||
              "No compliance explanation was returned by the backend."}
          </p>
        </div>

        <p className="modal-disclaimer">
          Prototype investigation record. This assessment is based on the
          demonstration database and rules currently implemented.
        </p>
      </section>
    </div>
  );
}

export default function Orders() {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [typeFilter, setTypeFilter] = useState("ALL");
  const [originFilter, setOriginFilter] = useState("ALL");
  const [selectedOrder, setSelectedOrder] = useState(null);

  async function loadOrders() {
    try {
      setError("");
      const data = await getOrders();
      setOrders(Array.isArray(data) ? data : []);
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Unable to retrieve orders. Check that the backend is running."
      );
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadOrders();
  }, []);

  const filteredOrders = useMemo(() => {
    const query = search.trim().toLowerCase();

    return orders.filter((order) => {
      const matchesSearch =
        !query ||
        [
          order.order_id,
          order.client_id,
          order.client_name,
          order.dealer_id,
          order.dealer_name,
          order.symbol,
        ]
          .filter(Boolean)
          .some((value) => String(value).toLowerCase().includes(query));

      const matchesStatus =
        statusFilter === "ALL" ||
        order.compliance_result === statusFilter;

      const matchesType =
        typeFilter === "ALL" || order.order_type === typeFilter;

      const matchesOrigin =
        originFilter === "ALL" || order.origin === originFilter;

      return (
        matchesSearch &&
        matchesStatus &&
        matchesType &&
        matchesOrigin
      );
    });
  }, [orders, search, statusFilter, typeFilter, originFilter]);

  const compliantCount = orders.filter(
    (order) => order.compliance_result === "COMPLIANT"
  ).length;

  const violationCount = orders.filter(
    (order) => order.compliance_result === "NON_COMPLIANT"
  ).length;

  const notApplicableCount = orders.filter(
    (order) => order.compliance_result === "NOT_APPLICABLE"
  ).length;

  return (
    <div className="orders-page">
      <div className="page-intro">
        <div>
          <p className="eyebrow">TRADE SURVEILLANCE / ORDER CONTROL</p>
          <h2>Order Monitoring</h2>
          <p className="muted">
            Review, search and investigate monitored trading orders.
          </p>
        </div>

        <button className="refresh-button" onClick={loadOrders}>
          <RefreshCw size={15} />
          Refresh orders
        </button>
      </div>

      <div className="order-kpi-grid">
        <div className="order-kpi">
          <span>Total orders</span>
          <strong>{orders.length}</strong>
          <small>All retrieved records</small>
        </div>

        <div className="order-kpi">
          <span>Compliant</span>
          <strong className="kpi-green">{compliantCount}</strong>
          <small>Authorisation verified</small>
        </div>

        <div className="order-kpi">
          <span>Non-compliant</span>
          <strong className="kpi-red">{violationCount}</strong>
          <small>Require review</small>
        </div>

        <div className="order-kpi">
          <span>Not applicable</span>
          <strong>{notApplicableCount}</strong>
          <small>Dealer check skipped</small>
        </div>
      </div>

      {error && <div className="error-banner">{error}</div>}

      <section className="panel order-management-panel">
        <div className="orders-toolbar">
          <div>
            <p className="eyebrow">ORDER REGISTER</p>
            <h3>All monitored orders</h3>
            <p className="muted">
              Showing {filteredOrders.length} of {orders.length} records
            </p>
          </div>

          <div className="orders-search">
            <Search size={16} />
            <input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search ID, client, dealer or symbol..."
            />
          </div>
        </div>

        <div className="order-filters">
          <div className="filter-label">
            <Filter size={14} />
            <span>FILTERS</span>
          </div>

          <select
            value={statusFilter}
            onChange={(event) => setStatusFilter(event.target.value)}
          >
            <option value="ALL">All compliance statuses</option>
            <option value="COMPLIANT">Compliant</option>
            <option value="NON_COMPLIANT">Non-compliant</option>
            <option value="NOT_APPLICABLE">Not applicable</option>
          </select>

          <select
            value={typeFilter}
            onChange={(event) => setTypeFilter(event.target.value)}
          >
            <option value="ALL">All order types</option>
            <option value="BUY">Buy orders</option>
            <option value="SELL">Sell orders</option>
          </select>

          <select
            value={originFilter}
            onChange={(event) => setOriginFilter(event.target.value)}
          >
            <option value="ALL">All origins</option>
            <option value="CLIENT">Client-originated</option>
            <option value="DEALER">Dealer-originated</option>
          </select>

          <button
            className="clear-filters"
            onClick={() => {
              setSearch("");
              setStatusFilter("ALL");
              setTypeFilter("ALL");
              setOriginFilter("ALL");
            }}
          >
            Clear filters
          </button>
        </div>

        {loading ? (
          <div className="orders-empty">
            <RefreshCw size={20} />
            <p>Loading order register...</p>
          </div>
        ) : filteredOrders.length === 0 ? (
          <div className="orders-empty">
            <Search size={22} />
            <p>No matching orders found.</p>
            <span>Try changing your search or filters.</span>
          </div>
        ) : (
          <div className="table-scroll">
            <table className="orders-table monitoring-table">
              <thead>
                <tr>
                  <th>ORDER ID</th>
                  <th>CLIENT</th>
                  <th>INSTRUMENT</th>
                  <th>TYPE</th>
                  <th>QUANTITY</th>
                  <th>ORIGIN</th>
                  <th>DEALER</th>
                  <th>COMPLIANCE</th>
                  <th>DETAILS</th>
                </tr>
              </thead>

              <tbody>
                {filteredOrders.map((order) => (
                  <tr key={order.order_id}>
                    <td className="order-id">{order.order_id}</td>
                    <td>
                      <strong>
                        {order.client_name || order.client_id}
                      </strong>
                      <small className="table-subtext">
                        {order.client_id}
                      </small>
                    </td>
                    <td>{order.symbol}</td>
                    <td>
                      <span
                        className={`order-type ${
                          order.order_type === "BUY" ? "buy" : "sell"
                        }`}
                      >
                        {order.order_type}
                      </span>
                    </td>
                    <td>{Number(order.quantity).toLocaleString()}</td>
                    <td>{order.origin}</td>
                    <td>
                      {order.dealer_name || order.dealer_id || "—"}
                    </td>
                    <td>
                      <StatusBadge status={order.compliance_result} />
                    </td>
                    <td>
                      <button
                        className="view-order-button"
                        onClick={() => setSelectedOrder(order)}
                      >
                        <Eye size={14} />
                        View
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        <div className="orders-table-footer">
          <span>
            <ArrowUpDown size={13} />
            Records returned by the backend
          </span>
          <span>{filteredOrders.length} displayed</span>
        </div>
      </section>

      <p className="demo-disclaimer">
        Demonstration environment · Simulated orders and authorisation records
      </p>

      {selectedOrder && (
        <OrderDetails
          order={selectedOrder}
          onClose={() => setSelectedOrder(null)}
        />
      )}
    </div>
  );
}
