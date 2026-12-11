"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { useAuth } from "../../components/AuthProvider";

export default function AccountPage() {
  const { user, loading } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (!loading && !user) router.replace("/login");
  }, [loading, user, router]);

  if (loading || !user) {
    return <p className="p-10 text-sm 0">Loading…</p>;
  }

  return (
    <main className="mx-auto max-w-3xl px-6 py-10">
      <h1 className="text-3xl font-semibold tracking-tight">Account</h1>
      <dl className="mt-8 space-y-3 text-sm">
        <div className="flex gap-4">
          <dt className="w-32 0">Email</dt>
          <dd>{user.email}</dd>
        </div>
        <div className="flex gap-4">
          <dt className="w-32 0">Role</dt>
          <dd>{user.role}</dd>
        </div>
        <div className="flex gap-4">
          <dt className="w-32 0">Member since</dt>
          <dd>{new Date(user.created_at).toLocaleDateString()}</dd>
        </div>
      </dl>
    </main>
  );
}