import { BarChart3, Calendar, Dumbbell, Home, Layers } from 'lucide-react';
import { useStore } from '../store/useStore';
import type { NavTab } from '../store/useStore';

const TABS: { id: NavTab; label: string; icon: typeof Home }[] = [
  { id: 'today', label: 'Today', icon: Home },
  { id: 'splits', label: 'Splits', icon: Layers },
  { id: 'history', label: 'History', icon: Calendar },
  { id: 'progress', label: 'Progress', icon: BarChart3 },
  { id: 'more', label: 'Library', icon: Dumbbell },
];

export function BottomNav() {
  const activeTab = useStore((s) => s.activeTab);
  const setActiveTab = useStore((s) => s.setActiveTab);

  return (
    <nav className="bottom-nav" aria-label="Main navigation">
      {TABS.map(({ id, label, icon: Icon }) => {
        const isActive = activeTab === id;
        return (
          <button
            key={id}
            id={`nav-tab-${id}`}
            type="button"
            className={`nav-item ${isActive ? 'active' : ''}`}
            onClick={() => setActiveTab(id)}
            aria-current={isActive ? 'page' : undefined}
          >
            <Icon size={21} strokeWidth={isActive ? 2.4 : 1.9} />
            <span>{label}</span>
          </button>
        );
      })}
    </nav>
  );
}
