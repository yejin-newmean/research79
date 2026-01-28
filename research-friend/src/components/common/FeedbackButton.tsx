import { useState } from 'react';
import { Microscope, X, Send, CheckCircle } from 'lucide-react';

export function FeedbackButton() {
  const [isOpen, setIsOpen] = useState(false);
  const [message, setMessage] = useState('');
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = () => {
    if (!message.trim()) return;

    // TODO: 백엔드 연동 시 API 호출로 교체
    console.log('[피드백]', message);

    setMessage('');
    setSubmitted(true);
    setTimeout(() => {
      setSubmitted(false);
      setIsOpen(false);
    }, 2000);
  };

  return (
    <>
      {/* 패널 */}
      {isOpen && (
        <div className="fixed bottom-24 right-6 z-50 w-80 bg-white rounded-2xl shadow-2xl border border-gray-100 overflow-hidden">
          {/* 헤더 */}
          <div className="bg-blue-600 px-5 py-4 flex items-center justify-between">
            <div className="flex items-center gap-2.5 text-white">
              <Microscope className="w-5 h-5" />
              <span className="font-semibold text-sm">연구친구에게 물어보기</span>
            </div>
            <button
              onClick={() => setIsOpen(false)}
              className="text-white/70 hover:text-white transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* 본문 */}
          <div className="p-4">
            {submitted ? (
              <div className="flex flex-col items-center py-6 text-center">
                <CheckCircle className="w-10 h-10 text-green-500 mb-3" />
                <p className="font-medium text-gray-900 mb-1">감사합니다!</p>
                <p className="text-sm text-gray-500">
                  소중한 의견 잘 전달받았어요.
                </p>
              </div>
            ) : (
              <>
                <p className="text-sm text-gray-500 mb-3">
                  사용 중 궁금한 점이나 개선 의견을 자유롭게 남겨주세요.
                </p>
                <textarea
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder="예: 상관분석 결과를 어떻게 해석하나요?"
                  className="w-full h-28 px-3 py-2.5 text-sm border border-gray-200 rounded-xl resize-none focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent placeholder:text-gray-400"
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) {
                      handleSubmit();
                    }
                  }}
                />
                <div className="flex items-center justify-between mt-3">
                  <span className="text-xs text-gray-400">
                    Ctrl+Enter로 전송
                  </span>
                  <button
                    onClick={handleSubmit}
                    disabled={!message.trim()}
                    className="flex items-center gap-1.5 px-4 py-2.5 bg-blue-600 text-white text-sm font-medium rounded-lg hover:bg-blue-700 transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
                  >
                    <Send className="w-3.5 h-3.5" />
                    보내기
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      )}

      {/* 플로팅 버튼 */}
      <button
        onClick={() => {
          setIsOpen(!isOpen);
          setSubmitted(false);
        }}
        className={`fixed bottom-6 right-6 z-50 w-14 h-14 rounded-full shadow-lg flex items-center justify-center transition-all hover:scale-110 ${
          isOpen
            ? 'bg-gray-600 hover:bg-gray-700'
            : 'bg-blue-600 hover:bg-blue-700'
        }`}
        title="질문 / 의견 보내기"
      >
        {isOpen ? (
          <X className="w-6 h-6 text-white" />
        ) : (
          <Microscope className="w-6 h-6 text-white" />
        )}
      </button>
    </>
  );
}
