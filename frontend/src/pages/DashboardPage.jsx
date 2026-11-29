import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Users,
  BookOpen,
  ClipboardList,
  Percent,
  RefreshCw,
  CalendarDays,
  CheckCircle2,
  XCircle,
  ArrowRight,
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  PieChart,
  Pie,
  Cell,
  Legend,
} from 'recharts';
import StatCard from '../components/StatCard';
import LoadingSpinner from '../components/LoadingSpinner';
import EmptyState from '../components/EmptyState';
import { dashboardService } from '../services/dashboardService';
import { extractErrorMessage } from '../services/api';
import { useToast } from '../hooks/useToast';
import { formatDisplayDate } from '../utils/formatters';

const PIE_COLORS = ['#10b981', '#f43f5e'];

const DashboardPage = () => {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const { error } = useToast();

  const fetchDashboard = useCallback(
    async (isRefresh = false) => {
      try {
        if (isRefresh) setRefreshing(true);
        else setLoading(true);
        const res = await dashboardService.getStats();
        setData(res.data);
      } catch (err) {
        error(extractErrorMessage(err, 'Failed to load dashboard statistics.'));
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [error]
  );

  useEffect(() => {
    fetchDashboard(false);
  }, [fetchDashboard]);

  if (loading) {
    return <LoadingSpinner message="Loading Bennett University dashboard..." />;
  }

  const summary = data?.summary || {
    totalStudents: 0,
    totalSubjects: 0,
    totalAttendanceRecords: 0,
    presentCount: 0,
    absentCount: 0,
    overallAttendancePercentage: 0,
  };

  const weeklyOverview = data?.weeklyOverview || [];
  const presentVsAbsent = data?.presentVsAbsent || [];
  const subjectWiseStats = data?.subjectWiseStats || [];
  const recentActivity = data?.recentActivity || [];

  const hasPieData = presentVsAbsent.some((item) => item.value > 0);

  return (
    <div className="space-y-6">
      {/* Header action bar */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-slate-900">Academic Attendance Overview</h2>
          <p className="text-sm text-slate-500">
            Real-time analytics computed directly from your MongoDB database
          </p>
        </div>
        <div className="flex items-center gap-2.5">
          <Link
            to="/mark-attendance"
            className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-indigo-700 transition-colors"
          >
            Mark Attendance
            <ArrowRight className="h-4 w-4" />
          </Link>
          <button
            type="button"
            onClick={() => fetchDashboard(true)}
            disabled={refreshing}
            className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 transition-colors disabled:opacity-60"
          >
            <RefreshCw className={`h-4 w-4 ${refreshing ? 'animate-spin' : ''}`} />
            Refresh
          </button>
        </div>
      </div>

      {/* 4 Summary KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <StatCard
          title="Total Students"
          value={summary.totalStudents}
          subtitle="Registered in portal"
          icon={Users}
          accent="navy"
        />
        <StatCard
          title="Total Subjects"
          value={summary.totalSubjects}
          subtitle="Active courses & modules"
          icon={BookOpen}
          accent="indigo"
        />
        <StatCard
          title="Total Attendance Records"
          value={summary.totalAttendanceRecords}
          subtitle={`${summary.presentCount} Present · ${summary.absentCount} Absent`}
          icon={ClipboardList}
          accent="amber"
        />
        <StatCard
          title="Average Attendance"
          value={`${summary.overallAttendancePercentage}%`}
          subtitle="Overall attendance rate"
          icon={Percent}
          accent="emerald"
        />
      </div>

      {/* Charts Row 1: Weekly Overview + Present vs Absent */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h3 className="text-base font-semibold text-slate-900">Weekly Attendance Overview</h3>
              <p className="text-xs text-slate-500">Present vs Absent counts over the last 7 days</p>
            </div>
            <CalendarDays className="h-5 w-5 text-indigo-600" />
          </div>
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={weeklyOverview} margin={{ top: 10, right: 10, left: -15, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#64748b' }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#64748b' }} />
                <Tooltip
                  contentStyle={{
                    borderRadius: '12px',
                    borderColor: '#e2e8f0',
                    fontSize: '12px',
                  }}
                />
                <Legend wrapperStyle={{ fontSize: '12px' }} />
                <Bar dataKey="present" name="Present" fill="#4f46e5" radius={[6, 6, 0, 0]} />
                <Bar dataKey="absent" name="Absent" fill="#f43f5e" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm flex flex-col">
          <div className="mb-4">
            <h3 className="text-base font-semibold text-slate-900">Present vs Absent</h3>
            <p className="text-xs text-slate-500">Cumulative attendance distribution</p>
          </div>
          {hasPieData ? (
            <div className="h-72 w-full flex-1">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={presentVsAbsent}
                    dataKey="value"
                    nameKey="name"
                    cx="50%"
                    cy="48%"
                    innerRadius={58}
                    outerRadius={88}
                    paddingAngle={4}
                  >
                    {presentVsAbsent.map((entry, idx) => (
                      <Cell key={entry.name} fill={PIE_COLORS[idx % PIE_COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip
                    contentStyle={{
                      borderRadius: '12px',
                      borderColor: '#e2e8f0',
                      fontSize: '12px',
                    }}
                  />
                  <Legend wrapperStyle={{ fontSize: '12px' }} />
                </PieChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <div className="flex-1 flex items-center justify-center">
              <EmptyState
                icon={ClipboardList}
                title="No attendance data yet"
                description="Mark attendance to see the Present vs Absent ratio."
              />
            </div>
          )}
        </div>
      </div>

      {/* Charts Row 2: Subject-wise Attendance + Recent Activity */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h3 className="text-base font-semibold text-slate-900">Subject-wise Attendance</h3>
              <p className="text-xs text-slate-500">Attendance percentage across registered subjects</p>
            </div>
            <BookOpen className="h-5 w-5 text-blue-900" />
          </div>
          {subjectWiseStats.length > 0 ? (
            <div className="h-72 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={subjectWiseStats}
                  margin={{ top: 10, right: 12, left: -15, bottom: 5 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis dataKey="subjectCode" tick={{ fontSize: 11, fill: '#64748b' }} />
                  <YAxis domain={[0, 100]} unit="%" tick={{ fontSize: 11, fill: '#64748b' }} />
                  <Tooltip
                    formatter={(value) => [`${value}%`, 'Attendance']}
                    contentStyle={{
                      borderRadius: '12px',
                      borderColor: '#e2e8f0',
                      fontSize: '12px',
                    }}
                  />
                  <Bar
                    dataKey="attendancePercentage"
                    name="Attendance %"
                    fill="#1e3a8a"
                    radius={[6, 6, 0, 0]}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <EmptyState
              icon={BookOpen}
              title="No subjects found"
              description="Add subjects to track subject-wise attendance analytics."
            />
          )}
        </div>

        {/* Recent Activity */}
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm flex flex-col">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h3 className="text-base font-semibold text-slate-900">Recent Attendance Activity</h3>
              <p className="text-xs text-slate-500">Latest attendance entries recorded</p>
            </div>
            <Link
              to="/attendance-records"
              className="text-xs font-semibold text-indigo-600 hover:text-indigo-700"
            >
              View all
            </Link>
          </div>

          {recentActivity.length > 0 ? (
            <div className="divide-y divide-slate-100 overflow-y-auto max-h-72">
              {recentActivity.map((item) => (
                <div
                  key={item._id}
                  className="flex items-center justify-between gap-3 py-3 first:pt-0 last:pb-0"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-slate-900 truncate">
                      {item.student?.name}{' '}
                      <span className="text-xs font-normal text-slate-500">
                        ({item.student?.rollNumber})
                      </span>
                    </p>
                    <p className="text-xs text-slate-500 truncate mt-0.5">
                      {item.subject?.subjectCode} — {item.subject?.subjectName} ·{' '}
                      {formatDisplayDate(item.date)}
                    </p>
                  </div>
                  <span
                    className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold shrink-0 ${
                      item.status === 'Present'
                        ? 'bg-emerald-50 text-emerald-700'
                        : 'bg-rose-50 text-rose-700'
                    }`}
                  >
                    {item.status === 'Present' ? (
                      <CheckCircle2 className="h-3.5 w-3.5" />
                    ) : (
                      <XCircle className="h-3.5 w-3.5" />
                    )}
                    {item.status}
                  </span>
                </div>
              ))}
            </div>
          ) : (
            <div className="flex-1 flex items-center justify-center">
              <EmptyState
                icon={ClipboardList}
                title="No recent activity"
                description="Once attendance is marked, recent entries will appear here."
              />
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default DashboardPage;
