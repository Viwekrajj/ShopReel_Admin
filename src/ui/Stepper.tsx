import { Check } from 'lucide-react';
import { cn } from '@/lib/cn';

export interface StepperStep {
  value: string;
  label: string;
}

interface StepperProps {
  steps: StepperStep[];
  currentIndex: number;
  /** Indices the user has been past, so they show a check. */
  completedIndices?: number[];
  onJumpTo?: (index: number) => void;
}

export function Stepper({ steps, currentIndex, completedIndices = [], onJumpTo }: StepperProps) {
  return (
    <ol className="flex items-stretch gap-0 overflow-x-auto pb-1">
      {steps.map((step, i) => {
        const isCompleted = completedIndices.includes(i);
        const isCurrent = i === currentIndex;
        const isReachable = i <= Math.max(currentIndex, ...completedIndices);
        const last = i === steps.length - 1;
        return (
          <li key={step.value} className="flex items-center gap-2 flex-1 min-w-fit">
            <button
              type="button"
              disabled={!onJumpTo || !isReachable}
              onClick={() => onJumpTo?.(i)}
              className={cn(
                'flex items-center gap-2.5 text-left',
                onJumpTo && isReachable ? 'cursor-pointer' : 'cursor-default',
              )}
            >
              <span
                className={cn(
                  'h-7 w-7 rounded-full border-2 inline-flex items-center justify-center text-2xs font-mono transition-colors shrink-0',
                  isCompleted
                    ? 'bg-accent border-accent text-white'
                    : isCurrent
                      ? 'bg-white border-accent text-accent'
                      : 'bg-white border-line text-inkFaint',
                )}
              >
                {isCompleted ? <Check className="h-3.5 w-3.5" /> : i + 1}
              </span>
              <span
                className={cn(
                  'text-xs whitespace-nowrap',
                  isCurrent ? 'text-ink font-medium' : isCompleted ? 'text-inkDim' : 'text-inkFaint',
                )}
              >
                {step.label}
              </span>
            </button>
            {!last ? (
              <span
                className={cn(
                  'flex-1 h-px mx-2 min-w-[20px]',
                  isCompleted ? 'bg-accent' : 'bg-line',
                )}
              />
            ) : null}
          </li>
        );
      })}
    </ol>
  );
}
