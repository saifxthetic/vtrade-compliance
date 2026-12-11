
import {
  LayoutDashboard,
  Activity,
  Users,
  ShieldCheck,
  FileText,
  ClipboardList,
  Settings,
  Landmark,
} from "lucide-react";

const navigation = [
  { label: "Overview", icon: LayoutDashboard },
  { label: "Order Monitoring", icon: Activity },
  { label: "Dealer Management", icon: Users },
  { label: "Authorisations", icon: ShieldCheck },
  { label: "Compliance Reports", icon: FileText },
  { label: "Audit Logs", icon: ClipboardList },
];

export default function Sidebar({ activePage, setActivePage }) {
  return (
    <aside className="sidebar">
      <div className="brand">
        <div className="brand-icon">
          <Landmark size={22} />
        </div>
        <div>
          <h2>V TRADE</h2>
          <span>COMPLIANCE INTELLIGENCE</span>
        </div>
      </div>

      <div className="nav-section-title">WORKSPACE</div>

      <nav className="navigation">
        {navigation.map((item) => {
          const Icon = item.icon;

          return (
            <button
              key={item.label}
              className={`nav-item ${
                activePage === item.label ? "active" : ""
              }`}
              onClick={() => setActivePage(item.label)}
            >
              <Icon size={18} />
              <span>{item.label}</span>
            </button>
          );
        })}
      </nav>

      <div className="sidebar-bottom">
        <button
          className={`nav-item ${
            activePage === "Settings" ? "active" : ""
          }`}
          onClick={() => setActivePage("Settings")}
        >
          <Settings size={18} />
          <span>Settings</span>
        </button>

        <div className="system-status">
          <span className="status-dot" />
          <span>Monitoring system online</span>
        </div>
      </div>
    </aside>
  );
}
