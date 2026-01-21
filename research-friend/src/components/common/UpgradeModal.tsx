import { X, Check, Sparkles } from 'lucide-react';
import { useStore } from '../../store/useStore';

export function UpgradeModal() {
  const showUpgradeModal = useStore((state) => state.showUpgradeModal);
  const setShowUpgradeModal = useStore((state) => state.setShowUpgradeModal);
  const setUserStatus = useStore((state) => state.setUserStatus);

  if (!showUpgradeModal) return null;

  const handleUpgrade = () => {
    // 실제로는 결제 처리 후 상태 변경
    // 데모를 위해 바로 premium으로 변경
    setUserStatus('premium');
    setShowUpgradeModal(false);
    alert('프리미엄으로 업그레이드되었습니다! (데모)');
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      {/* 배경 오버레이 */}
      <div
        className="absolute inset-0 bg-black/50"
        onClick={() => setShowUpgradeModal(false)}
      />

      {/* 모달 */}
      <div className="relative bg-white rounded-2xl shadow-2xl max-w-lg w-full mx-4 overflow-hidden">
        {/* 헤더 */}
        <div className="bg-gradient-to-r from-blue-600 to-purple-600 px-6 py-8 text-white">
          <button
            onClick={() => setShowUpgradeModal(false)}
            className="absolute top-4 right-4 text-white/80 hover:text-white"
          >
            <X className="w-6 h-6" />
          </button>

          <div className="flex items-center gap-2 mb-2">
            <Sparkles className="w-6 h-6" />
            <span className="text-sm font-medium bg-white/20 px-2 py-0.5 rounded-full">
              프리미엄
            </span>
          </div>
          <h2 className="text-2xl font-bold mb-2">
            전체 데이터로 정확한 결과를 확인하세요
          </h2>
          <p className="text-white/80">
            지금 보시는 결과는 80% 데이터 기준 미리보기입니다.
          </p>
        </div>

        {/* 본문 */}
        <div className="px-6 py-6">
          <h3 className="font-semibold text-gray-800 mb-4">
            프리미엄 회원 혜택
          </h3>

          <div className="space-y-3">
            {[
              '모든 응답 데이터(100%) 포함 분석',
              '정확한 통계값 제공',
              '고품질 PNG 이미지 다운로드 (300dpi)',
              '결과 클립보드 복사',
              '논문용 문장 전체 복사',
              '분석 히스토리 저장',
            ].map((benefit, index) => (
              <div key={index} className="flex items-center gap-3">
                <div className="w-5 h-5 bg-green-100 rounded-full flex items-center justify-center">
                  <Check className="w-3 h-3 text-green-600" />
                </div>
                <span className="text-gray-700">{benefit}</span>
              </div>
            ))}
          </div>

          {/* 가격 */}
          <div className="mt-6 p-4 bg-gray-50 rounded-xl">
            <div className="flex items-baseline gap-2 mb-1">
              <span className="text-3xl font-bold text-gray-900">₩9,900</span>
              <span className="text-gray-500">/ 월</span>
            </div>
            <p className="text-sm text-gray-500">
              연간 구독 시 ₩79,000 (33% 할인)
            </p>
          </div>

          {/* 버튼 */}
          <div className="mt-6 space-y-3">
            <button
              onClick={handleUpgrade}
              className="w-full py-3 bg-gradient-to-r from-blue-600 to-purple-600 text-white font-semibold rounded-xl hover:opacity-90 transition-opacity"
            >
              프리미엄 시작하기
            </button>
            <button
              onClick={() => setShowUpgradeModal(false)}
              className="w-full py-3 text-gray-500 hover:text-gray-700 text-sm"
            >
              나중에 할게요
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
