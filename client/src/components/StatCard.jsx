
import { ArrowUpRight } from "lucide-react";

export default function StatCard({ title, value, subtitle, icon: Icon, accent }) {
  return (
    <div className="stat-card">
      <div className="stat-card-top">
        <span className="stat-title">{title}</span>
        <div className={`stat-icon ${accent}`}>
          <Icon size={19} />
        </div>
      </div>

      <div className="stat-value">{value}</div>

      <div className="stat-footer">
        <span>{subtitle}</span>
        <ArrowUpRight size={15} />
      </div>
    </div>
  );
}
