import Link from 'next/link';
import { prisma } from '@/lib/prisma';
import { getCurrentUser } from '@/lib/auth';

export default async function TemplatesPage() {
  const user = await getCurrentUser();
  const templates = await prisma.template.findMany({ orderBy: { name: 'asc' } });

  return (
    <div className="p-8 max-w-4xl mx-auto">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-3xl font-semibold tracking-tight text-stone-900">Templates</h1>
          <p className="text-sm text-stone-500 mt-0.5">
            Start from a template to ensure consistent project structure
          </p>
        </div>
        {user?.role === 'admin' && (
          <Link href="/templates/new" className="btn-primary">
            New Template
          </Link>
        )}
      </div>

      {templates.length === 0 ? (
        <div className="card p-12 text-center">
          <p className="text-stone-400 mb-2">No templates yet</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4">
          {templates.map((template) => {
            const sections = JSON.parse(template.sections) as { heading: string; placeholder?: string }[];
            return (
              <div key={template.id} className="card p-5">
                <div className="flex items-start justify-between">
                  <div>
                    <h3 className="text-sm font-semibold text-stone-900">{template.name}</h3>
                    <p className="text-xs text-stone-500 mt-0.5">{template.description}</p>
                    <div className="flex flex-wrap gap-1.5 mt-3">
                      {sections.map((s, i) => (
                        <span
                          key={i}
                          className="px-2 py-0.5 bg-stone-100 rounded text-xs text-stone-600"
                        >
                          {s.heading}
                        </span>
                      ))}
                    </div>
                  </div>
                  <Link
                    href={`/projects/new?template=${template.id}`}
                    className="btn-primary text-xs flex-shrink-0"
                  >
                    Use Template
                  </Link>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
