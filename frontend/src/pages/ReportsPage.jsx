import { useCallback, useEffect, useState } from 'react';
import {
  Download,
  Search,
  BarChart3,
  RotateCcw,
  Users,
  BookOpen,
  History,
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
import LoadingSpinner from '../components/LoadingSpinner';
import EmptyState from '../components/EmptyState';
import { attendanceService } from '../services/attendanceService';
import { subjectService } from '../services/subjectService';
import { extractErrorMessage } from '../services/api';
import { useToast } from '../hooks/useToast';
import { exportToCSV } from '../utils/csvExport';
import { formatDisplayDate, getAttendanceBadgeClass } from '../utils/formatters';

const PIE_COLORS = ['#10b981', '#f43f5e'];

const ReportsPage = () => {
  const [subjects, setSubjects] = useState([]);
  const [report, setReport] = useState(null);
  const [activeTab, setActiveTab] = useState('students');
  const [loading, setLoading] = useState(true);

  const [filters, setFilters] = useState({
    search: '',
    semester: 'all',
    subject: 'all',
    startDate: '',
    endDate: '',
  });

  const { success, error } = useToast();

  useEffect(() => {
    const loadSubjects = async () => {
      try {
        const res = await subjectService.getAll();
        setSubjects(res.data || []);
      } catch {
        // Handled by summary call
      }
    };
    loadSubjects();
  }, []);

  const fetchReport = useCallback(async () => {
    try {
      setLoading(true);
      const params = {};
      if (filters.search.trim()) params.search = filters.search.trim();
      if (filters.semester !== 'all') params.semester = filters.semester;
      if (filters.subject !== 'all') params.subject = filters.subject;
      if (filters.startDate) params.startDate = filters.startDate;
      if (filters.endDate) params.endDate = filters.endDate;

      const res = await attendanceService.getSummary(params);
      setReport(res.data);
    } catch (err) {
      error(extractErrorMessage(err, 'Failed to load attendance reports.'));
    } finally {
      setLoading(false);
    }
  }, [filters, error]);

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchReport();
    }, 200);
    return () => clearTimeout(timer);
  }, [fetchReport]);

  const handleDownloadStudentCSV = () => {
    const rows = (report?.studentReports || []).map((item) => [
      item.rollNumber,
      item.name,
      item.course,
      `Semester ${item.semester}`,
      item.totalClasses,
      item.presentDays,
      item.absentDays,
      `${item.attendancePercentage}%`,
    ]);

    if (rows.length === 0) {
      error('No student report rows available to export.');
      return;
    }

    exportToCSV(
      `student-attendance-report-${new Date().toISOString().slice(0, 10)}.csv`,
      [
        'Roll Number',
        'Student Name',
        'Course',
        'Semester',
        'Total Classes',
        'Present Days',
        'Absent Days',
        'Attendance Percentage',
      ],
      rows
    );
    success('Student attendance report downloaded as CSV.');
  };

  const handleDownloadSubjectCSV = () => {
    const rows = (report?.subjectReports || []).map((item) => [
      item.subjectCode,
      item.subjectName,
      item.teacherName,
      item.totalClasses,
      item.presentDays,
      item.absentDays,
      `${item.attendancePercentage}%`,
    ]);

    if (rows.length === 0) {
      error('No subject report rows available to export.');
      return;
    }

    exportToCSV(
      `subject-attendance-report-${new Date().toISOString().slice(0, 10)}.csv`,
      [
        'Subject Code',
        'Subject Name',
        'Teacher Name',
        'Total Classes',
        'Present Count',
        'Absent Count',
        'Attendance Percentage',
      ],
      rows
    );
    success('Subject attendance report downloaded as CSV.');
  };

  const resetFilters = () => {
    setFilters({
      search: '',
      semester: 'all',
      subject: 'all',
      startDate: '',
      endDate: '',
    });
  };

  const overall = report?.overallSummary || {
    totalRecords: 0,
    presentDays: 0,
    absentDays: 0,
    attendancePercentage: 0,
  };
  const studentReports = report?.studentReports || [];
  const subjectReports = report?.subjectReports || [];
  const history = report?.history || [];

  const pieData = [
    { name: 'Present', value: overall.presentDays },
    { name: 'Absent', value: overall.absentDays },
  ];

  return (
    <div className="space-y-6">
      {/* Header & Export Actions */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-900">Attendance Reports & CSV Export</h2>
          <p className="text-sm text-slate-500">
            Analyze student-wise and subject-wise attendance percentages and export reports
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={handleDownloadStudentCSV}
            disabled={loading || studentReports.length === 0}
            className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-indigo-700 disabled:opacity-50"
          >
            <Download className="h-4 w-4" />
            Export Student CSV
          </button>
          <button
            type="button"
            onClick={handleDownloadSubjectCSV}
            disabled={loading || subjectReports.length === 0}
            className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
          >
            <Download className="h-4 w-4" />
            Export Subject CSV
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3">
          <div className="lg:col-span-2 relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
            <input
              type="text"
              value={filters.search}
              onChange={(e) => setFilters((p) => ({ ...p, search: e.target.value }))}
              placeholder="Search student name or roll no..."
              className="w-full rounded-xl border border-slate-300 pl-9 pr-3 py-2 text-sm focus:border-indigo-600 focus:outline-none"
            />
          </div>

          <select
            value={filters.semester}
            onChange={(e) => setFilters((p) => ({ ...p, semester: e.target.value }))}
            className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-indigo-600 focus:outline-none"
          >
            <option value="all">All Semesters</option>
            {[1, 2, 3, 4, 5, 6, 7, 8].map((s) => (
              <option key={s} value={s}>
                Semester {s}
              </option>
            ))}
          </select>

          <select
            value={filters.subject}
            onChange={(e) => setFilters((p) => ({ ...p, subject: e.target.value }))}
            className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-indigo-600 focus:outline-none"
          >
            <option value="all">All Subjects</option>
            {subjects.map((sub) => (
              <option key={sub._id} value={sub._id}>
                {sub.subjectCode} — {sub.subjectName}
              </option>
            ))}
          </select>

          <input
            type="date"
            value={filters.startDate}
            onChange={(e) => setFilters((p) => ({ ...p, startDate: e.target.value }))}
            title="Start Date"
            className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-indigo-600 focus:outline-none"
          />

          <div className="flex gap-2">
            <input
              type="date"
              value={filters.endDate}
              onChange={(e) => setFilters((p) => ({ ...p, endDate: e.target.value }))}
              title="End Date"
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-indigo-600 focus:outline-none"
            />
            <button
              type="button"
              onClick={resetFilters}
              title="Reset Filters"
              className="rounded-xl border border-slate-200 px-3 py-2 text-slate-600 hover:bg-slate-50"
            >
              <RotateCcw className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>

      {loading ? (
        <LoadingSpinner message="Generating attendance reports..." />
      ) : (
        <>
          {/* Summary KPIs */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
              <p className="text-xs font-medium text-slate-500">Total Classes Logged</p>
              <p className="mt-1 text-2xl font-bold text-slate-900">{overall.totalRecords}</p>
            </div>
            <div className="rounded-2xl border border-emerald-200 bg-emerald-50/40 p-4 shadow-sm">
              <p className="text-xs font-medium text-emerald-700">Total Present Days</p>
              <p className="mt-1 text-2xl font-bold text-emerald-700">{overall.presentDays}</p>
            </div>
            <div className="rounded-2xl border border-rose-200 bg-rose-50/40 p-4 shadow-sm">
              <p className="text-xs font-medium text-rose-700">Total Absent Days</p>
              <p className="mt-1 text-2xl font-bold text-rose-700">{overall.absentDays}</p>
            </div>
            <div className="rounded-2xl border border-indigo-200 bg-indigo-50/40 p-4 shadow-sm">
              <p className="text-xs font-medium text-indigo-700">Average Attendance</p>
              <p className="mt-1 text-2xl font-bold text-indigo-700">
                {overall.attendancePercentage}%
              </p>
            </div>
          </div>

          {/* Distribution Charts */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="lg:col-span-2 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <h3 className="text-base font-semibold text-slate-900 mb-1">
                Subject-wise Attendance Comparison
              </h3>
              <p className="text-xs text-slate-500 mb-4">
                Percentage of classes attended per subject
              </p>
              {subjectReports.length > 0 ? (
                <div className="h-64 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart
                      data={subjectReports}
                      margin={{ top: 10, right: 10, left: -15, bottom: 5 }}
                    >
                      <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                      <XAxis dataKey="subjectCode" tick={{ fontSize: 11, fill: '#64748b' }} />
                      <YAxis domain={[0, 100]} unit="%" tick={{ fontSize: 11, fill: '#64748b' }} />
                      <Tooltip formatter={(v) => [`${v}%`, 'Attendance']} />
                      <Bar
                        dataKey="attendancePercentage"
                        name="Attendance %"
                        fill="#4f46e5"
                        radius={[6, 6, 0, 0]}
                      />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              ) : (
                <EmptyState
                  icon={BarChart3}
                  title="No subject metrics"
                  description="Add subjects and mark attendance to view comparison charts."
                />
              )}
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm flex flex-col">
              <h3 className="text-base font-semibold text-slate-900 mb-1">
                Attendance Distribution
              </h3>
              <p className="text-xs text-slate-500 mb-4">Present vs Absent ratio</p>
              {overall.totalRecords > 0 ? (
                <div className="h-64 w-full flex-1">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={pieData}
                        dataKey="value"
                        nameKey="name"
                        cx="50%"
                        cy="48%"
                        innerRadius={52}
                        outerRadius={80}
                        paddingAngle={4}
                      >
                        {pieData.map((entry, idx) => (
                          <Cell key={entry.name} fill={PIE_COLORS[idx]} />
                        ))}
                      </Pie>
                      <Tooltip />
                      <Legend wrapperStyle={{ fontSize: '12px' }} />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
              ) : (
                <EmptyState
                  icon={BarChart3}
                  title="No records"
                  description="No attendance records match the current filters."
                />
              )}
            </div>
          </div>

          {/* Report Tabs */}
          <div className="rounded-2xl border border-slate-200 bg-white shadow-sm overflow-hidden">
            <div className="flex flex-wrap items-center gap-2 border-b border-slate-200 bg-slate-50/70 px-5 py-3">
              <button
                type="button"
                onClick={() => setActiveTab('students')}
                className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold transition-colors ${
                  activeTab === 'students'
                    ? 'bg-indigo-600 text-white shadow-sm'
                    : 'text-slate-600 hover:bg-slate-200/70'
                }`}
              >
                <Users className="h-4 w-4" />
                Student-wise Summary ({studentReports.length})
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('subjects')}
                className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold transition-colors ${
                  activeTab === 'subjects'
                    ? 'bg-indigo-600 text-white shadow-sm'
                    : 'text-slate-600 hover:bg-slate-200/70'
                }`}
              >
                <BookOpen className="h-4 w-4" />
                Subject-wise Summary ({subjectReports.length})
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('history')}
                className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold transition-colors ${
                  activeTab === 'history'
                    ? 'bg-indigo-600 text-white shadow-sm'
                    : 'text-slate-600 hover:bg-slate-200/70'
                }`}
              >
                <History className="h-4 w-4" />
                Recent History ({history.length})
              </button>
            </div>

            {activeTab === 'students' && (
              <div className="overflow-x-auto">
                {studentReports.length === 0 ? (
                  <div className="p-8 text-center text-sm text-slate-500">
                    No students match the selected filters.
                  </div>
                ) : (
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold uppercase tracking-wider text-slate-500">
                        <th className="px-5 py-3.5">Roll Number</th>
                        <th className="px-5 py-3.5">Student Name</th>
                        <th className="px-5 py-3.5">Course / Sem</th>
                        <th className="px-5 py-3.5 text-center">Total Classes</th>
                        <th className="px-5 py-3.5 text-center">Present Days</th>
                        <th className="px-5 py-3.5 text-center">Absent Days</th>
                        <th className="px-5 py-3.5 text-right">Percentage</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 text-sm">
                      {studentReports.map((row) => (
                        <tr key={row.studentId} className="hover:bg-slate-50/70">
                          <td className="px-5 py-3.5 font-semibold text-indigo-700 whitespace-nowrap">
                            {row.rollNumber}
                          </td>
                          <td className="px-5 py-3.5 font-medium text-slate-900 whitespace-nowrap">
                            {row.name}
                          </td>
                          <td className="px-5 py-3.5 text-slate-600 whitespace-nowrap">
                            {row.course} · Sem {row.semester}
                          </td>
                          <td className="px-5 py-3.5 text-center font-medium text-slate-700">
                            {row.totalClasses}
                          </td>
                          <td className="px-5 py-3.5 text-center font-semibold text-emerald-700">
                            {row.presentDays}
                          </td>
                          <td className="px-5 py-3.5 text-center font-semibold text-rose-700">
                            {row.absentDays}
                          </td>
                          <td className="px-5 py-3.5 text-right whitespace-nowrap">
                            <span
                              className={`inline-flex rounded-full border px-2.5 py-0.5 text-xs font-bold ${getAttendanceBadgeClass(
                                row.attendancePercentage
                              )}`}
                            >
                              {row.attendancePercentage}%
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
              </div>
            )}

            {activeTab === 'subjects' && (
              <div className="overflow-x-auto">
                {subjectReports.length === 0 ? (
                  <div className="p-8 text-center text-sm text-slate-500">
                    No subjects found for the selected filters.
                  </div>
                ) : (
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold uppercase tracking-wider text-slate-500">
                        <th className="px-5 py-3.5">Subject Code</th>
                        <th className="px-5 py-3.5">Subject Name</th>
                        <th className="px-5 py-3.5">Teacher</th>
                        <th className="px-5 py-3.5 text-center">Total Records</th>
                        <th className="px-5 py-3.5 text-center">Present</th>
                        <th className="px-5 py-3.5 text-center">Absent</th>
                        <th className="px-5 py-3.5 text-right">Percentage</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 text-sm">
                      {subjectReports.map((row) => (
                        <tr key={row.subjectId} className="hover:bg-slate-50/70">
                          <td className="px-5 py-3.5 font-semibold text-indigo-700 whitespace-nowrap">
                            {row.subjectCode}
                          </td>
                          <td className="px-5 py-3.5 font-medium text-slate-900 whitespace-nowrap">
                            {row.subjectName}
                          </td>
                          <td className="px-5 py-3.5 text-slate-600 whitespace-nowrap">
                            {row.teacherName}
                          </td>
                          <td className="px-5 py-3.5 text-center font-medium text-slate-700">
                            {row.totalClasses}
                          </td>
                          <td className="px-5 py-3.5 text-center font-semibold text-emerald-700">
                            {row.presentDays}
                          </td>
                          <td className="px-5 py-3.5 text-center font-semibold text-rose-700">
                            {row.absentDays}
                          </td>
                          <td className="px-5 py-3.5 text-right whitespace-nowrap">
                            <span
                              className={`inline-flex rounded-full border px-2.5 py-0.5 text-xs font-bold ${getAttendanceBadgeClass(
                                row.attendancePercentage
                              )}`}
                            >
                              {row.attendancePercentage}%
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
              </div>
            )}

            {activeTab === 'history' && (
              <div className="overflow-x-auto">
                {history.length === 0 ? (
                  <div className="p-8 text-center text-sm text-slate-500">
                    No attendance history matches your filters.
                  </div>
                ) : (
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold uppercase tracking-wider text-slate-500">
                        <th className="px-5 py-3.5">Date</th>
                        <th className="px-5 py-3.5">Student</th>
                        <th className="px-5 py-3.5">Subject</th>
                        <th className="px-5 py-3.5 text-right">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 text-sm">
                      {history.map((rec) => (
                        <tr key={rec._id} className="hover:bg-slate-50/70">
                          <td className="px-5 py-3.5 whitespace-nowrap">
                            {formatDisplayDate(rec.date)}
                          </td>
                          <td className="px-5 py-3.5 whitespace-nowrap">
                            <span className="font-semibold text-indigo-700">
                              {rec.student?.rollNumber}
                            </span>{' '}
                            — {rec.student?.name}
                          </td>
                          <td className="px-5 py-3.5 whitespace-nowrap">
                            {rec.subject?.subjectCode} — {rec.subject?.subjectName}
                          </td>
                          <td className="px-5 py-3.5 text-right whitespace-nowrap">
                            <span
                              className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                                rec.status === 'Present'
                                  ? 'bg-emerald-50 text-emerald-700'
                                  : 'bg-rose-50 text-rose-700'
                              }`}
                            >
                              {rec.status}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
};

export default ReportsPage;
