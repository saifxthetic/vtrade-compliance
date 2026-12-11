
import { useState } from "react";

import Sidebar from "./components/Sidebar";
import Topbar from "./components/Topbar";
import Overview from "./pages/Overview";
import Orders from "./pages/Orders";
import Dealers from "./pages/Dealers";
import Authorisations from "./pages/Authorisations";
import Reports from "./pages/Reports";
import AuditLogs from "./pages/AuditLogs";
import Settings from "./pages/Settings";
import "./App.css";

export default function App() {
  const [activePage, setActivePage] = useState("Overview");

  function renderPage() {
    switch (activePage) {
      case "Overview":
        return <Overview />;

      case "Order Monitoring":
        return <Orders />;

      case "Dealer Management":
        return <Dealers />;

        case "Authorisations":
  return <Authorisations />;
  case "Compliance Reports":
  return <Reports />;
  case "Audit Logs":
  return <AuditLogs />;
  case "Settings":
  return <Settings />;
 
      default:
        return (
          <div className="coming-soon">
            <p className="eyebrow">V TRADE WORKSPACE</p>
            <h2>{activePage}</h2>
            <p>This module is scheduled for the next development milestone.</p>
          </div>
        );
    }
  }

  return (
    <div className="app-shell">
      <Sidebar
        activePage={activePage}
        setActivePage={setActivePage}
      />

      <main className="main-content">
        <Topbar activePage={activePage} />
        <div className="page-content">{renderPage()}</div>
      </main>
    </div>
  );
}
