import { X, Check, Sparkles, FileCheck, Shield, RefreshCw, Clock, ArrowRight, LogIn } from 'lucide-react';
import { GoogleLogin } from '@react-oauth/google';
import { useStore } from '../../store/useStore';

// JWT 페이로드 디코딩 (Google credential)
function decodeJwt(token: string): { email: string; name: string; picture: string } | null {
  try {
    const base64Url = token.split('.')[1];
    const base64 = base64Url.replace(/-/g, '+').replace(/_/g, '/');
    const jsonPayload = decodeURIComponent(
      atob(base64)
        .split('')
        .map((c) => '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2))
        .join('')
    );
    const payload = JSON.parse(jsonPayload);
    return {
      email: payload.email || '',
      name: payload.name || '',
      picture: payload.picture || '',
    };
  } catch {
    return null;
  }
}

export function UpgradeModal() {
  const showUpgradeModal = useStore((state) => state.showUpgradeModal);
  const setShowUpgradeModal = useStore((state) => state.setShowUpgradeModal);
  const setUserStatus = useStore((state) => state.setUserStatus);
  const dataset = useStore((state) => state.dataset);
  const user = useStore((state) => state.user);
  const setUser = useStore((state) => state.setUser);

  if (!showUpgradeModal) return null;

  const handlePurchase = () => {
    setUserStatus('premium');
    setShowUpgradeModal(false);
    alert('결제가 완료되었습니다! 전체 데이터로 분석 결과를 확인하세요. (데모)');
  };

  const handleGoogleSuccess = (credentialResponse: { credential?: string }) => {
    if (credentialResponse.credential) {
      const decoded = decodeJwt(credentialResponse.credential);
      if (decoded) {
        setUser(decoded);
      }
    }
  };

  const fileName = dataset?.fileName || '업로드된 파일';

  // 비로그인 상태: 로그인 요구 화면
  if (!user) {
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center">
        <div
          className="absolute inset-0 bg-black/50"
          onClick={() => setShowUpgradeModal(false)}
        />
        <div className="relative bg-white rounded-2xl shadow-2xl max-w-md w-full mx-4 overflow-hidden">
          <div className="bg-blue-600 px-8 py-8 text-white">
            <button
              onClick={() => setShowUpgradeModal(false)}
              className="absolute top-5 right-5 text-white/80 hover:text-white"
            >
              <X className="w-6 h-6" />
            </button>
            <div className="flex items-center gap-3 mb-4">
              <LogIn className="w-8 h-8" />
              <h2 className="text-xl font-bold">로그인이 필요해요</h2>
            </div>
            <p className="text-white/80 text-sm leading-relaxed">
              전체 데이터로 분석하려면<br />
              먼저 로그인해 주세요.
            </p>
          </div>
          <div className="px-8 py-8">
            <p className="text-gray-600 text-sm mb-6 text-center">
              Google 계정으로 간편하게 시작하세요.<br />
              별도 회원가입 없이 바로 이용할 수 있어요.
            </p>
            <div className="flex justify-center mb-4">
              <GoogleLogin
                onSuccess={handleGoogleSuccess}
                onError={() => {
                  console.error('Google 로그인 실패');
                }}
                size="large"
                text="signin_with"
                shape="rectangular"
                theme="filled_blue"
                width="300"
              />
            </div>
            <button
              onClick={() => setShowUpgradeModal(false)}
              className="w-full py-3 text-gray-400 hover:text-gray-600 text-sm"
            >
              나중에 할게요
            </button>
          </div>
        </div>
      </div>
    );
  }

  // 로그인 상태: 기존 결제 플로우
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      {/* 배경 오버레이 */}
      <div
        className="absolute inset-0 bg-black/50"
        onClick={() => setShowUpgradeModal(false)}
      />

      {/* 모달 */}
      <div className="relative bg-white rounded-2xl shadow-2xl max-w-lg w-full mx-4 overflow-hidden max-h-[90vh] overflow-y-auto">
        {/* 헤더 - 공감 메시지 */}
        <div className="bg-blue-600 px-8 py-8 text-white">
          <button
            onClick={() => setShowUpgradeModal(false)}
            className="absolute top-5 right-5 text-white/80 hover:text-white"
          >
            <X className="w-6 h-6" />
          </button>

          <p className="text-white/90 text-sm mb-3">
            혹시 이런 경험 있으신가요?
          </p>
          <h2 className="text-xl font-bold mb-3 leading-relaxed">
            "분석은 해야 하는데,<br />
            어디서부터 시작해야 할지 모르겠어요"
          </h2>
          <p className="text-white/80 text-sm leading-relaxed">
            마감은 다가오고, SPSS 창만 멍하니 바라보다<br />
            결국 새벽까지 구글링하고 계시진 않나요?
          </p>
        </div>

        {/* 본문 */}
        <div className="px-8 py-8">
          {/* 문제 공감 */}
          <div className="space-y-3 mb-6">
            <p className="text-gray-600 text-sm leading-relaxed">
              통계 책 펼치면 눈이 감기고,<br />
              유튜브 강의는 내 데이터랑 안 맞고,<br />
              외주 맡기자니 비용이 부담되고...
            </p>
            <p className="text-gray-800 font-medium">
              그래서 만들었습니다.
            </p>
          </div>

          {/* 해결책 제시 */}
          <div className="p-4 bg-blue-50 rounded-xl border border-blue-100 mb-6">
            <div className="flex items-center gap-3 mb-3">
              <div className="w-10 h-10 bg-blue-600 rounded-full flex items-center justify-center">
                <Sparkles className="w-5 h-5 text-white" />
              </div>
              <div>
                <p className="font-semibold text-gray-800">파일만 올리세요</p>
                <p className="text-sm text-gray-600">나머지는 저희가 할게요</p>
              </div>
            </div>
            <p className="text-sm text-gray-600 leading-relaxed">
              어떤 분석을 해야 하는지 몰라도 괜찮아요.<br />
              데이터를 올리면, 바로 쓸 수 있는 결과가 나옵니다.
            </p>
          </div>

          {/* 현재 파일 */}
          <div className="flex items-center gap-3 p-3 bg-gray-50 rounded-lg mb-6">
            <FileCheck className="w-5 h-5 text-green-600" />
            <div>
              <p className="text-sm font-medium text-gray-800">{fileName}</p>
              <p className="text-xs text-gray-500">이 파일의 100% 데이터로 분석합니다</p>
            </div>
          </div>

          {/* 제공 혜택 */}
          <div className="mb-6">
            <p className="text-sm font-semibold text-gray-700 mb-3">결제 후 받으실 수 있는 것</p>
            <div className="space-y-2">
              {[
                '전체 데이터 기반 정확한 분석 결과',
                '논문·보고서에 바로 복사할 수 있는 표와 차트',
                '통계적 유의성(p-value) 포함',
              ].map((item, idx) => (
                <div key={idx} className="flex items-center gap-2">
                  <Check className="w-4 h-4 text-green-600" />
                  <span className="text-sm text-gray-700">{item}</span>
                </div>
              ))}
            </div>
          </div>

          {/* 추가 혜택 */}
          <div className="p-4 bg-gray-50 rounded-xl mb-6">
            <p className="text-xs font-medium text-gray-500 mb-2">추가 혜택</p>
            <div className="space-y-2 text-sm text-gray-600">
              <div className="flex items-center gap-2">
                <RefreshCw className="w-4 h-4 text-blue-600" />
                <span>새 기능 추가되면 무료로 이용</span>
              </div>
              <div className="flex items-center gap-2">
                <Clock className="w-4 h-4 text-blue-600" />
                <span>1년간 데이터 보관, 언제든 재분석</span>
              </div>
              <div className="flex items-center gap-2">
                <Shield className="w-4 h-4 text-blue-600" />
                <span>같은 파일로 모든 분석 무제한</span>
              </div>
            </div>
          </div>

          {/* 가격 */}
          <div className="text-center mb-6">
            <div className="inline-flex items-baseline gap-1">
              <span className="text-3xl font-bold text-gray-900">49,000</span>
              <span className="text-gray-500">원</span>
            </div>
            <p className="text-sm text-gray-500 mt-1">
              구독 아님 · 이 파일에 대해서만 1회 결제
            </p>
          </div>

          {/* CTA 버튼 */}
          <button
            onClick={handlePurchase}
            className="w-full py-4 bg-blue-600 text-white font-semibold rounded-xl hover:bg-blue-700 transition-colors flex items-center justify-center gap-2"
          >
            <span>전체 데이터로 분석 결과 받기</span>
            <ArrowRight className="w-5 h-5" />
          </button>

          <button
            onClick={() => setShowUpgradeModal(false)}
            className="w-full py-3 text-gray-400 hover:text-gray-600 text-sm mt-2"
          >
            조금 더 둘러볼게요
          </button>
        </div>
      </div>
    </div>
  );
}
