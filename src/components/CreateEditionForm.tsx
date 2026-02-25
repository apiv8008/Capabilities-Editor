'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { createEdition } from '@/lib/actions/editions';

export function CreateEditionForm() {
  const router = useRouter();
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim()) return;

    setSubmitting(true);
    setError(null);

    try {
      const edition = await createEdition(name.trim(), description.trim() || undefined);
      router.push(`/editions/${edition.id}`);
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create edition');
      setSubmitting(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div>
        <label htmlFor="edition-name" className="label">
          Edition Name
        </label>
        <input
          id="edition-name"
          type="text"
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="e.g., Q1 2026 Capabilities"
          className="input"
          required
          disabled={submitting}
        />
      </div>

      <div>
        <label htmlFor="edition-description" className="label">
          Description <span className="text-stone-400 font-normal">(optional)</span>
        </label>
        <textarea
          id="edition-description"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="Brief description of this edition..."
          className="input min-h-[80px] resize-y"
          disabled={submitting}
        />
      </div>

      {error && (
        <div className="text-sm text-red-600 bg-red-50 border border-red-200 rounded-lg px-3 py-2">
          {error}
        </div>
      )}

      <button
        type="submit"
        disabled={submitting || !name.trim()}
        className="btn-primary"
      >
        {submitting ? 'Creating...' : 'Create Edition'}
      </button>
    </form>
  );
}
