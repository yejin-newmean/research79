import { useEffect } from 'react';
import { GoogleOAuthProvider } from '@react-oauth/google';
import { useStore } from './store/useStore';
import { Header } from './components/common/Header';
import { AnalysisNav } from './components/common/AnalysisNav';
import { UpgradeModal } from './components/common/UpgradeModal';
import { HelpModal } from './components/common/HelpModal';
import { FileUpload } from './components/upload/FileUpload';
import { DataPreview } from './components/upload/DataPreview';
import { Sidebar } from './components/analysis/Sidebar';
import { AnalysisPanel } from './components/analysis/AnalysisPanel';
import { LandingPage } from './components/landing/LandingPage';
import { FeedbackButton } from './components/common/FeedbackButton';
import { Lightbulb, ArrowRight } from 'lucide-react';

const GOOGLE_CLIENT_ID = import.meta.env.VITE_GOOGLE_CLIENT_ID || '';

function AppContent() {
  const showLanding = useStore((state) => state.showLanding);
  const setShowLanding = useStore((state) => state.setShowLanding);
  const dataset = useStore((state) => state.dataset);
  const currentAnalysis = useStore((state) => state.currentAnalysis);
  const setShowHelpModal = useStore((state) => state.setShowHelpModal);

  const handleStartFromLanding = () => {
    setShowLanding(false);
  };

  // 파일 업로드 시 랜딩 종료
  useEffect(() => {
    if (dataset && showLanding) {
      setShowLanding(false);
    }
  }, [dataset, showLanding, setShowLanding]);

  // 랜딩 페이지 표시
  if (showLanding && !dataset) {
    return (
      <>
        <LandingPage onStart={handleStartFromLanding} />
        <FeedbackButton />
      </>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col">
      {/* 헤더 */}
      <Header />

      {/* 메인 컨텐츠 */}
      <main className="flex-1 flex flex-col">
        {!dataset ? (
          // 업로드 화면
          <div className="flex-1 flex flex-col items-center justify-center p-8">
            <div className="text-center mb-8">
              <h2 className="text-3xl font-bold text-gray-900 mb-2">
                설문 데이터를 분석해보세요
              </h2>
              <p className="text-gray-500 text-lg">
                파일을 업로드하면 자동으로 데이터를 분석하고 결과를 제공해드려요.
              </p>
            </div>

            <FileUpload />

            {/* 튜토리얼 링크 */}
            <div className="mt-8 flex items-center gap-2 text-blue-600 hover:text-blue-700 cursor-pointer"
              onClick={() => setShowHelpModal(true)}
            >
              <Lightbulb className="w-5 h-5" />
              <span>처음 사용하시나요? 도움말 보기</span>
              <ArrowRight className="w-4 h-4" />
            </div>
          </div>
        ) : (
          // 분석 화면
          <div className="flex-1 flex flex-col">
            {/* 분석 선택 네비게이션 */}
            <AnalysisNav />

            {/* 데이터 미리보기 (접을 수 있음) */}
            <div className="border-b border-gray-200 bg-white">
              <details className="group">
                <summary className="px-8 py-3 cursor-pointer flex items-center justify-between hover:bg-gray-50">
                  <span className="text-sm font-medium text-gray-600">
                    📊 데이터 미리보기
                    <span className="ml-2 text-gray-400">
                      ({dataset.fileName} - {dataset.totalRows}개 응답)
                    </span>
                  </span>
                  <span className="text-gray-400 group-open:rotate-180 transition-transform text-xs">
                    ▼
                  </span>
                </summary>
                <div className="px-8 pb-4">
                  <DataPreview />
                </div>
              </details>
            </div>

            {/* 분석 영역 */}
            <div className="flex-1 flex overflow-hidden">
              {currentAnalysis !== 'dataOverview' && <Sidebar />}
              <AnalysisPanel />
            </div>
          </div>
        )}
      </main>

      {/* 모달 */}
      <UpgradeModal />
      <HelpModal />

      {/* 플로팅 피드백 버튼 */}
      <FeedbackButton />
    </div>
  );
}

function App() {
  return (
    <GoogleOAuthProvider clientId={GOOGLE_CLIENT_ID}>
      <AppContent />
    </GoogleOAuthProvider>
  );
}

export default App;
