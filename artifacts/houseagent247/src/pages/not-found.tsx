import { Link } from "react-router-dom";

export default function NotFound() {
  return (
    <div className="min-h-screen bg-[#050816] text-white flex items-center justify-center">
      <div className="text-center">
        <h1 className="font-display text-8xl font-bold text-gradient-gold">404</h1>
        <h2 className="font-display text-3xl font-bold mt-4">Page Not Found</h2>
        <p className="text-gray-400 mt-3 text-sm">The page you're looking for doesn't exist.</p>
        <Link to="/" className="mt-8 inline-flex items-center gap-2 bg-yellow-500 text-black px-6 py-3 rounded-2xl font-semibold text-sm">
          Back to Home
        </Link>
      </div>
    </div>
  );
}
