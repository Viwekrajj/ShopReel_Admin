import { Link } from 'react-router-dom';
import { Button } from '@/ui/Button';
import { Card } from '@/ui/Card';

export function NotFoundPage() {
  return (
    <div className="min-h-[60vh] flex items-center justify-center">
      <Card className="p-12 text-center max-w-md">
        <p className="font-mono text-2xs uppercase tracking-wider text-inkFaint">404</p>
        <h1 className="text-base font-semibold text-ink mt-2">Page not found</h1>
        <p className="text-xs text-inkDim mt-2">The page you're looking for doesn't exist.</p>
        <Link to="/dashboard" className="inline-block mt-5">
          <Button>Back to dashboard</Button>
        </Link>
      </Card>
    </div>
  );
}

export default NotFoundPage;
