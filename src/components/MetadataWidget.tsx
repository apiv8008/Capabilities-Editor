'use client';

import { useState } from 'react';
import { updateProject } from '@/lib/actions/projects';

interface MetadataWidgetProps {
  projectId: string;
  targetPublishDate: string;
  ownerName: string;
  departmentName: string;
  editionName: string;
  canEdit: boolean;
}

export function MetadataWidget({
  projectId,
  targetPublishDate,
  ownerName,
  departmentName,
  editionName,
  canEdit,
}: MetadataWidgetProps) {
  const [localDate, setLocalDate] = useState(targetPublishDate);

  async function handleDateChange(val: string) {
    setLocalDate(val);
    await updateProject(projectId, { targetPublishDate: val || null });
  }

  return (
    <div className="card p-4">
      <h3 className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-3">
        Metadata
      </h3>

      <div className="space-y-3">
        <div>
          <label className="text-xs text-gray-500 block mb-1">Owner</label>
          <p className="text-xs font-medium text-gray-900">{ownerName}</p>
        </div>

        <div>
          <label className="text-xs text-gray-500 block mb-1">Edition</label>
          <p className="text-xs font-medium text-gray-900">{editionName}</p>
        </div>

        <div>
          <label className="text-xs text-gray-500 block mb-1">Department</label>
          <p className="text-xs font-medium text-gray-900">{departmentName}</p>
        </div>

        <div>
          <label className="text-xs text-gray-500 block mb-1">Target Publish Date</label>
          {canEdit ? (
            <input
              type="date"
              value={localDate}
              onChange={(e) => handleDateChange(e.target.value)}
              className="input text-xs py-1.5"
            />
          ) : (
            <p className="text-xs font-medium text-gray-900">
              {targetPublishDate || 'Not set'}
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
