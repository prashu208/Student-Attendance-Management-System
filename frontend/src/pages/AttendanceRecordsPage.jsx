import { useCallback, useEffect, useState } from 'react';
import {
  History,
  CheckCircle2,
  XCircle,
  Trash2,
  Filter,
  RotateCcw,
} from 'lucide-react';
import LoadingSpinner from '../components/LoadingSpinner';
import EmptyState from '../components/EmptyState';
import ConfirmDialog from '../components/ConfirmDialog';
import { attendanceService } from '../services/attendanceService';
import { studentService } from '../services/studentService';
import { subjectService } from '../services/subjectService';
import { extractErrorMessage } from '../services/api';
import { useToast } from '../hooks/useToast';
import { formatDisplayDate } from '../utils/formatters';

const AttendanceRecordsPage = () => {
  const [records, setRecords] = useState([]);
  const [summary, setSummary] = useState({
    totalRecords: 0,
    presentDays: 0,
    absentDays: 0,
    attendancePercentage: 0,
  });
  const [students, setStudents] = useState([]);
  const [subjects, setSubjects] = useState([]);

  const [filters, setFilters] = useState({
    date: '',
    subject: 'all',
    student: 'all',
    status: 'all',
  });

  const [loading, setLoading] = useState(true);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const { success, error } = useToast();

  useEffect(() => {
    const loadDropdowns = async () => {
      try {
        const [stuRes, subRes] = await Promise.all([
          studentService.getAll(),
          subjectService.getAll(),
        ]);
        setStudents(stuRes.data || []);
        setSubjects(subRes.data || []);
      } catch {
        // Handled by main fetch if needed
      }
    };
    loadDropdowns();
  }, []);

  const fetchRecords = useCallback(async () => {
    try {
      setLoading(true);
      const params = {};
      if (filters.date) params.date = filters.date;
      if (filters.subject !== 'all') params.subject = filters.subject;
      if (filters.student !== 'all') params.student = filters.student;
      if (filters.status !== 'all') params.status = filters.status;

      const res = await attendanceService.getRecords(params);
      setRecords(res.data || []);
      if (res.summary) setSummary(res.summary);
    } catch (err) {
      error(extractErrorMessage(err, 'Failed to fetch attendance records.'));
    } finally {
      setLoading(false);
    }
  }, [filters, error]);

  useEffect(() => {
    fetchRecords();
  }, [fetchRecords]);

  const resetFilters = () => {
    setFilters({ date: '', subject: 'all', student: 'all', status: 'all' });
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    try {
      setDeleting(true);
      await attendanceService.remove(deleteTarget._id);
      success('Attendance record deleted.');
      setDeleteTarget(null);
      fetchRecords();
    } catch (err) {
      error(extractErrorMessage(err, 'Failed to delete attendance record.'));
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-900">Attendance Records</h2>
          <p className="text-sm text-slate-500">
            Browse and filter historical attendance entries by date, subject, or student
          </p>
        </div>
        <button
          type="button"
          onClick={resetFilters}
          className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
        >
          <RotateCcw className="h-4 w-4" />
          Reset Filters
        </button>
      </div>

      {/* Filters */}
      <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
        <div className="mb-3 flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-slate-500">
          <Filter className="h-3.5 w-3.5" />
          Filter Attendance History
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">Date</label>
            <input
              type="date"
              value={filters.date}
              onChange={(e) => setFilters((p) => ({ ...p, date: e.target.value }))}
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-indigo-600 focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">Subject</label>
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
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">Student</label>
            <select
              value={filters.student}
              onChange={(e) => setFilters((p) => ({ ...p, student: e.target.value }))}
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-indigo-600 focus:outline-none"
            >
              <option value="all">All Students</option>
              {students.map((stu) => (
                <option key={stu._id} value={stu._id}>
                  {stu.rollNumber} — {stu.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">Status</label>
            <select
              value={filters.status}
              onChange={(e) => setFilters((p) => ({ ...p, status: e.target.value }))}
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-indigo-600 focus:outline-none"
            >
              <option value="all">All Statuses</option>
              <option value="Present">Present</option>
              <option value="Absent">Absent</option>
            </select>
          </div>
        </div>
      </div>

      {/* Filtered Summary Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className="rounded-xl border border-slate-200 bg-white px-4 py-3">
          <p className="text-xs text-slate-500">Matching Records</p>
          <p className="text-xl font-bold text-slate-900">{summary.totalRecords}</p>
        </div>
        <div className="rounded-xl border border-emerald-200 bg-emerald-50/50 px-4 py-3">
          <p className="text-xs text-emerald-700">Present</p>
          <p className="text-xl font-bold text-emerald-700">{summary.presentDays}</p>
        </div>
        <div className="rounded-xl border border-rose-200 bg-rose-50/50 px-4 py-3">
          <p className="text-xs text-rose-700">Absent</p>
          <p className="text-xl font-bold text-rose-700">{summary.absentDays}</p>
        </div>
        <div className="rounded-xl border border-indigo-200 bg-indigo-50/50 px-4 py-3">
          <p className="text-xs text-indigo-700">Attendance Rate</p>
          <p className="text-xl font-bold text-indigo-700">{summary.attendancePercentage}%</p>
        </div>
      </div>

      {/* Records Table */}
      <div className="rounded-2xl border border-slate-200 bg-white shadow-sm overflow-hidden">
        {loading ? (
          <LoadingSpinner message="Loading attendance records..." />
        ) : records.length === 0 ? (
          <div className="p-6">
            <EmptyState
              icon={History}
              title="No attendance records found"
              description="Try clearing filters or mark attendance for a subject first."
            />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/80 text-xs font-semibold uppercase tracking-wider text-slate-500">
                  <th className="px-5 py-3.5">Date</th>
                  <th className="px-5 py-3.5">Roll Number</th>
                  <th className="px-5 py-3.5">Student Name</th>
                  <th className="px-5 py-3.5">Subject</th>
                  <th className="px-5 py-3.5">Teacher</th>
                  <th className="px-5 py-3.5">Status</th>
                  <th className="px-5 py-3.5 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {records.map((rec) => (
                  <tr key={rec._id} className="hover:bg-slate-50/70">
                    <td className="px-5 py-3.5 font-medium text-slate-900 whitespace-nowrap">
                      {formatDisplayDate(rec.date)}
                    </td>
                    <td className="px-5 py-3.5 font-semibold text-indigo-700 whitespace-nowrap">
                      {rec.student?.rollNumber}
                    </td>
                    <td className="px-5 py-3.5 text-slate-900 whitespace-nowrap">
                      {rec.student?.name}
                    </td>
                    <td className="px-5 py-3.5 text-slate-700 whitespace-nowrap">
                      <span className="font-semibold text-slate-900">{rec.subject?.subjectCode}</span>{' '}
                      — {rec.subject?.subjectName}
                    </td>
                    <td className="px-5 py-3.5 text-slate-600 whitespace-nowrap">
                      {rec.subject?.teacherName}
                    </td>
                    <td className="px-5 py-3.5 whitespace-nowrap">
                      <span
                        className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold ${
                          rec.status === 'Present'
                            ? 'bg-emerald-50 text-emerald-700'
                            : 'bg-rose-50 text-rose-700'
                        }`}
                      >
                        {rec.status === 'Present' ? (
                          <CheckCircle2 className="h-3.5 w-3.5" />
                        ) : (
                          <XCircle className="h-3.5 w-3.5" />
                        )}
                        {rec.status}
                      </span>
                    </td>
                    <td className="px-5 py-3.5 text-right whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => setDeleteTarget(rec)}
                        className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-700 transition-colors"
                        title="Delete record"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <ConfirmDialog
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleConfirmDelete}
        loading={deleting}
        title="Delete Attendance Record"
        message={
          deleteTarget
            ? `Delete the ${deleteTarget.status} record for ${deleteTarget.student?.name} in ${deleteTarget.subject?.subjectCode} on ${formatDisplayDate(deleteTarget.date)}?`
            : ''
        }
      />
    </div>
  );
};

export default AttendanceRecordsPage;
