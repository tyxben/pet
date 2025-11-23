import React from 'react';

interface ProgressBarProps {
  label: string;
  value: number;
  max: number;
  colorClass: string;
  icon?: React.ReactNode;
}

export const ProgressBar: React.FC<ProgressBarProps> = ({ label, value, max, colorClass, icon }) => {
  const percentage = Math.min(100, Math.max(0, (value / max) * 100));

  return (
    <div className="w-full mb-2">
      <div className="flex justify-between items-center mb-1 text-sm font-bold text-gray-700">
        <span className="flex items-center gap-1">{icon} {label}</span>
        <span>{Math.floor(value)}/{max}</span>
      </div>
      <div className="w-full bg-gray-200 rounded-full h-3 shadow-inner overflow-hidden border border-gray-300/50">
        <div
          className={`h-full rounded-full transition-all duration-500 ease-out ${colorClass}`}
          style={{ width: `${percentage}%` }}
        ></div>
      </div>
    </div>
  );
};