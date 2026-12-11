import { useEffect, useMemo, useState } from "react";
import {
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Tooltip,
  Legend,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
} from "recharts";
import {
  RefreshCw,
  Download,
  Search,
  FileText,
  ShieldCheck,
  ShieldAlert,
  Activity,
  Users,
} from "lucide-react";

import {
  getReportSummary,
  getDealerReports,
  getClientReports,
  getViolationReports,
} from "../services/api";

const CHART_COLORS = ["#bba477", "#c66f65", "#77736b"];

function formatNumber(value) {
  return Number(value || 0).toLocaleString();
}

function formatDate(value) {
  if (!value) return "—";
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? value
    : date.toLocaleDateString("en-GB", {
        day: "2-digit",
        month: "short",
        year: "numeric",
      });
}

function downloadCSV(filename, rows) {
  if (!rows.length) {
    window.alert("There is no data to export.");
    return;
  }

  const headers = Object.keys(rows[0]);
  const escapeCSV = (value) => {
    const text = String(value ?? "");
    return `"${text.replaceAll('"', '""')}"`;
  };

  const csv = [
    headers.map(escapeCSV).join(","),
    ...rows.map((row) =>
      headers.map((header) => escapeCSV(row[header])).join(",")
    ),
  ].join("\r\n");

  const blob = new Blob(["\uFEFF" + csv], {
    type: "text/csv;charset=utf-8;",
  });

  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}

