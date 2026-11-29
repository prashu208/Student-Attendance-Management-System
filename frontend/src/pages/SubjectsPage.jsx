import { useCallback, useEffect, useState } from 'react';
import { Plus, Search, Pencil, Trash2, BookOpen, UserCheck, Loader2 } from 'lucide-react';
import Modal from '../components/Modal';
import ConfirmDialog from '../components/ConfirmDialog';
import LoadingSpinner from '../components/LoadingSpinner';
import EmptyState from '../components/EmptyState';
import { subjectService } from '../services/subjectService';
import { extractErrorMessage } from '../services/api';
import { useToast } from '../hooks/useToast';

const initialFormState = {
  subjectName: '',
  subjectCode: '',
  teacherName: '',
};

const SubjectsPage = () => {
  const [subjects, setSubjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');

  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingSubject, setEditingSubject] = useState(null);
  const [formData, setFormData] = useState(initialFormState);
  const [submitting, setSubmitting] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const { success, error } = useToast();

  const fetchSubjects = useCallback(async () => {
    try {
      setLoading(true);
      const params = {};
      if (searchTerm.trim()) params.search = searchTerm.trim();
      const res = await subjectService.getAll(params);
      setSubjects(res.data || []);
    } catch (err) {
      error(extractErrorMessage(err, 'Failed to fetch subjects.'));
    } finally {
      setLoading(false);
    }
  }, [searchTerm, error]);

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchSubjects();
    }, 200);
    return () => clearTimeout(timer);
  }, [fetchSubjects]);

  const openAddModal = () => {
    setEditingSubject(null);
    setFormData(initialFormState);
    setIsFormOpen(true);
  };

  const openEditModal = (subject) => {
    setEditingSubject(subject);
    setFormData({
      subjectName: subject.subjectName,
      subjectCode: subject.subjectCode,
      teacherName: subject.teacherName,
    });
    setIsFormOpen(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const payload = {
      subjectName: formData.subjectName.trim(),
      subjectCode: formData.subjectCode.trim().toUpperCase(),
      teacherName: formData.teacherName.trim(),
    };

    if (!payload.subjectName || !payload.subjectCode || !payload.teacherName) {
      error('Please complete all subject fields.');
      return;
    }

    try {
      setSubmitting(true);
      if (editingSubject) {
        await subjectService.update(editingSubject._id, payload);
        success('Subject updated successfully.');
      } else {
        await subjectService.create(payload);
        success('Subject added successfully.');
      }
      setIsFormOpen(false);
      fetchSubjects();
    } catch (err) {
      error(extractErrorMessage(err, 'Failed to save subject.'));
    } finally {
      setSubmitting(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    try {
      setDeleting(true);
      await subjectService.remove(deleteTarget._id);
      success(`Deleted subject ${deleteTarget.subjectCode} successfully.`);
      setDeleteTarget(null);
      fetchSubjects();
    } catch (err) {
      error(extractErrorMessage(err, 'Failed to delete subject.'));
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-900">Subjects & Faculty</h2>
          <p className="text-sm text-slate-500">
            Manage Bennett University subjects, course codes, and assigned instructors
          </p>
        </div>
        <button
          type="button"
          onClick={openAddModal}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-indigo-700 transition-colors"
        >
          <Plus className="h-4 w-4" />
          Add Subject
        </button>
      </div>

      {/* Search */}
      <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
        <div className="relative max-w-xl">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Search by subject name, code, or teacher name..."
            className="w-full rounded-xl border border-slate-300 bg-white pl-10 pr-4 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-600 focus:outline-none focus:ring-2 focus:ring-indigo-600/20"
          />
        </div>
      </div>

      {/* Subject Cards / Table */}
      {loading ? (
        <LoadingSpinner message="Loading subjects..." />
      ) : subjects.length === 0 ? (
        <EmptyState
          icon={BookOpen}
          title="No subjects found"
          description={
            searchTerm
              ? 'No subjects match your search query.'
              : 'Add your first subject to start marking attendance.'
          }
          action={
            !searchTerm && (
              <button
                type="button"
                onClick={openAddModal}
                className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700"
              >
                <Plus className="h-4 w-4" />
                Add Subject
              </button>
            )
          }
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {subjects.map((subject) => (
            <div
              key={subject._id}
              className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm hover:shadow-md transition-shadow flex flex-col justify-between"
            >
              <div>
                <div className="flex items-start justify-between gap-3">
                  <span className="inline-flex items-center rounded-lg bg-indigo-50 px-2.5 py-1 text-xs font-bold tracking-wide text-indigo-700 border border-indigo-100">
                    {subject.subjectCode}
                  </span>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => openEditModal(subject)}
                      className="rounded-lg p-1.5 text-slate-400 hover:bg-amber-50 hover:text-amber-700 transition-colors"
                      title="Edit Subject"
                    >
                      <Pencil className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleteTarget(subject)}
                      className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-700 transition-colors"
                      title="Delete Subject"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
                <h3 className="mt-3 text-base font-bold text-slate-900">{subject.subjectName}</h3>
              </div>

              <div className="mt-4 pt-3 border-t border-slate-100 flex items-center gap-2 text-sm text-slate-600">
                <UserCheck className="h-4 w-4 text-slate-400 shrink-0" />
                <span className="truncate">{subject.teacherName}</span>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Add / Edit Subject Modal */}
      <Modal
        isOpen={isFormOpen}
        onClose={() => setIsFormOpen(false)}
        title={editingSubject ? 'Edit Subject' : 'Add New Subject'}
        subtitle="Provide subject code, title, and assigned faculty member"
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Subject Code</label>
            <input
              type="text"
              required
              value={formData.subjectCode}
              onChange={(e) => setFormData((p) => ({ ...p, subjectCode: e.target.value }))}
              placeholder="e.g. CS501"
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm uppercase focus:border-indigo-600 focus:outline-none focus:ring-2 focus:ring-indigo-600/20"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Subject Name</label>
            <input
              type="text"
              required
              value={formData.subjectName}
              onChange={(e) => setFormData((p) => ({ ...p, subjectName: e.target.value }))}
              placeholder="e.g. Database Management Systems"
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm focus:border-indigo-600 focus:outline-none focus:ring-2 focus:ring-indigo-600/20"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Teacher Name</label>
            <input
              type="text"
              required
              value={formData.teacherName}
              onChange={(e) => setFormData((p) => ({ ...p, teacherName: e.target.value }))}
              placeholder="e.g. Prof. Rajesh Kulkarni"
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm focus:border-indigo-600 focus:outline-none focus:ring-2 focus:ring-indigo-600/20"
            />
          </div>

          <div className="pt-2 flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={() => setIsFormOpen(false)}
              className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-2 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-60"
            >
              {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
              {editingSubject ? 'Save Changes' : 'Add Subject'}
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleConfirmDelete}
        loading={deleting}
        title="Delete Subject"
        message={
          deleteTarget
            ? `Are you sure you want to delete ${deleteTarget.subjectCode} (${deleteTarget.subjectName})? All attendance records for this subject will also be deleted.`
            : ''
        }
      />
    </div>
  );
};

export default SubjectsPage;
