'use client';

import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { EDITION_STATUS_COLORS, EDITION_STATUS_LABELS } from '@/lib/constants';
import type { EditionStatus } from '@/lib/constants';

interface Edition {
  id: string;
  name: string;
  status: string;
  _count: { departments: number };
}

export function EditionSwitcher({ currentEditionId }: { currentEditionId?: string }) {
  const router = useRouter();
  const [editions, setEditions] = useState<Edition[]>([]);
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    fetch('/api/editions')
      .then((res) => res.json())
      .then((data: Edition[]) => {
        setEditions(data);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, []);

  // Close dropdown on outside click
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    }
    if (open) {
      document.addEventListener('mousedown', handleClickOutside);
      return () => document.removeEventListener('mousedown', handleClickOutside);
    }
  }, [open]);

  const currentEdition = editions.find((e) => e.id === currentEditionId);
  const displayName = currentEdition ? currentEdition.name : 'Select Edition';

  function handleSelect(editionId: string) {
    setOpen(false);
    router.push(`/editions/${editionId}`);
  }

  if (loading) {
    return (
      <div className="text-xs text-stone-400 py-1">Loading editions...</div>
    );
  }

  if (editions.length === 0) {
    return (
      <div className="text-xs text-stone-400 py-1">No editions yet</div>
    );
  }

  return (
    <div className="relative" ref={dropdownRef}>
      <button
        onClick={() => setOpen(!open)}
        className="w-full flex items-center justify-between px-2.5 py-1.5 text-sm font-medium text-stone-700 bg-stone-50 rounded-lg hover:bg-stone-100 transition-colors border border-stone-200"
      >
        <span className="truncate">{displayName}</span>
        <ChevronIcon className="w-4 h-4 text-stone-400 shrink-0 ml-1" />
      </button>

      {open && (
        <div className="absolute left-0 right-0 top-full mt-1 bg-white border border-stone-200 rounded-lg shadow-lg z-50 max-h-64 overflow-y-auto">
          {editions.map((edition) => {
            const isActive = edition.id === currentEditionId;
            const status = edition.status as EditionStatus;
            return (
              <button
                key={edition.id}
                onClick={() => handleSelect(edition.id)}
                className={`w-full text-left px-3 py-2 text-sm hover:bg-stone-50 transition-colors flex items-center justify-between gap-2 ${
                  isActive ? 'bg-brand-50 font-medium text-brand-700' : 'text-stone-700'
                }`}
              >
                <div className="min-w-0">
                  <div className="truncate">{edition.name}</div>
                  <div className="text-xs text-stone-400 mt-0.5">
                    {edition._count.departments} dept{edition._count.departments !== 1 ? 's' : ''}
                  </div>
                </div>
                <span className={`badge text-xs shrink-0 ${EDITION_STATUS_COLORS[status]}`}>
                  {EDITION_STATUS_LABELS[status]}
                </span>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}

function ChevronIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" d="m19.5 8.25-7.5 7.5-7.5-7.5" />
    </svg>
  );
}