export default function Reports() {
  const [summary, setSummary] = useState(null);
  const [dealers, setDealers] = useState([]);
  const [clients, setClients] = useState([]);
  const [violations, setViolations] = useState([]);

  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [search, setSearch] = useState("");

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  async function loadReports() {
    if (from && to && from > to) {
      setError("The start date cannot be after the end date.");
      return;
    }

    setLoading(true);
    setError("");

    const params = {};
    if (from) params.from = from;
    if (to) params.to = to;

    try {
      const [
        summaryData,
        dealerData,
        clientData,
        violationData,
      ] = await Promise.all([
        getReportSummary(params),
        getDealerReports(params),
        getClientReports(params),
        getViolationReports(params),
      ]);

      setSummary(summaryData);
      setDealers(dealerData);
      setClients(clientData);
      setViolations(violationData);
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Unable to load reports. Check the backend connection."
      );
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadReports();
  }, []);

  const chartData = useMemo(
    () => [
      { name: "Compliant", value: Number(summary?.compliant || 0) },
      { name: "Non-compliant", value: Number(summary?.non_compliant || 0) },
      { name: "Not applicable", value: Number(summary?.not_applicable || 0) },
    ],
    [summary]
  );

  const filteredViolations = useMemo(() => {
    const query = search.toLowerCase();

    return violations.filter((item) =>
      [
        item.order_id,
        item.client_name,
        item.client_id,
        item.dealer_name,
        item.dealer_id,
        item.symbol,
        item.reason,
      ].some((value) => String(value || "").toLowerCase().includes(query))
    );
  }, [violations, search]);

  function exportViolations() {
    downloadCSV(
      "vtrade-compliance-violations.csv",
      filteredViolations.map((item) => ({
        Order_ID: item.order_id,
        Client: item.client_name,
        Client_ID: item.client_id,
        Dealer: item.dealer_name || "N/A",
        Dealer_ID: item.dealer_id || "N/A",
        Origin: item.origin,
        Side: item.order_type,
        Symbol: item.symbol,
        Quantity: item.quantity,
        Order_Timestamp: item.order_timestamp,
        Reason: item.reason,
        Checked_At: item.checked_at,
      }))
    );
  }

  function exportDealers() {
    downloadCSV(
      "vtrade-dealer-performance.csv",
      dealers.map((item) => ({
        Dealer_ID: item.dealer_id,
        Dealer: item.dealer_name,
        Status: item.status,
        Total_Orders: item.total_orders,
        Compliant_Orders: item.compliant_orders,
        Violations: item.violations,
      }))
    );
  }

  function exportClients() {
    downloadCSV(
      "vtrade-client-activity.csv",
      clients.map((item) => ({
        Client_ID: item.client_id,
        Client: item.client_name,
        Total_Orders: item.total_orders,
        Compliant_Orders: item.compliant_orders,
        Violations: item.violations,
        Client_Originated: item.client_originated_orders,
        Dealer_Originated: item.dealer_originated_orders,
      }))
    );
  }

  return (
    <section className="reports-page">
      <div className="page-heading reports-heading">
        <div>
          <div className="eyebrow">INTELLIGENCE / PERFORMANCE</div>
          <h1>Compliance Reports</h1>
          <p>
            Monitor compliance outcomes, dealer activity and investigation
            records.
          </p>
        </div>

        <button className="secondary-action" onClick={loadReports} disabled={loading}>
          <RefreshCw size={16} />
          {loading ? "Refreshing..." : "Refresh reports"}
        </button>
      </div>

      <div className="reports-filters">
        <div className="reports-date-field">
          <label htmlFor="report-from">FROM</label>
          <input
            id="report-from"
            type="date"
            value={from}
            onChange={(event) => setFrom(event.target.value)}
          />
        </div>

        <div className="reports-date-field">
          <label htmlFor="report-to">TO</label>
          <input
            id="report-to"
            type="date"
            min={from || undefined}
            value={to}
            onChange={(event) => setTo(event.target.value)}
          />
        </div>

        <button className="primary-action" onClick={loadReports} disabled={loading}>
          Apply date range
        </button>

        <button
          className="secondary-action"
          onClick={() => {
            setFrom("");
            setTo("");
            setSearch("");
            setTimeout(loadReports, 0);
          }}
        >
          Clear filters
        </button>
      </div>

      {error && <div className="reports-error">{error}</div>}

      {loading && !summary ? (
        <div className="reports-loading">Loading compliance intelligence...</div>
      ) : (
        <>
          <div className="reports-stat-grid">
            <div className="reports-stat-card">
              <div className="reports-stat-top">
                <span>Total orders</span>
                <Activity size={18} />
              </div>
              <strong>{formatNumber(summary?.total_orders)}</strong>
              <small>Orders in selected period</small>
            </div>

            <div className="reports-stat-card">
              <div className="reports-stat-top">
                <span>Compliance rate</span>
                <ShieldCheck size={18} />
              </div>
              <strong>{Number(summary?.compliance_rate || 0).toFixed(2)}%</strong>
              <small>Of assessed orders only</small>
            </div>

            <div className="reports-stat-card">
              <div className="reports-stat-top">
                <span>Non-compliant</span>
                <ShieldAlert size={18} />
              </div>
              <strong>{formatNumber(summary?.non_compliant)}</strong>
              <small>Flagged for investigation</small>
            </div>

            <div className="reports-stat-card">
              <div className="reports-stat-top">
                <span>Clients with activity</span>
                <Users size={18} />
              </div>
              <strong>
                {clients.filter((client) => Number(client.total_orders) > 0).length}
              </strong>
              <small>Clients with recorded orders</small>
            </div>
          </div>

          <div className="reports-chart-grid">
            <div className="reports-panel">
              <div className="reports-panel-heading">
                <div>
                  <h2>Compliance distribution</h2>
                  <p>Order outcomes in the selected period</p>
                </div>
              </div>

              <div className="reports-pie-wrap">
                {chartData.every((item) => item.value === 0) ? (
                  <div className="reports-empty-chart">No order data for this period.</div>
                ) : (
                  <ResponsiveContainer width="100%" height={270}>
                    <PieChart>
                      <Pie
                        data={chartData}
                        dataKey="value"
                        nameKey="name"
                        cx="50%"
                        cy="46%"
                        innerRadius={67}
                        outerRadius={96}
                        paddingAngle={3}
                      >
                        {chartData.map((entry, index) => (
                          <Cell key={entry.name} fill={CHART_COLORS[index]} />
                        ))}
                      </Pie>
                      <Tooltip
                        contentStyle={{
                          background: "#22221f",
                          border: "1px solid #454239",
                          borderRadius: "7px",
                          color: "#eee",
                        }}
                      />
                      <Legend
                        verticalAlign="bottom"
                        iconType="circle"
                        wrapperStyle={{ fontSize: "11px" }}
                      />
                    </PieChart>
                  </ResponsiveContainer>
                )}
              </div>
            </div>

            <div className="reports-panel">
              <div className="reports-panel-heading">
                <div>
                  <h2>Dealer violation comparison</h2>
                  <p>Non-compliant orders by dealer</p>
                </div>
                <button className="report-export-button" onClick={exportDealers}>
                  <Download size={14} /> CSV
                </button>
              </div>

              {dealers.length === 0 ? (
                <div className="reports-empty-chart">No dealer data available.</div>
              ) : (
                <ResponsiveContainer width="100%" height={270}>
                  <BarChart
                    data={dealers.slice(0, 7)}
                    margin={{ top: 10, right: 12, left: -18, bottom: 5 }}
                  >
                    <CartesianGrid stroke="#373630" strokeDasharray="3 3" vertical={false} />
                    <XAxis
                      dataKey="dealer_id"
                      tick={{ fill: "#aaa59a", fontSize: 10 }}
                      axisLine={false}
                      tickLine={false}
                    />
                    <YAxis
                      allowDecimals={false}
                      tick={{ fill: "#aaa59a", fontSize: 10 }}
                      axisLine={false}
                      tickLine={false}
                    />
                    <Tooltip
                      contentStyle={{
                        background: "#22221f",
                        border: "1px solid #454239",
                        borderRadius: "7px",
                        color: "#eee",
                      }}
                    />
                    <Bar dataKey="violations" name="Violations" fill="#c66f65" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              )}
            </div>
          </div>

          <div className="reports-panel reports-table-panel">
            <div className="reports-panel-heading">
              <div>
                <h2>Dealer performance</h2>
                <p>Order volume and compliance outcomes by dealer</p>
              </div>
              <button className="report-export-button" onClick={exportDealers}>
                <Download size={14} /> Export CSV
              </button>
            </div>

            <div className="table-scroll">
              <table className="reports-table">
                <thead>
                  <tr>
                    <th>DEALER</th>
                    <th>STATUS</th>
                    <th>TOTAL ORDERS</th>
                    <th>COMPLIANT</th>
                    <th>VIOLATIONS</th>
                  </tr>
                </thead>
                <tbody>
                  {dealers.map((dealer) => (
                    <tr key={dealer.dealer_id}>
                      <td>
                        <strong>{dealer.dealer_name}</strong>
                        <small>{dealer.dealer_id}</small>
                      </td>
                      <td>{dealer.status}</td>
                      <td>{formatNumber(dealer.total_orders)}</td>
                      <td>{formatNumber(dealer.compliant_orders)}</td>
                      <td>
                        <span className={Number(dealer.violations) > 0 ? "report-number-alert" : ""}>
                          {formatNumber(dealer.violations)}
                        </span>
                      </td>
                    </tr>
                  ))}
                  {dealers.length === 0 && (
                    <tr><td colSpan="5" className="reports-no-data">No dealer records.</td></tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>

          <div className="reports-panel reports-table-panel">
            <div className="reports-panel-heading">
              <div>
                <h2>Client activity</h2>
                <p>Order activity grouped by client</p>
              </div>
              <button className="report-export-button" onClick={exportClients}>
                <Download size={14} /> Export CSV
              </button>
            </div>

            <div className="table-scroll">
              <table className="reports-table">
                <thead>
                  <tr>
                    <th>CLIENT</th>
                    <th>TOTAL ORDERS</th>
                    <th>COMPLIANT</th>
                    <th>VIOLATIONS</th>
                    <th>CLIENT ORIGIN</th>
                    <th>DEALER ORIGIN</th>
                  </tr>
                </thead>
                <tbody>
                  {clients.map((client) => (
                    <tr key={client.client_id}>
                      <td>
                        <strong>{client.client_name}</strong>
                        <small>{client.client_id}</small>
                      </td>
                      <td>{formatNumber(client.total_orders)}</td>
                      <td>{formatNumber(client.compliant_orders)}</td>
                      <td>{formatNumber(client.violations)}</td>
                      <td>{formatNumber(client.client_originated_orders)}</td>
                      <td>{formatNumber(client.dealer_originated_orders)}</td>
                    </tr>
                  ))}
                  {clients.length === 0 && (
                    <tr><td colSpan="6" className="reports-no-data">No client records.</td></tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>

          <div className="reports-panel reports-table-panel">
            <div className="reports-panel-heading">
              <div>
                <h2>Compliance violations register</h2>
                <p>Non-compliant orders requiring review</p>
              </div>
              <button className="report-export-button" onClick={exportViolations}>
                <Download size={14} /> Export CSV
              </button>
            </div>

            <div className="reports-violation-toolbar">
              <div className="reports-search">
                <Search size={15} />
                <input
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder="Search order, client, dealer, symbol or reason..."
                />
              </div>
              <span>{filteredViolations.length} records</span>
            </div>

            <div className="table-scroll">
              <table className="reports-table">
                <thead>
                  <tr>
                    <th>ORDER</th>
                    <th>CLIENT</th>
                    <th>DEALER</th>
                    <th>TYPE</th>
                    <th>SYMBOL</th>
                    <th>ORDER DATE</th>
                    <th>REASON</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredViolations.map((item) => (
                    <tr key={item.order_id}>
                      <td><strong>{item.order_id}</strong></td>
                      <td>
                        {item.client_name}
                        <small>{item.client_id}</small>
                      </td>
                      <td>
                        {item.dealer_name || "N/A"}
                        <small>{item.dealer_id || "—"}</small>
                      </td>
                      <td>{item.order_type}</td>
                      <td>{item.symbol}</td>
                      <td>{formatDate(item.order_timestamp)}</td>
                      <td className="report-reason">{item.reason || "No reason recorded"}</td>
                    </tr>
                  ))}
                  {filteredViolations.length === 0 && (
                    <tr>
                      <td colSpan="7" className="reports-no-data">
                        No matching violations found.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>

          <div className="reports-disclaimer">
            <FileText size={15} />
            <span>
              Reports are generated from records currently stored in the V Trade
              prototype. They are not a substitute for an approved regulatory
              compliance report.
            </span>
          </div>
        </>
      )}
    </section>
  );
}