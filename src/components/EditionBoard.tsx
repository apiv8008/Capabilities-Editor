import type { DepartmentWithProjects } from '@/app/(app)/editions/[id]/page';
import { DepartmentColumn } from './DepartmentColumn';

interface EditionBoardProps {
  departments: DepartmentWithProjects[];
}

export function EditionBoard({ departments }: EditionBoardProps) {
  return (
    <div className="flex gap-4 overflow-x-auto pb-4 h-full">
      {departments.map((dept) => (
        <DepartmentColumn key={dept.id} department={dept} />
      ))}
    </div>
  );
}
