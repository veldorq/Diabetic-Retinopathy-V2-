import { BookOpen, ClipboardList, ScanEye } from 'lucide-react';
import type { AppView } from './Header';

interface MobileTabBarProps {
  activeView: AppView;
  logCount: number;
  onSelectView: (view: AppView) => void;
}

export function MobileTabBar({ activeView, logCount, onSelectView }: MobileTabBarProps) {
  const tabs: { id: AppView; label: string; Icon: typeof ScanEye }[] = [
    { id: 'screen', label: 'Screen', Icon: ScanEye },
    { id: 'log', label: logCount > 0 ? `Log (${logCount})` : 'Log', Icon: ClipboardList },
    { id: 'guide', label: 'Guide', Icon: BookOpen },
  ];

  return (
    <nav
      aria-label="Mobile navigation"
      className="fixed bottom-0 left-0 right-0 z-30 border-t border-[#DCE4E7] bg-white/95 backdrop-blur-md pb-safe md:hidden"
    >
      <div className="grid h-16 grid-cols-3">
        {tabs.map(({ id, label, Icon }) => {
          const isActive = activeView === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => onSelectView(id)}
              aria-current={isActive ? 'page' : undefined}
              className={`flex min-h-[48px] flex-col items-center justify-center gap-1 transition-colors ${
                isActive ? 'text-[#0B6E72]' : 'text-[#526B74] hover:text-[#0F242B]'
              }`}
            >
              <Icon
                className="h-5 w-5"
                strokeWidth={isActive ? 2.4 : 1.9}
                aria-hidden="true"
              />
              <span className="text-[11px] font-semibold tracking-tight">
                {label}
              </span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}
