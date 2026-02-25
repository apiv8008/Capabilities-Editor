'use client';

import { useState, useEffect } from 'react';
import { createProject } from '@/lib/actions/projects';

interface Department {
  id: string;
  name: string;
  edition: { id: string; name: string };
}

export default function NewProjectPage() {
  const [title, setTitle] = useState('');
  const [departmentId, setDepartmentId] = useState('');
  const [departments, setDepartments] = useState<Department[]>([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    async function loadDepartments() {
      try {
        const res = await fetch('/api/departments');
        if (res.ok) {
          const data = await res.json();
          setDepartments(data);
          if (data.length === 1) {
            setDepartmentId(data[0].id);
          }
        }
      } catch {
        setError('Failed to load departments');
      } finally {
        setLoading(false);
      }
    }
    loadDepartments();
  }, []);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!departmentId || !title.trim()) return;

    setSubmitting(true);
    setError('');
    try {
      await createProject(departmentId, title.trim());
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to create project');
      setSubmitting(false);
    }
  }

  return (
    <div className="p-8 max-w-2xl mx-auto">
      <h1 className="text-3xl font-semibold tracking-tight text-stone-900 mb-6">Create New Project</h1>

      <form onSubmit={handleSubmit}>
        <div className="card p-6 space-y-5">
          <div>
            <label className="label">Title</label>
            <input
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="input"
              placeholder="e.g., New Deployment Pipeline for Platform Services"
              autoFocus
              required
            />
          </div>

          <div>
            <label className="label">Department</label>
            {loading ? (
              <p className="text-sm text-stone-400">Loading departments...</p>
            ) : departments.length === 0 ? (
              <p className="text-sm text-stone-400">No departments available. An editor must create departments first.</p>
            ) : (
              <select
                value={departmentId}
                onChange={(e) => setDepartmentId(e.target.value)}
                className="input"
                required
              >
                <option value="">Select a department...</option>
                {departments.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.name} ({d.edition.name})
                  </option>
                ))}
              </select>
            )}
            <p className="text-xs text-stone-400 mt-1">
              The project will be created in the selected department with default sections
            </p>
          </div>

          {error && (
            <p className="text-sm text-red-600">{error}</p>
          )}

          <button
            type="submit"
            disabled={submitting || !departmentId || !title.trim()}
            className="btn-primary w-full"
          >
            {submitting ? 'Creating...' : 'Create Project'}
          </button>
        </div>
      </form>
    </div>
  );
}
