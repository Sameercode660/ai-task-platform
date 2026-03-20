import Link from 'next/link';
import StatusBadge from './StatusBadge';

export default function TaskCard({ task }) {
  return (
    <Link href={`/tasks/${task._id}`}>
      <div className="border rounded-lg p-4 hover:shadow-md transition cursor-pointer bg-white">
        <div className="flex justify-between items-center">
          <div>
            <p className="font-medium text-gray-800">{task.title}</p>
            <p className="text-sm text-gray-500 mt-1 truncate max-w-xs">{task.inputText}</p>
            <p className="text-xs text-gray-400 mt-1">Operation: {task.operation}</p>
          </div>
          <StatusBadge status={task.status} />
        </div>
      </div>
    </Link>
  );
}