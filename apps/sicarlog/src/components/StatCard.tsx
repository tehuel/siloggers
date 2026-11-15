import React from "react";

interface StatCardProps {
  label: string;
  value: string;
}

export function StatCard({ label, value }: StatCardProps) {
  return (
    <div className="col-6 col-md-3">
      <div className="card h-100 border-0 bg-body rounded-3">
        <div className="card-body p-3 d-flex flex-column justify-content-between">
          <small className="text-body-secondary">{label}</small>
          <span className="fs-4 fw-bold mt-1">{value}</span>
        </div>
      </div>
    </div>
  );
}
