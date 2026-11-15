import React from "react";

interface EmptyStateProps {
  message: string;
}

export function EmptyState({ message }: EmptyStateProps) {
  return (
    <p className="text-center text-body-secondary py-4 mb-0">{message}</p>
  );
}
