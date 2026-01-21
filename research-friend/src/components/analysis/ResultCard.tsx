import { useRef } from 'react';
import { Copy, Download, AlertTriangle, Lock } from 'lucide-react';
import html2canvas from 'html2canvas';
import { useStore } from '../../store/useStore';

interface ResultCardProps {
  title: string;
  isPreviewMode: boolean;
  children: React.ReactNode;
  id?: string; // 스크롤 타겟용 ID
}

export function ResultCard({ title, isPreviewMode, children, id }: ResultCardProps) {
  const cardRef = useRef<HTMLDivElement>(null);
  const userStatus = useStore((state) => state.userStatus);
  const setShowUpgradeModal = useStore((state) => state.setShowUpgradeModal);

  const handleCopy = async () => {
    if (userStatus !== 'premium') {
      setShowUpgradeModal(true);
      return;
    }

    if (cardRef.current) {
      try {
        const canvas = await html2canvas(cardRef.current, {
          backgroundColor: '#ffffff',
          scale: 2,
        });
        canvas.toBlob((blob) => {
          if (blob) {
            navigator.clipboard.write([
              new ClipboardItem({ 'image/png': blob }),
            ]);
            alert('클립보드에 복사되었습니다!');
          }
        });
      } catch (err) {
        console.error('복사 실패:', err);
      }
    }
  };

  const handleDownload = async () => {
    if (userStatus !== 'premium') {
      setShowUpgradeModal(true);
      return;
    }

    if (cardRef.current) {
      try {
        const canvas = await html2canvas(cardRef.current, {
          backgroundColor: '#ffffff',
          scale: 3, // 300dpi 품질
        });
        const link = document.createElement('a');
        link.download = `${title.replace(/[^a-zA-Z0-9가-힣]/g, '_')}.png`;
        link.href = canvas.toDataURL('image/png');
        link.click();
      } catch (err) {
        console.error('다운로드 실패:', err);
      }
    }
  };

  return (
    <div id={id} className="bg-white rounded-lg shadow-sm border border-gray-200 overflow-hidden">
      {/* 헤더 */}
      <div className="px-4 py-3 border-b border-gray-100 bg-gray-50 flex items-center justify-between">
        <h3 className="text-base font-semibold text-gray-800">{title}</h3>
        <div className="flex items-center gap-2">
          <button
            onClick={handleCopy}
            className={`
              flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-medium transition-colors
              ${userStatus === 'premium'
                ? 'bg-white border border-gray-200 text-gray-700 hover:bg-gray-50'
                : 'bg-gray-100 text-gray-400 cursor-not-allowed'
              }
            `}
            title={userStatus !== 'premium' ? '유료 회원 전용' : '클립보드에 복사'}
          >
            {userStatus !== 'premium' && <Lock className="w-3.5 h-3.5" />}
            <Copy className="w-4 h-4" />
            <span>복사</span>
          </button>
          <button
            onClick={handleDownload}
            className={`
              flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-medium transition-colors
              ${userStatus === 'premium'
                ? 'bg-blue-600 text-white hover:bg-blue-700'
                : 'bg-gray-100 text-gray-400 cursor-not-allowed'
              }
            `}
            title={userStatus !== 'premium' ? '유료 회원 전용' : 'PNG로 저장'}
          >
            {userStatus !== 'premium' && <Lock className="w-3.5 h-3.5" />}
            <Download className="w-4 h-4" />
            <span>PNG 저장</span>
          </button>
        </div>
      </div>

      {/* 미리보기 경고 */}
      {isPreviewMode && (
        <div className="px-4 py-2.5 bg-amber-50 border-b border-amber-100 flex items-center gap-2">
          <AlertTriangle className="w-4 h-4 text-amber-600 flex-shrink-0" />
          <span className="text-sm text-amber-700">
            미리보기 모드: 데이터의 80%만 사용한 결과입니다
          </span>
        </div>
      )}

      {/* 내용 */}
      <div ref={cardRef} className="p-4 bg-white">
        {children}
      </div>
    </div>
  );
}
