'use client';
import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Cookies from 'js-cookie';
import api from '@/lib/api';
import TaskCard from '@/components/TaskCard';

const OPERATIONS = ['uppercase', 'lowercase', 'reverse', 'word_count'];

export default function DashboardPage() {
  const router  = useRouter();
  const [tasks,   setTasks]   = useState([]);
  const [loading, setLoading] = useState(true);
  const [form,    setForm]    = useState({ title: '', inputText: '', operation: 'uppercase' });
  const [submitting, setSubmitting] = useState(false);
  const [error,   setError]   = useState('');

  const fetchTasks = async () => {
    try {
      const { data } = await api.get('/tasks');
      setTasks(data);
    } catch {
      // handled by interceptor
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTasks();
    // Polling every 3 seconds to get status updates
    const interval = setInterval(fetchTasks, 3000);
    return () => clearInterval(interval);
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setError('');
    try {
      await api.post('/tasks', form);
      setForm({ title: '', inputText: '', operation: 'uppercase' });
      fetchTasks();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to create task');
    } finally {
      setSubmitting(false);
    }
  };

  const handleLogout = () => {
    Cookies.remove('token');
    router.push('/login');
  };

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Navbar */}
      <nav className="bg-white border-b px-6 py-4 flex justify-between items-center">
        <h1 className="text-lg font-bold text-gray-800">AI Task Platform</h1>
        <button onClick={handleLogout} className="text-sm text-red-500 hover:underline">
          Logout
        </button>
      </nav>

      <div className="max-w-3xl mx-auto p-6 space-y-6">
        {/* Create Task Form */}
        <div className="bg-white rounded-xl shadow-sm p-6 border">
          <h2 className="text-base font-semibold text-gray-700 mb-4">Create New Task</h2>
          {error && (
            <div className="bg-red-50 text-red-700 px-4 py-2 rounded-lg text-sm mb-4">{error}</div>
          )}
          <form onSubmit={handleSubmit} className="space-y-3">
            <input
              type="text"
              placeholder="Task title"
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              className="w-full border rounded-lg px-4 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              required
            />
            <textarea
              placeholder="Input text to process..."
              value={form.inputText}
              onChange={(e) => setForm({ ...form, inputText: e.target.value })}
              className="w-full border rounded-lg px-4 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none h-24"
              required
            />
            <div className="flex gap-3">
              <select
                value={form.operation}
                onChange={(e) => setForm({ ...form, operation: e.target.value })}
                className="flex-1 border rounded-lg px-4 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                {OPERATIONS.map((op) => (
                  <option key={op} value={op}>{op}</option>
                ))}
              </select>
              <button
                type="submit"
                disabled={submitting}
                className="bg-blue-600 text-white px-6 py-2 rounded-lg text-sm font-medium hover:bg-blue-700 disabled:opacity-50 transition"
              >
                {submitting ? 'Running...' : 'Run Task'}
              </button>
            </div>
          </form>
        </div>

        {/* Task List */}
        <div>
          <h2 className="text-base font-semibold text-gray-700 mb-3">
            Your Tasks {tasks.length > 0 && <span className="text-gray-400 font-normal">({tasks.length})</span>}
          </h2>
          {loading ? (
            <p className="text-gray-400 text-sm">Loading...</p>
          ) : tasks.length === 0 ? (
            <p className="text-gray-400 text-sm">No tasks yet. Create one above!</p>
          ) : (
            <div className="space-y-3">
              {tasks.map((task) => <TaskCard key={task._id} task={task} />)}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}