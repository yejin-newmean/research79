import { Microscope, HelpCircle, FilePlus, Sparkles, Check, LogOut } from 'lucide-react';
import { GoogleLogin, googleLogout } from '@react-oauth/google';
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

export function Header() {
  const dataset = useStore((state) => state.dataset);
  const userStatus = useStore((state) => state.userStatus);
  const user = useStore((state) => state.user);
  const resetAll = useStore((state) => state.resetAll);
  const setShowLanding = useStore((state) => state.setShowLanding);
  const setShowUpgradeModal = useStore((state) => state.setShowUpgradeModal);
  const setShowHelpModal = useStore((state) => state.setShowHelpModal);
  const setUser = useStore((state) => state.setUser);
  const logout = useStore((state) => state.logout);

  const handleLogoClick = () => {
    resetAll();
    setShowLanding(true);
  };

  const handleGoogleSuccess = (credentialResponse: { credential?: string }) => {
    if (credentialResponse.credential) {
      const decoded = decodeJwt(credentialResponse.credential);
      if (decoded) {
        setUser(decoded);
      }
    }
  };

  const handleLogout = () => {
    googleLogout();
    logout();
  };

  return (
    <header className="h-16 bg-white border-b border-gray-200 flex items-center justify-between px-8">
      {/* 로고 - 클릭 시 랜딩 페이지로 */}
      <div
        className="flex items-center gap-3 cursor-pointer"
        onClick={handleLogoClick}
      >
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
          <div className="flex items-center gap-1.5 px-3 py-2 bg-green-100 text-green-700 rounded-full text-sm font-medium">
            <Check className="w-4 h-4" />
            전체 데이터 분석 중
          </div>
        ) : dataset ? (
          <button
            onClick={() => setShowUpgradeModal(true)}
            className="flex items-center gap-1.5 px-3 py-2 bg-blue-600 text-white rounded-lg text-sm font-medium hover:bg-blue-700 transition-colors"
          >
            <Sparkles className="w-4 h-4" />
            전체 데이터로 분석
          </button>
        ) : null}

        {/* 새 파일 버튼 */}
        {dataset && (
          <button
            onClick={resetAll}
            className="flex items-center gap-1.5 px-3 py-2 bg-gray-100 text-gray-700 rounded-lg text-sm font-medium hover:bg-gray-200 transition-colors"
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

        {/* 구분선 */}
        <div className="w-px h-8 bg-gray-200 mx-1" />

        {/* 로그인/프로필 영역 */}
        {user ? (
          <div className="flex items-center gap-2">
            <img
              src={user.picture}
              alt={user.name}
              className="w-8 h-8 rounded-full"
              referrerPolicy="no-referrer"
            />
            <span className="text-sm font-medium text-gray-700 hidden sm:inline">
              {user.name}
            </span>
            <button
              onClick={handleLogout}
              className="p-2 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded-lg transition-colors"
              title="로그아웃"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        ) : (
          <div className="flex items-center">
            <GoogleLogin
              onSuccess={handleGoogleSuccess}
              onError={() => {
                console.error('Google 로그인 실패');
              }}
              size="medium"
              text="signin"
              shape="rectangular"
              theme="outline"
            />
          </div>
        )}
      </div>
    </header>
  );
}
