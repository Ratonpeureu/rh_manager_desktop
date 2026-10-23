import React from 'react';
import { Link } from 'react-router-dom';
import { useSession } from 'modelence/client';
import LoadingSpinner from '@/components/LoadingSpinner';
import { Button } from '@/components/ui/Button';
import { cn } from '@/lib/utils';

interface PageProps {
  children?: React.ReactNode;
  isLoading?: boolean;
  className?: string;
}

function Header() {
  const { user } = useSession();

  return (
    <header className="flex items-center justify-between px-5 py-3 border-b border-ink-200 bg-white/80 backdrop-blur-md sticky top-0 z-20 shadow-flat">
      <Link to="/" className="flex items-center gap-2">
        <span className="marker-dot" />
        <span className="font-display text-lg text-ink-900 leading-none">Home</span>
      </Link>

      {user ? (
        <div className="flex items-center gap-3">
          <span className="text-xs text-ink-600 font-mono uppercase tracking-[0.14em] font-semibold">
            {user.handle}
          </span>
          <Link to="/logout">
            <Button variant="outline">Logout</Button>
          </Link>
        </div>
      ) : (
        <Link to="/login">
          <Button variant="accent">Sign in</Button>
        </Link>
      )}
    </header>
  );
}

function PageWrapper({ children }: { children: React.ReactNode }) {
  return <div className="flex flex-col min-h-screen max-w-full overflow-x-hidden bg-paper">{children}</div>;
}

function PageBody({ children, className, isLoading = false }: PageProps) {
  return (
    <div className="flex flex-1 w-full min-h-0">
      <main className={cn("flex flex-col flex-1 p-4 lg:p-8 space-y-6 overflow-x-hidden animate-fade-in", className)}>
        {isLoading ? (
          <div className="flex items-center justify-center w-full h-full">
            <LoadingSpinner />
          </div>
        ) : (
          children
        )}
      </main>
    </div>
  );
}

export default function Page({ children, className, isLoading = false }: PageProps) {
  return (
    <PageWrapper>
      <Header />
      <PageBody className={className} isLoading={isLoading}>{children}</PageBody>
    </PageWrapper>
  );
}