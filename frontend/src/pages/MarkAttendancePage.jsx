import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2,
  XCircle,
  ClipboardCheck,
  Search,
  AlertCircle,
  Loader2,
  Users,
  BookOpen,
} from 'lucide-react';
import LoadingSpinner from '../components/LoadingSpinner';
import EmptyState from '../components/EmptyState';
import { studentService } from '../services/studentService';
import { subjectService } from '../services/subjectService';
import { attendanceService } from '../services/attendanceService';
import { extractErrorMessage } from '../services/api';
import { useToast } from '../hooks/useToast';
import { getTodayDateInput } from '../utils/formatters';

const MarkAttendancePage = () => {
  const [subjects, setSubjects] = useState([]);
  const [students, setStudents] = useState([]);
  const [selectedSubject, setSelectedSubject] = useState('');
  const [selectedDate, setSelectedDate] = useState(getTodayDateInput);
  const [semesterFilter, setSemesterFilter] = useState('all');
  const [searchTerm, setSearchTerm] = useState('');

  // Map studentId -> 'Present' | 'Absent'
  const [attendanceMap, setAttendanceMap] = useState({});
  // Map studentId -> existing status if already recorded in DB
  const [alreadyMarkedMap, setAlreadyMarkedMap] = useState({});

  const [initialLoading, setInitialLoading] = useState(true);
  const [checkingExisting, setCheckingExisting] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const { success, error } = useToast();

  useEffect(() => {
    const loadInitialData = async () => {
      try {
        setInitialLoading(true);
        const [subRes, stuRes] = await Promise.all([
          subjectService.getAll(),
          studentService.getAll(),
        ]);
        const subjectList = subRes.data || [];
        const studentList = stuRes.data || [];
        setSubjects(subjectList);
        setStudents(studentList);

        if (subjectList.length > 0) {
          setSelectedSubject(subjectList[0]._id);
        }

        const defaultMap = {};
        for (const s of studentList) {
          defaultMap[s._id] = 'Present';
        }
        setAttendanceMap(defaultMap);
      } catch (err) {
        error(extractErrorMessage(err, 'Failed to load students or subjects.'));
      } finally {
        setInitialLoading(false);
      }
    };

    loadInitialData();
  }, [error]);

  const checkExistingRecords = useCallback(async () => {
    if (!selectedSubject || !selectedDate) {
      setAlreadyMarkedMap({});
      return;
    }
    try {
      setCheckingExisting(true);
      const res = await attendanceService.getRecords({
        subject: selectedSubject,
        date: selectedDate,
      });
      const existing = {};
      for (const rec of res.data || []) {
        if (rec.student?._id) {
          existing[rec.student._id] = rec.status;
        }
      }
      setAlreadyMarkedMap(existing);
    } catch {
      setAlreadyMarkedMap({});
    } finally {
      setCheckingExisting(false);
    }
  }, [selectedSubject, selectedDate]);

  useEffect(() => {
    checkExistingRecords();
  }, [checkExistingRecords]);

  const filteredStudents = useMemo(() => {
    return students.filter((student) => {
      if (semesterFilter !== 'all' && String(student.semester) !== String(semesterFilter)) {
        return false;
      }
      if (searchTerm.trim()) {
        const term = searchTerm.trim().toLowerCase();
        return (
          student.name.toLowerCase().includes(term) ||
          student.rollNumber.toLowerCase().includes(term)
        );
      }
      return true;
    });
  }, [students, semesterFilter, searchTerm]);

  const unmarkedFilteredStudents = useMemo(
    () => filteredStudents.filter((s) => !alreadyMarkedMap[s._id]),
    [filteredStudents, alreadyMarkedMap]
  );

  const setStudentStatus = (studentId, status) => {
    setAttendanceMap((prev) => ({ ...prev, [studentId]: status }));
  };

  const markAllFiltered = (status) => {
    setAttendanceMap((prev) => {
      const next = { ...prev };
      for (const s of unmarkedFilteredStudents) {
        next[s._id] = status;
      }
      return next;
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!selectedSubject) {
      error('Please select a subject.');
      return;
    }
    if (!selectedDate) {
      error('Please select an attendance date.');
      return;
    }
    if (unmarkedFilteredStudents.length === 0) {
      error('Attendance has already been marked for all displayed students on this date.');
      return;
    }

    const records = unmarkedFilteredStudents.map((s) => ({
      studentId: s._id,
      status: attendanceMap[s._id] || 'Present',
    }));

    try {
      setSubmitting(true);
      const res = await attendanceService.mark({
        subjectId: selectedSubject,
        date: selectedDate,
        records,
      });
      success(res.message || 'Attendance submitted successfully.');
      await checkExistingRecords();
    } catch (err) {
      error(extractErrorMessage(err, 'Failed to submit attendance.'));
    } finally {
      setSubmitting(false);
    }
  };

  if (initialLoading) {
    return <LoadingSpinner message="Loading attendance sheet..." />;
  }

  const presentSelectedCount = unmarkedFilteredStudents.filter(
    (s) => (attendanceMap[s._id] || 'Present') === 'Present'
  ).length;
  const absentSelectedCount = unmarkedFilteredStudents.length - presentSelectedCount;

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-bold text-slate-900">Mark Daily Attendance</h2>
        <p className="text-sm text-slate-500">
          Select a subject and date, mark Present or Absent for each student, and submit
        </p>
      </div>

      {subjects.length === 0 || students.length === 0 ? (
        <EmptyState
          icon={subjects.length === 0 ? BookOpen : Users}
          title={
            subjects.length === 0 ? 'No subjects available' : 'No registered students found'
          }
          description="Ensure at least one subject and one student are registered before marking attendance."
        />
      ) : (
        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Subject & Date Selector Card */}
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="lg:col-span-2">
                <label className="block text-sm font-medium text-slate-700 mb-1.5">
                  1. Select Subject
                </label>
                <select
                  value={selectedSubject}
                  onChange={(e) => setSelectedSubject(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-indigo-600 focus:outline-none focus:ring-2 focus:ring-indigo-600/20"
                >
                  {subjects.map((sub) => (
                    <option key={sub._id} value={sub._id}>
                      {sub.subjectCode} — {sub.subjectName} ({sub.teacherName})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1.5">
                  2. Attendance Date
                </label>
                <input
                  type="date"
                  value={selectedDate}
                  onChange={(e) => setSelectedDate(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-indigo-600 focus:outline-none focus:ring-2 focus:ring-indigo-600/20"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1.5">
                  Filter Semester
                </label>
                <select
                  value={semesterFilter}
                  onChange={(e) => setSemesterFilter(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-indigo-600 focus:outline-none focus:ring-2 focus:ring-indigo-600/20"
                >
                  <option value="all">All Semesters</option>
                  {[1, 2, 3, 4, 5, 6, 7, 8].map((sem) => (
                    <option key={sem} value={sem}>
                      Semester {sem}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {Object.keys(alreadyMarkedMap).length > 0 && (
              <div className="mt-4 flex items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
                <AlertCircle className="h-4 w-4 shrink-0 mt-0.5 text-amber-600" />
                <span>
                  Attendance is already recorded for{' '}
                  <strong>{Object.keys(alreadyMarkedMap).length}</strong> student(s) in this subject
                  on <strong>{selectedDate}</strong>. Duplicate submissions are locked below.
                </span>
              </div>
            )}
          </div>

          {/* Student List & Controls */}
          <div className="rounded-2xl border border-slate-200 bg-white shadow-sm overflow-hidden">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 border-b border-slate-200 px-5 py-4 bg-slate-50/70">
              <div className="relative flex-1 max-w-sm">
                <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                <input
                  type="text"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  placeholder="Search student name or roll no..."
                  className="w-full rounded-xl border border-slate-300 bg-white pl-9 pr-3 py-1.5 text-sm focus:border-indigo-600 focus:outline-none"
                />
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => markAllFiltered('Present')}
                  disabled={unmarkedFilteredStudents.length === 0}
                  className="rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-700 hover:bg-emerald-100 disabled:opacity-50"
                >
                  Mark All Present
                </button>
                <button
                  type="button"
                  onClick={() => markAllFiltered('Absent')}
                  disabled={unmarkedFilteredStudents.length === 0}
                  className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-100 disabled:opacity-50"
                >
                  Mark All Absent
                </button>
              </div>
            </div>

            {checkingExisting ? (
              <LoadingSpinner message="Checking existing attendance records..." />
            ) : filteredStudents.length === 0 ? (
              <div className="p-8 text-center text-sm text-slate-500">
                No students match your current search or semester filter.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold uppercase tracking-wider text-slate-500">
                      <th className="px-5 py-3">Roll Number</th>
                      <th className="px-5 py-3">Student Name</th>
                      <th className="px-5 py-3">Course / Sem</th>
                      <th className="px-5 py-3 text-right">Attendance Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-sm">
                    {filteredStudents.map((student) => {
                      const existingStatus = alreadyMarkedMap[student._id];
                      const currentStatus = attendanceMap[student._id] || 'Present';

                      return (
                        <tr key={student._id} className="hover:bg-slate-50/60">
                          <td className="px-5 py-3.5 font-semibold text-indigo-700 whitespace-nowrap">
                            {student.rollNumber}
                          </td>
                          <td className="px-5 py-3.5 font-medium text-slate-900 whitespace-nowrap">
                            {student.name}
                          </td>
                          <td className="px-5 py-3.5 text-slate-600 whitespace-nowrap">
                            {student.course} · Sem {student.semester}
                          </td>
                          <td className="px-5 py-3.5 whitespace-nowrap text-right">
                            {existingStatus ? (
                              <span
                                className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold border ${
                                  existingStatus === 'Present'
                                    ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                    : 'bg-rose-50 text-rose-700 border-rose-200'
                                }`}
                              >
                                {existingStatus === 'Present' ? (
                                  <CheckCircle2 className="h-3.5 w-3.5" />
                                ) : (
                                  <XCircle className="h-3.5 w-3.5" />
                                )}
                                Already Marked: {existingStatus}
                              </span>
                            ) : (
                              <div className="inline-flex rounded-xl border border-slate-200 bg-slate-100 p-1 gap-1">
                                <button
                                  type="button"
                                  onClick={() => setStudentStatus(student._id, 'Present')}
                                  className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1 text-xs font-semibold transition-all ${
                                    currentStatus === 'Present'
                                      ? 'bg-emerald-600 text-white shadow-sm'
                                      : 'text-slate-600 hover:text-slate-900'
                                  }`}
                                >
                                  <CheckCircle2 className="h-3.5 w-3.5" />
                                  Present
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setStudentStatus(student._id, 'Absent')}
                                  className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1 text-xs font-semibold transition-all ${
                                    currentStatus === 'Absent'
                                      ? 'bg-rose-600 text-white shadow-sm'
                                      : 'text-slate-600 hover:text-slate-900'
                                  }`}
                                >
                                  <XCircle className="h-3.5 w-3.5" />
                                  Absent
                                </button>
                              </div>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}

            {/* Footer Submit Bar */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-t border-slate-200 bg-slate-50 px-5 py-4">
              <div className="flex flex-wrap items-center gap-4 text-xs font-medium text-slate-600">
                <span>
                  Pending to submit: <strong className="text-slate-900">{unmarkedFilteredStudents.length}</strong>
                </span>
                <span className="text-emerald-700">
                  Present: <strong>{presentSelectedCount}</strong>
                </span>
                <span className="text-rose-700">
                  Absent: <strong>{absentSelectedCount}</strong>
                </span>
              </div>

              <button
                type="submit"
                disabled={submitting || unmarkedFilteredStudents.length === 0}
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-600 px-6 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-indigo-700 transition-colors disabled:opacity-50"
              >
                {submitting ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Submitting Attendance...
                  </>
                ) : (
                  <>
                    <ClipboardCheck className="h-4 w-4" />
                    Submit Attendance
                  </>
                )}
              </button>
            </div>
          </div>
        </form>
      )}
    </div>
  );
};

export default MarkAttendancePage;
