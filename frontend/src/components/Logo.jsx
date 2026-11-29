import { GraduationCap } from 'lucide-react';

const Logo = ({ collapsed = false, light = false }) => {
  return (
    <div className="flex items-center gap-3 select-none">
      <div
        className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl shadow-sm ${
          light
            ? 'bg-white/15 text-white ring-1 ring-white/25'
            : 'bg-gradient-to-br from-blue-900 to-indigo-600 text-white'
        }`}
      >
        <GraduationCap className="h-5 w-5" />
      </div>
      {!collapsed && (
        <div className="min-w-0">
          <p
            className={`text-base font-bold tracking-tight truncate ${
              light ? 'text-white' : 'text-slate-900'
            }`}
          >
            Bennett University
          </p>
          <p
            className={`text-[11px] font-medium truncate ${
              light ? 'text-indigo-200' : 'text-slate-500'
            }`}
          >
            Attendance Portal
          </p>
        </div>
      )}
    </div>
  );
};

export default Logo;
