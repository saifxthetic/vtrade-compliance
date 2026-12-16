
import { useCallback, useEffect, useState } from "react";
import {
  Activity,
  ShieldCheck,
  ShieldAlert,
  Users,
  RefreshCw,
  Clock3,
} from "lucide-react";

import { getDashboardStats, getOrders } from "../services/api";
import StatCard from "../components/StatCard";

function StatusBadge({ status }) {
  const className =
    status === "COMPLIANT"
      ? "status-compliant"
      : status === "NON_COMPLIANT"
      ? "status-non-compliant"
      : "status-pending";

  return (
    <span className={`status-badge ${className}`}>
      {status || "PENDING"}
    </span>
  );
}

export default function Overview() {
  const [stats, setStats] = useState(null);
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadDashboard = useCallback(async () => {
    try {
      const [statsData, ordersData] = await Promise.all([
        getDashboardStats(),
        getOrders(),
      ]);

      setStats(statsData);
      setOrders(Array.isArray(ordersData) ? ordersData : []);
      setError("");
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Unable to connect to the backend. Check that your server is running."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const initialLoad = setTimeout(() => {
      loadDashboard();
    }, 0);

    const interval = setInterval(() => {
      loadDashboard();
    }, 10000);

    return () => {
      clearTimeout(initialLoad);
      clearInterval(interval);
    };
  }, [loadDashboard]);

  const cards = [
    {
      title: "Total Orders",
      value: stats?.total ?? 0,
      subtitle: "Orders monitored",
      icon: Activity,
      accent: "gold",
    },
    {
      title: "Compliant Orders",
      value: stats?.compliant ?? 0,
      subtitle: "Authorisation verified",
      icon: ShieldCheck,
      accent: "green",
    },
    {
      title: "Non-Compliant",
      value: stats?.nonCompliant ?? 0,
      subtitle: "Require investigation",
      icon: ShieldAlert,
      accent: "red",
    },
    {
      title: "Active Dealers",
      value: stats?.activeDealers ?? 0,
      subtitle: "Registered demo dealers",
      icon: Users,
      accent: "blue",
    },
  ];

  return (
    <div className="overview">
      <div className="page-intro">
        <div>
          <p className="eyebrow">COMPLIANCE OVERVIEW</p>
          <h2>Monitoring at a glance</h2>
          <p className="muted">
            Review order activity and dealer authorisation checks.
          </p>
        </div>

        <button
          className="refresh-button"
          onClick={loadDashboard}
        >
          <RefreshCw size={16} />
          Refresh data
        </button>
      </div>

      {error && (
        <div className="error-banner">
          {error}
        </div>
      )}

      <div className="stats-grid">
        {cards.map((card) => (
          <StatCard key={card.title} {...card} />
        ))}
      </div>

      <div className="overview-lower">
        <section className="panel orders-panel">
          <div className="panel-heading">
            <div>
              <p className="eyebrow">ORDER ACTIVITY</p>
              <h3>Recent monitored orders</h3>
            </div>

            <span className="live-indicator">
              <span className="status-dot" />
              AUTO REFRESH · 10 SEC
            </span>
          </div>

          {loading ? (
            <p className="empty-state">
              Loading order records...
            </p>
          ) : orders.length === 0 ? (
            <p className="empty-state">
              No orders found. Submit a test order through the backend API.
            </p>
          ) : (
            <div className="table-scroll">
              <table className="orders-table">
                <thead>
                  <tr>
                    <th>ORDER ID</th>
                    <th>CLIENT</th>
                    <th>ORDER</th>
                    <th>ORIGIN</th>
                    <th>DEALER</th>
                    <th>COMPLIANCE</th>
                  </tr>
                </thead>

                <tbody>
                  {orders.slice(0, 10).map((order) => (
                    <tr key={order.order_id}>
                      <td className="order-id">
                        {order.order_id}
                      </td>

                      <td>
                        {order.client_name || order.client_id}
                      </td>

                      <td>
                        <strong>{order.order_type}</strong>{" "}
                        {order.quantity} {order.symbol}
                      </td>

                      <td>{order.origin}</td>

                      <td>
                        {order.dealer_name ||
                          order.dealer_id ||
                          "—"}
                      </td>

                      <td>
                        <StatusBadge
                          status={order.compliance_result}
                        />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        <section className="panel summary-panel">
          <p className="eyebrow">COMPLIANCE SUMMARY</p>
          <h3>Order classification</h3>

          <div className="summary-row">
            <span>
              <ShieldCheck size={16} />
              Compliant
            </span>
            <strong>{stats?.compliant ?? 0}</strong>
          </div>

          <div className="summary-row">
            <span>
              <ShieldAlert size={16} />
              Non-compliant
            </span>
            <strong>{stats?.nonCompliant ?? 0}</strong>
          </div>

          <div className="summary-row">
            <span>
              <Clock3 size={16} />
              Not applicable
            </span>
            <strong>{stats?.notApplicable ?? 0}</strong>
          </div>

          <p className="summary-note">
            Not applicable means the dealer-authorisation check was
            skipped because the order was placed directly by the
            client. It does not mean the order has passed every
            compliance check.
          </p>
        </section>
      </div>

      <p className="demo-disclaimer">
        Demonstration environment · Simulated orders and
        authorisation records
      </p>
    </div>
  );
}
