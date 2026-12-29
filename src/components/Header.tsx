import { PWAInstallButton } from './PWAInstallButton';

export type AppView = 'screen' | 'log' | 'guide';

interface HeaderProps {
  activeView: AppView;
  logCount: number;
  isOnline: boolean;
  onSelectView: (view: AppView) => void;
}

export function Header({ activeView, logCount, isOnline, onSelectView }: HeaderProps) {
  return (
    <header className="sticky top-0 z-30 h-14 border-b border-[#DCE4E7] bg-white/95 backdrop-blur-md md:h-16">
      <div className="mx-auto flex h-full max-w-6xl items-center justify-between gap-4 px-4 sm:gap-8 sm:px-6 md:grid md:grid-cols-3">
        {/* Zone 1: Single-line brand wordmark */}
        <button
          type="button"
          onClick={() => onSelectView('screen')}
          className="whitespace-nowrap shrink-0 justify-self-start text-left font-display text-lg font-bold tracking-tight text-[#0F242B] sm:text-xl"
        >
          RetinaScreen
        </button>

        {/* Zone 2: Clean single-line text navigation (desktop / tablet) */}
        <nav
          aria-label="Primary navigation"
          className="hidden items-center gap-7 justify-self-center md:flex"
        >
          <button
            type="button"
            onClick={() => onSelectView('screen')}
            className={`min-h-[44px] whitespace-nowrap shrink-0 border-b-2 text-sm font-semibold transition-colors ${
              activeView === 'screen'
                ? 'border-[#0B6E72] text-[#0B6E72]'
                : 'border-transparent text-[#415B64] hover:text-[#0F242B]'
            }`}
          >
            Screen
          </button>
          <button
            type="button"
            onClick={() => onSelectView('log')}
            className={`min-h-[44px] whitespace-nowrap shrink-0 border-b-2 text-sm font-semibold transition-colors ${
              activeView === 'log'
                ? 'border-[#0B6E72] text-[#0B6E72]'
                : 'border-transparent text-[#415B64] hover:text-[#0F242B]'
            }`}
          >
            Offline Log{logCount > 0 ? ` (${logCount})` : ''}
          </button>
          <button
            type="button"
            onClick={() => onSelectView('guide')}
            className={`min-h-[44px] whitespace-nowrap shrink-0 border-b-2 text-sm font-semibold transition-colors ${
              activeView === 'guide'
                ? 'border-[#0B6E72] text-[#0B6E72]'
                : 'border-transparent text-[#415B64] hover:text-[#0F242B]'
            }`}
          >
            Guide
          </button>
        </nav>

        {/* Zone 3: Single primary contextual action */}
        <div className="flex items-center gap-3 shrink-0 justify-self-end">
          {!isOnline && (
            <span className="whitespace-nowrap text-xs font-semibold text-[#9A5B00] sm:text-sm">
              Offline mode
            </span>
          )}
          <PWAInstallButton />
          {activeView !== 'screen' && (
            <button
              type="button"
              onClick={() => onSelectView('screen')}
              className="hidden min-h-[40px] items-center whitespace-nowrap shrink-0 rounded-lg bg-[#0B6E72] px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-[#085457] md:inline-flex"
            >
              Screen Patient
            </button>
          )}
        </div>
      </div>
    </header>
  );
}
