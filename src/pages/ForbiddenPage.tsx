import { Link } from 'react-router-dom';
import { Button } from '@/ui/Button';
import { Card } from '@/ui/Card';

export function ForbiddenPage() {
  return (
    <div className="min-h-[60vh] flex items-center justify-center">
      <Card className="p-12 text-center max-w-md">
        <p className="font-mono text-2xs uppercase tracking-wider text-inkFaint">403</p>
        <h1 className="text-base font-semibold text-ink mt-2">Forbidden</h1>
        <p className="text-xs text-inkDim mt-2">You don't have permission to view this page.</p>
        <Link to="/dashboard" className="inline-block mt-5">
          <Button>Back to dashboard</Button>
        </Link>
      </Card>
    </div>
  );
}

export default ForbiddenPage;
