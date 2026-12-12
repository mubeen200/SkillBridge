import { ArrowLeftRight, CalendarCheck, Coins, ShieldCheck } from 'lucide-react';
import { useAccessibility } from '../context/AccessibilityContext';
import { NavTextButton, Portal } from './Primitives';

const STEPS = [
  {
    icon: ArrowLeftRight,
    title: 'Swap a skill for a skill',
    body: 'You teach someone one session and they teach you one. Swaps are free: no credits move.',
  },
  {
    icon: Coins,
    title: 'Or book with a credit',
    body: 'Booking holds 1 Skill Credit; it moves when the session is done. A decline or cancel releases it. You earn 1 credit each time you teach.',
  },
  {
    icon: CalendarCheck,
    title: 'Both people confirm',
    body: 'Nothing is scheduled until the mentor accepts. After a session, either of you can mark whether it happened.',
  },
  {
    icon: ShieldCheck,
    title: 'What “verified” means',
    body: 'The shield means SkillBridge has reviewed this member\'s profile. It is not a background check, so meet online or in a public place first.',
  },
];

/** Plain-language explainer for swaps, credits and verification (help, not marketing). */
export function HowSwapsWorkSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { theme, scaled, settings } = useAccessibility();
  if (!open) return null;
  const hc = settings.highContrast;
  return (
    <Portal>
      <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/40" onClick={onClose}>
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="how-swaps-title"
          onClick={(e) => e.stopPropagation()}
          className="w-full max-w-lg max-h-[85vh] overflow-y-auto rounded-t-3xl px-4 pt-2 pb-safe flex flex-col gap-3"
          style={{
            backgroundColor: theme.mode === 'dark' ? theme.bgSurface : theme.bgCanvas,
            border: hc ? '2px solid #000000' : 'none',
          }}
        >
          <div className="relative flex items-center justify-center min-h-[44px]">
            <h2 id="how-swaps-title" className="font-semibold" style={{ fontSize: `${Math.min(scaled(17), 21)}px` }}>
              How swaps work
            </h2>
            <span className="absolute right-0">
              <NavTextButton onClick={onClose} emphasized>
                Done
              </NavTextButton>
            </span>
          </div>
          <ol
            className="rounded-2xl overflow-hidden mb-4"
            style={{
              backgroundColor: theme.mode === 'dark' ? theme.bgSubtle : theme.bgSurface,
              border: hc ? '2px solid #000000' : 'none',
            }}
          >
            {STEPS.map((step, i) => (
              <li
                key={step.title}
                className="flex items-start gap-3 px-4 py-3.5"
                style={{ borderTop: i === 0 ? 'none' : `${hc ? 2 : 0.5}px solid ${hc ? '#000000' : theme.borderHairline}` }}
              >
                <step.icon size={22} className="shrink-0 mt-0.5" style={{ color: hc ? '#000000' : theme.brandPrimary }} aria-hidden="true" />
                <div className="flex flex-col gap-0.5">
                  <span className="font-semibold" style={{ fontSize: `${scaled(16)}px`, color: theme.inkPrimary }}>
                    {step.title}
                  </span>
                  <span style={{ fontSize: `${scaled(14)}px`, color: theme.inkSecondary }}>{step.body}</span>
                </div>
              </li>
            ))}
          </ol>
        </div>
      </div>
    </Portal>
  );
}
