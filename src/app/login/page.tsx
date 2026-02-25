'use client';

import { Suspense, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';

function LoginForm() {
  const [password, setPassword] = useState('');
  const [selectedUser, setSelectedUser] = useState('');
  const [users, setUsers] = useState<{ id: string; name: string; role: string }[]>([]);
  const [error, setError] = useState('');
  const [step, setStep] = useState<'password' | 'user'>('password');
  const router = useRouter();
  const searchParams = useSearchParams();

  async function handlePasswordSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    const res = await fetch('/api/auth/verify', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ password }),
    });
    if (res.ok) {
      const data = await res.json();
      setUsers(data.users);
      setStep('user');
    } else {
      setError('Incorrect password');
    }
  }

  async function handleUserSelect(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedUser) return;
    const res = await fetch('/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ userId: selectedUser }),
    });
    if (res.ok) {
      const redirect = searchParams.get('redirect') || '/';
      router.push(redirect);
      router.refresh();
    }
  }

  return (
    <div className="bg-white rounded-xl shadow-sm border border-stone-200 p-6">
      {step === 'password' ? (
        <form onSubmit={handlePasswordSubmit}>
          <label className="block text-sm font-medium text-stone-700 mb-2">
            Password
          </label>
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="w-full px-3 py-2 border border-stone-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-brand-500 focus:border-transparent"
            placeholder="Enter access password"
            autoFocus
          />
          {error && (
            <p className="text-red-600 text-sm mt-2">{error}</p>
          )}
          <button
            type="submit"
            className="w-full mt-4 px-4 py-2 bg-brand-600 text-white rounded-lg text-sm font-medium hover:bg-brand-700 transition-colors"
          >
            Continue
          </button>
        </form>
      ) : (
        <form onSubmit={handleUserSelect}>
          <label className="block text-sm font-medium text-stone-700 mb-3">
            Sign in as
          </label>
          <div className="space-y-2">
            {users.map((user) => (
              <label
                key={user.id}
                className={`flex items-center gap-3 p-3 rounded-lg border cursor-pointer transition-colors ${
                  selectedUser === user.id
                    ? 'border-brand-500 bg-brand-50'
                    : 'border-stone-200 hover:border-stone-300'
                }`}
              >
                <input
                  type="radio"
                  name="user"
                  value={user.id}
                  checked={selectedUser === user.id}
                  onChange={() => setSelectedUser(user.id)}
                  className="text-brand-600"
                />
                <div>
                  <div className="text-sm font-medium text-stone-900">{user.name}</div>
                  <div className="text-xs text-stone-500 capitalize">{user.role}</div>
                </div>
              </label>
            ))}
          </div>
          <button
            type="submit"
            disabled={!selectedUser}
            className="w-full mt-4 px-4 py-2 bg-brand-600 text-white rounded-lg text-sm font-medium hover:bg-brand-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
          >
            Sign In
          </button>
        </form>
      )}
    </div>
  );
}

export default function LoginPage() {
  return (
    <div className="min-h-screen bg-stone-50 flex items-center justify-center p-4">
      <div className="w-full max-w-sm">
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-12 h-12 rounded-xl bg-brand-600 text-white font-bold text-lg mb-4">
            CE
          </div>
          <h1 className="text-2xl font-semibold text-stone-900">Capabilities Editor</h1>
          <p className="text-stone-500 mt-1 text-sm">
            Build &middot; Draft &middot; Review &middot; Publish
          </p>
        </div>

        <Suspense fallback={
          <div className="bg-white rounded-xl shadow-sm border border-stone-200 p-6 text-center text-stone-400 text-sm">
            Loading...
          </div>
        }>
          <LoginForm />
        </Suspense>

        <p className="text-center text-xs text-stone-400 mt-4">
          Internal tool &middot; Authorized access only
        </p>
      </div>
    </div>
  );
}
