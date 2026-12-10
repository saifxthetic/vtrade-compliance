
import { useState } from "react";

import Sidebar from "./components/Sidebar";
import Topbar from "./components/Topbar";
import Overview from "./pages/Overview";

import "./App.css";

export default function App() {
  const [activePage, setActivePage] = useState("Overview");

  return (
    <div className="app-shell">
      <Sidebar
        activePage={activePage}
        setActivePage={setActivePage}
      />

      <main className="main-content">
        <Topbar activePage={activePage} />

        <div className="page-content">
          {activePage === "Overview" ? (
            <Overview />
          ) : (
            <div className="coming-soon">
              <p className="eyebrow">V TRADE WORKSPACE</p>
              <h2>{activePage}</h2>
              <p>This module is scheduled for the next development phase.</p>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
