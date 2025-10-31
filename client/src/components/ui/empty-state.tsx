import { LucideIcon } from "lucide-react";
import { Card, CardContent } from "./card";
import { Button } from "./button";
import { cn } from "@/lib/utils";

export type EmptyStateVariant = 'no-data' | 'no-results' | 'no-access' | 'error';

interface EmptyStateProps {
  icon: LucideIcon;
  title: string;
  description?: string;
  action?: {
    label: string;
    onClick: () => void;
  };
  variant?: EmptyStateVariant;
}

const variantStyles = {
  'no-data': {
    iconBg: 'bg-blue-100 dark:bg-blue-900/20',
    iconColor: 'text-blue-600 dark:text-blue-400',
  },
  'no-results': {
    iconBg: 'bg-gray-100 dark:bg-gray-800',
    iconColor: 'text-gray-500 dark:text-gray-400',
  },
  'no-access': {
    iconBg: 'bg-orange-100 dark:bg-orange-900/20',
    iconColor: 'text-orange-600 dark:text-orange-400',
  },
  'error': {
    iconBg: 'bg-red-100 dark:bg-red-900/20',
    iconColor: 'text-red-600 dark:text-red-400',
  },
};

export function EmptyState({ 
  icon: Icon, 
  title, 
  description, 
  action,
  variant = 'no-data'
}: EmptyStateProps) {
  const styles = variantStyles[variant];
  
  return (
    <Card data-testid="empty-state" className="border-dashed">
      <CardContent className="flex flex-col items-center justify-center py-12 px-6 text-center">
        <div className={cn("rounded-full p-4 mb-4", styles.iconBg)}>
          <Icon className={cn("h-10 w-10", styles.iconColor)} />
        </div>
        <h3 className="text-lg font-semibold text-foreground mb-2">{title}</h3>
        {description && (
          <p className="text-sm text-muted-foreground max-w-md mb-6">
            {description}
          </p>
        )}
        {action && (
          <Button
            onClick={action.onClick}
            variant="outline"
            data-testid="empty-state-action"
          >
            {action.label}
          </Button>
        )}
      </CardContent>
    </Card>
  );
}
