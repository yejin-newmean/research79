import { useState, useEffect } from 'react';
import { X, Settings, RotateCcw, AlertCircle } from 'lucide-react';
import { useStore } from '../../store/useStore';
import type { LikertScaleLabels, ScaleRange } from '../../types';

interface LikertLabelEditorProps {
  isOpen: boolean;
  onClose: () => void;
  variableName?: string; // 변수별 설정일 경우
  scaleSize: number; // 5점, 7점 등
}

export function LikertLabelEditor({
  isOpen,
  onClose,
  variableName,
  scaleSize,
}: LikertLabelEditorProps) {
  const likertSettings = useStore((state) => state.likertSettings);
  const setGlobalLikertLabels = useStore((state) => state.setGlobalLikertLabels);
  const setVariableLikertLabels = useStore((state) => state.setVariableLikertLabels);
  const clearVariableLikertLabels = useStore((state) => state.clearVariableLikertLabels);
  const setVariableScaleRange = useStore((state) => state.setVariableScaleRange);
  const clearVariableScaleRange = useStore((state) => state.clearVariableScaleRange);

  const [labels, setLabels] = useState<LikertScaleLabels>({});
  const [scaleRange, setScaleRange] = useState<ScaleRange>({ min: 1, max: scaleSize });
  const [isVariableMode, setIsVariableMode] = useState(!!variableName);

  // 현재 설정 로드
  useEffect(() => {
    if (isOpen) {
      let currentLabels: LikertScaleLabels = {};

      if (variableName && likertSettings.variableLabels[variableName]) {
        // 변수별 설정이 있으면 사용
        currentLabels = { ...likertSettings.variableLabels[variableName] };
        setIsVariableMode(true);
      } else if (likertSettings.globalDefaults[scaleSize]) {
        // 전역 기본 설정 사용
        currentLabels = { ...likertSettings.globalDefaults[scaleSize] };
        setIsVariableMode(!!variableName);
      } else {
        // 빈 라벨로 초기화
        for (let i = 1; i <= scaleSize; i++) {
          currentLabels[i] = '';
        }
      }

      setLabels(currentLabels);

      // 척도 범위 로드
      if (variableName && likertSettings.variableScaleRanges[variableName]) {
        setScaleRange(likertSettings.variableScaleRanges[variableName]);
      } else {
        // 기본 범위 (1 ~ scaleSize)
        setScaleRange({ min: 1, max: scaleSize });
      }
    }
  }, [isOpen, variableName, scaleSize, likertSettings]);

  const handleLabelChange = (point: number, value: string) => {
    setLabels((prev) => ({
      ...prev,
      [point]: value,
    }));
  };

  const handleScaleRangeChange = (field: 'min' | 'max', value: string) => {
    const numValue = parseInt(value) || 0;
    setScaleRange((prev) => ({
      ...prev,
      [field]: numValue,
    }));
  };

  const handleSave = () => {
    if (isVariableMode && variableName) {
      setVariableLikertLabels(variableName, labels);
      // 척도 범위도 저장
      setVariableScaleRange(variableName, scaleRange);
    } else {
      setGlobalLikertLabels(scaleSize, labels);
    }
    onClose();
  };

  const handleReset = () => {
    if (variableName) {
      clearVariableLikertLabels(variableName);
      clearVariableScaleRange(variableName);
      // 전역 기본값으로 다시 로드
      if (likertSettings.globalDefaults[scaleSize]) {
        setLabels({ ...likertSettings.globalDefaults[scaleSize] });
      }
      setScaleRange({ min: 1, max: scaleSize });
      setIsVariableMode(false);
    }
  };

  const handleUseGlobalDefaults = () => {
    if (likertSettings.globalDefaults[scaleSize]) {
      setLabels({ ...likertSettings.globalDefaults[scaleSize] });
    }
  };

  if (!isOpen) return null;

  const hasVariableOverride = variableName && (
    likertSettings.variableLabels[variableName] ||
    likertSettings.variableScaleRanges[variableName]
  );

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
      <div className="bg-white rounded-xl shadow-xl w-full max-w-md mx-4">
        {/* 헤더 */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-200">
          <div className="flex items-center gap-2">
            <Settings className="w-5 h-5 text-gray-600" />
            <h3 className="font-semibold text-gray-800">
              리커트 척도 설정
            </h3>
          </div>
          <button
            onClick={onClose}
            className="p-1 hover:bg-gray-100 rounded-full transition-colors"
          >
            <X className="w-5 h-5 text-gray-500" />
          </button>
        </div>

        {/* 설정 모드 선택 */}
        {variableName && (
          <div className="px-6 py-3 bg-gray-50 border-b border-gray-200">
            <p className="text-sm text-gray-600 mb-2">
              <span className="font-medium">'{variableName}'</span> 변수
            </p>
            <div className="flex gap-2">
              <button
                onClick={() => setIsVariableMode(false)}
                className={`px-3 py-1.5 text-xs rounded-md transition-colors ${
                  !isVariableMode
                    ? 'bg-blue-600 text-white'
                    : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
                }`}
              >
                전역 설정 사용
              </button>
              <button
                onClick={() => setIsVariableMode(true)}
                className={`px-3 py-1.5 text-xs rounded-md transition-colors ${
                  isVariableMode
                    ? 'bg-blue-600 text-white'
                    : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
                }`}
              >
                이 변수만 설정
              </button>
            </div>
            {hasVariableOverride && (
              <button
                onClick={handleReset}
                className="mt-2 flex items-center gap-1 text-xs text-amber-600 hover:text-amber-700"
              >
                <RotateCcw className="w-3 h-3" />
                변수별 설정 초기화 (전역 설정 사용)
              </button>
            )}
          </div>
        )}

        {/* 설정 내용 */}
        <div className="px-6 py-4 space-y-4 max-h-[450px] overflow-y-auto">
          {/* 척도 범위 설정 */}
          {variableName && isVariableMode && (
            <div className="p-4 bg-amber-50 rounded-lg border border-amber-200">
              <div className="flex items-start gap-2 mb-3">
                <AlertCircle className="w-4 h-4 text-amber-600 flex-shrink-0 mt-0.5" />
                <div className="text-sm text-amber-800">
                  <strong>척도 범위</strong>를 설정하면 이 범위 밖의 값은 이상치로 표시됩니다.
                </div>
              </div>
              <div className="flex items-center gap-3">
                <label className="text-sm text-gray-700">유효 범위:</label>
                <input
                  type="number"
                  value={scaleRange.min}
                  onChange={(e) => handleScaleRangeChange('min', e.target.value)}
                  className="w-16 px-2 py-1 border border-gray-300 rounded text-sm text-center focus:outline-none focus:ring-2 focus:ring-amber-500"
                  min={0}
                  max={scaleRange.max - 1}
                />
                <span className="text-gray-500">~</span>
                <input
                  type="number"
                  value={scaleRange.max}
                  onChange={(e) => handleScaleRangeChange('max', e.target.value)}
                  className="w-16 px-2 py-1 border border-gray-300 rounded text-sm text-center focus:outline-none focus:ring-2 focus:ring-amber-500"
                  min={scaleRange.min + 1}
                  max={100}
                />
                <span className="text-xs text-gray-500">(예: 1~5, 1~7)</span>
              </div>
            </div>
          )}

          {/* 라벨 입력 */}
          <div>
            <div className="flex items-center justify-between mb-3">
              <p className="text-sm font-medium text-gray-700">
                척도 라벨 (선택사항)
              </p>
              {!variableName && (
                <span className="text-xs text-gray-500">
                  (전역 기본 설정)
                </span>
              )}
            </div>

            <div className="space-y-2">
              {Array.from({ length: scaleSize }, (_, i) => i + 1).map((point) => (
                <div key={point} className="flex items-center gap-3">
                  <span className="w-8 h-8 flex items-center justify-center bg-blue-100 text-blue-700 font-medium rounded-lg text-sm">
                    {point}
                  </span>
                  <input
                    type="text"
                    value={labels[point] || ''}
                    onChange={(e) => handleLabelChange(point, e.target.value)}
                    placeholder={`${point}점 라벨`}
                    className="flex-1 px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    disabled={!isVariableMode && variableName !== undefined}
                  />
                </div>
              ))}
            </div>

            {variableName && !isVariableMode && (
              <p className="text-xs text-gray-500 mt-2">
                * 전역 설정을 수정하려면 상단의 설정 버튼에서 변경하세요.
              </p>
            )}
          </div>
        </div>

        {/* 푸터 */}
        <div className="flex items-center justify-between px-6 py-4 border-t border-gray-200 bg-gray-50 rounded-b-xl">
          <button
            onClick={handleUseGlobalDefaults}
            className="text-sm text-gray-600 hover:text-gray-800"
          >
            기본 라벨 불러오기
          </button>
          <div className="flex gap-2">
            <button
              onClick={onClose}
              className="px-4 py-2 text-sm text-gray-600 hover:bg-gray-200 rounded-lg transition-colors"
            >
              취소
            </button>
            <button
              onClick={handleSave}
              className="px-4 py-2 text-sm bg-blue-600 text-white hover:bg-blue-700 rounded-lg transition-colors"
              disabled={!isVariableMode && variableName !== undefined}
            >
              저장
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

// 전역 설정용 버튼 컴포넌트
interface LikertSettingsButtonProps {
  scaleSize?: number;
}

export function LikertSettingsButton({ scaleSize = 5 }: LikertSettingsButtonProps) {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <>
      <button
        onClick={() => setIsOpen(true)}
        className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-gray-600 bg-gray-100 hover:bg-gray-200 rounded-md transition-colors"
        title="리커트 척도 라벨 설정"
      >
        <Settings className="w-3.5 h-3.5" />
        리커트 라벨 설정
      </button>
      <LikertLabelEditor
        isOpen={isOpen}
        onClose={() => setIsOpen(false)}
        scaleSize={scaleSize}
      />
    </>
  );
}
