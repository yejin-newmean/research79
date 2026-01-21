import { Microscope, HelpCircle, FilePlus, Crown } from 'lucide-react';
import { useStore } from '../../store/useStore';

export function Header() {
  const dataset = useStore((state) => state.dataset);
  const userStatus = useStore((state) => state.userStatus);
  const resetAll = useStore((state) => state.resetAll);
  const setShowUpgradeModal = useStore((state) => state.setShowUpgradeModal);
  const setShowHelpModal = useStore((state) => state.setShowHelpModal);

  return (
    <header className="h-14 bg-white border-b border-gray-200 flex items-center justify-between px-6">
      {/* 로고 */}
      <div className="flex items-center gap-3">
        <div className="w-8 h-8 bg-blue-600 rounded-lg flex items-center justify-center">
          <Microscope className="w-5 h-5 text-white" />
        </div>
        <div className="flex items-baseline gap-2">
          <h1 className="text-lg font-bold text-gray-900">연구친구</h1>
          <span className="text-xs text-gray-500 hidden sm:inline">
            복잡한 통계, 친구처럼 쉽게
          </span>
        </div>
      </div>

      {/* 액션 버튼 */}
      <div className="flex items-center gap-2">
        {/* 사용자 상태 표시 */}
        {userStatus === 'premium' ? (
          <div className="flex items-center gap-1.5 px-3 py-1.5 bg-gradient-to-r from-amber-100 to-yellow-100 text-amber-700 rounded-full text-sm font-medium">
            <Crown className="w-4 h-4" />
            프리미엄
          </div>
        ) : (
          <button
            onClick={() => setShowUpgradeModal(true)}
            className="flex items-center gap-1.5 px-3 py-1.5 bg-blue-600 text-white rounded-lg text-sm font-medium hover:bg-blue-700 transition-colors"
          >
            <Crown className="w-4 h-4" />
            업그레이드
          </button>
        )}

        {/* 새 파일 버튼 */}
        {dataset && (
          <button
            onClick={resetAll}
            className="flex items-center gap-1.5 px-3 py-1.5 bg-gray-100 text-gray-700 rounded-lg text-sm font-medium hover:bg-gray-200 transition-colors"
          >
            <FilePlus className="w-4 h-4" />
            새 파일
          </button>
        )}

        {/* 도움말 버튼 */}
        <button
          onClick={() => setShowHelpModal(true)}
          className="p-2 text-gray-500 hover:text-gray-700 hover:bg-gray-100 rounded-lg transition-colors"
          title="도움말"
        >
          <HelpCircle className="w-5 h-5" />
        </button>
      </div>
    </header>
  );
}
