import { Link } from 'react-router-dom';

export function NotFoundPage() {
  return (
    <div className="mx-auto max-w-xl px-4 py-20 text-center">
      <h1 className="text-3xl font-semibold text-white">404</h1>
      <p className="mt-2 text-slate-400">That route is not registered.</p>
      <Link to="/midstream" className="btn-primary mt-6">
        Back to portal
      </Link>
    </div>
  );
}
