'use client';
import { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import api from '@/lib/api';
import StatusBadge from '@/components/StatusBadge';

export default function TaskDetailPage() {
  const { id } = useParams();
  const router  = useRouter();
  const [task,    setTask]    = useState(null);
  const [loading, setLoading] = useState(true);

  const fetchTask = async () => {
    try {
      const { data } = await api.get(`/tasks/${id}`);
      setTask(data);
    } catch {
      router.push('/dashboard');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTask();
    // Keep polling until task is done
    const interval = setInterval(() => {
      if (task?.status === 'success' || task?.status === 'failed') {
        clearInterval(interval);
        return;
      }
      fetchTask();
    }, 3000);
    return () => clearInterval(interval);
  }, [id]);

  if (loading) return <div className="p-8 text-gray-400">Loading...</div>;
  if (!task)   return null;

  return (
    <div className="min-h-screen bg-gray-50">
      <nav className="bg-white border-b px-6 py-4 flex items-center gap-3">
        <button onClick={() => router.push('/dashboard')} className="text-gray-400 hover:text-gray-600 text-sm">
          ← Back
        </button>
        <h1 className="text-lg font-bold text-gray-800">{task.title}</h1>
        <StatusBadge status={task.status} />
      </nav>

      <div className="max-w-3xl mx-auto p-6 space-y-4">
        {/* Details */}
        <div className="bg-white rounded-xl border p-6 space-y-3">
          <div>
            <p className="text-xs text-gray-400 mb-1">Operation</p>
            <p className="text-sm font-medium text-gray-700 capitalize">{task.operation}</p>
          </div>
          <div>
            <p className="text-xs text-gray-400 mb-1">Input</p>
            <p className="text-sm text-gray-700 bg-gray-50 rounded p-3 font-mono">{task.inputText}</p>
          </div>
          {task.result && (
            <div>
              <p className="text-xs text-gray-400 mb-1">Result</p>
              <p className="text-sm text-green-700 bg-green-50 rounded p-3 font-mono">{task.result}</p>
            </div>
          )}
          {task.errorMessage && (
            <div>
              <p className="text-xs text-gray-400 mb-1">Error</p>
              <p className="text-sm text-red-700 bg-red-50 rounded p-3 font-mono">{task.errorMessage}</p>
            </div>
          )}
        </div>

        {/* Logs */}
        {task.logs && task.logs.length > 0 && (
          <div className="bg-gray-900 rounded-xl p-4">
            <p className="text-xs text-gray-400 mb-2">Logs</p>
            {task.logs.map((log, i) => (
              <p key={i} className="text-xs text-green-400 font-mono leading-relaxed">{log}</p>
            ))}
          </div>
        )}

        {/*  live indicator */}
        {(task.status === 'pending' || task.status === 'running') && (
          <p className="text-xs text-blue-500 text-center animate-pulse">
            ↻ Waiting for result... (auto-refreshing)
          </p>
        )}
      </div>
    </div>
  );
}

export const dynamic = 'force-dynamic';