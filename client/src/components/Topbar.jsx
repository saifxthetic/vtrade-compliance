
import { Bell, Search, ChevronDown } from "lucide-react";

export default function Topbar({ activePage }) {
  return (
    <header className="topbar">
      <div>
        <div className="breadcrumb">V TRADE / WORKSPACE</div>
        <h1>{activePage}</h1>
      </div>

      <div className="topbar-right">
        <div className="search-box">
          <Search size={16} />
          <input placeholder="Search orders, clients..." />
          <span>⌘ K</span>
        </div>

        <button className="notification-button">
          <Bell size={19} />
          <span className="notification-dot" />
        </button>

        <div className="profile">
          <div className="profile-avatar">CA</div>
          <div className="profile-info">
            <strong>Compliance Admin</strong>
            <span>Administrator</span>
          </div>
          <ChevronDown size={15} />
        </div>
      </div>
    </header>
  );
}
