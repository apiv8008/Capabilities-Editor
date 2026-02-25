import { redirect } from 'next/navigation';
import { prisma } from '@/lib/prisma';
import { getCurrentUser } from '@/lib/auth';
import { CreateEditionForm } from '@/components/CreateEditionForm';

export default async function RootPage() {
  const user = await getCurrentUser();
  if (!user) return null;

  // PMs land on their dashboard
  if (user.role === 'pm') {
    redirect('/dashboard');
  }

  // Editors land on the most recent active edition
  const latestEdition = await prisma.edition.findFirst({
    where: { status: { not: 'published' } },
    orderBy: { updatedAt: 'desc' },
    select: { id: true },
  });

  if (latestEdition) {
    redirect(`/editions/${latestEdition.id}`);
  }

  // No editions exist -- show create form
  return (
    <div className="p-8 max-w-lg mx-auto">
      <h1 className="text-3xl font-semibold tracking-tight text-stone-900 mb-2">
        Welcome to Cap Editor
      </h1>
      <p className="text-stone-500 mb-6">
        Create your first edition to get started. An edition represents a single
        newsletter issue (e.g., &ldquo;Q1 2026 Capabilities&rdquo;).
      </p>
      <div className="card p-5">
        <CreateEditionForm />
      </div>
    </div>
  );
}
