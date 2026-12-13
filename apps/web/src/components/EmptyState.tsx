import { ReactNode } from 'react';
import { LucideIcon } from 'lucide-react';

interface EmptyStateProps {
  icon: LucideIcon;
  title: string;
  description: string;
  action?: ReactNode;
}

export function EmptyState({ icon: Icon, title, description, action }: EmptyStateProps) {
  return (
    <div className="bg-[var(--color-paper)] border border-[var(--color-border)] px-6 py-14 text-center max-w-xl mx-auto">
      <div className="w-11 h-11 mx-auto mb-4 bg-[var(--color-surface)] flex items-center justify-center text-[var(--color-ink)]">
        <Icon className="w-5 h-5" />
      </div>
      <h3 className="text-xl font-semibold mb-2">{title}</h3>
      <p className="text-sm text-[var(--color-ink-muted)] mb-6 max-w-md mx-auto">{description}</p>
      {action}
    </div>
  );
}
