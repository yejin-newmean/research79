import { useMemo } from 'react';
import { Table2, Rows3, Columns3, Percent, Hash, LayoutGrid } from 'lucide-react';
import { useStore } from '../../store/useStore';

export function PivotTableSelector() {
  const sampledDataset = useStore((s) => s.sampledDataset);
  const pivotRowVar = useStore((s) => s.pivotRowVar);
  const pivotColVar = useStore((s) => s.pivotColVar);
  const pivotDisplayMode = useStore((s) => s.pivotDisplayMode);
  const setPivotRowVar = useStore((s) => s.setPivotRowVar);
  const setPivotColVar = useStore((s) => s.setPivotColVar);
  const setPivotDisplayMode = useStore((s) => s.setPivotDisplayMode);
  const resetPivotSettings = useStore((s) => s.resetPivotSettings);

  // 범주형 변수 목록 (피벗 테이블에 사용 가능한)
  const categoricalVars = useMemo(() => {
    if (!sampledDataset) return [];

    return sampledDataset.variables.filter((v) => {
      if (v.isMetadata || v.type === 'text') return false;
      return v.type === 'categorical' || v.questionType === 'multiple-choice' || v.questionType === 'dichotomous';
    }).map((v) => {
      // 짧은 이름 생성
      const withoutNumber = v.name.replace(/^\d+[\.\)\s]+/, '').trim();
      const koreanKeywords = ['성별', '나이', '연령', '학년', '학력', '직업', '전공', '지역', '흡연', '음주'];
      let shortName = withoutNumber;
      for (const kw of koreanKeywords) {
        if (withoutNumber.includes(kw)) {
          shortName = kw;
          break;
        }
      }
      if (shortName === withoutNumber && shortName.length > 15) {
        shortName = shortName.slice(0, 15) + '...';
      }

      // 고유값 개수 계산
      const uniqueValues = new Set(v.values.filter((val) => val !== null && val !== '' && val !== undefined));

      return {
        name: v.name,
        shortName,
        uniqueCount: uniqueValues.size,
      };
    });
  }, [sampledDataset]);

  return (
    <div className="space-y-4">
      {/* 피벗 테이블 헤더 */}
      <div className="flex items-center gap-2">
        <Table2 className="w-4 h-4 text-gray-500" />
        <h3 className="text-sm font-semibold text-gray-600">피벗 테이블 설정</h3>
      </div>

      {/* 행 변수 선택 */}
      <div className="space-y-2">
        <div className="flex items-center gap-2 text-xs text-gray-500">
          <Rows3 className="w-3.5 h-3.5" />
          <span>행 변수</span>
        </div>
        <select
          value={pivotRowVar || ''}
          onChange={(e) => setPivotRowVar(e.target.value || null)}
          className="w-full px-3 py-2 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 bg-white"
        >
          <option value="">선택하세요...</option>
          {categoricalVars.map((v) => (
            <option key={v.name} value={v.name} disabled={v.name === pivotColVar}>
              {v.shortName} ({v.uniqueCount}개)
            </option>
          ))}
        </select>
      </div>

      {/* 열 변수 선택 */}
      <div className="space-y-2">
        <div className="flex items-center gap-2 text-xs text-gray-500">
          <Columns3 className="w-3.5 h-3.5" />
          <span>열 변수 (교차표)</span>
        </div>
        <select
          value={pivotColVar || ''}
          onChange={(e) => setPivotColVar(e.target.value || null)}
          className="w-full px-3 py-2 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 bg-white"
        >
          <option value="">선택 안함</option>
          {categoricalVars.map((v) => (
            <option key={v.name} value={v.name} disabled={v.name === pivotRowVar}>
              {v.shortName} ({v.uniqueCount}개)
            </option>
          ))}
        </select>
      </div>

      {/* 표시 모드 */}
      <div className="space-y-2">
        <div className="flex items-center gap-2 text-xs text-gray-500">
          <LayoutGrid className="w-3.5 h-3.5" />
          <span>표시 형식</span>
        </div>
        <div className="flex gap-1">
          <button
            onClick={() => setPivotDisplayMode('count')}
            className={`flex-1 flex items-center justify-center gap-1 px-2 py-1.5 text-xs rounded-lg border transition-colors ${
              pivotDisplayMode === 'count'
                ? 'bg-blue-50 border-blue-300 text-blue-700'
                : 'bg-white border-gray-200 text-gray-600 hover:bg-gray-50'
            }`}
          >
            <Hash className="w-3 h-3" />
            빈도
          </button>
          <button
            onClick={() => setPivotDisplayMode('percentage')}
            className={`flex-1 flex items-center justify-center gap-1 px-2 py-1.5 text-xs rounded-lg border transition-colors ${
              pivotDisplayMode === 'percentage'
                ? 'bg-blue-50 border-blue-300 text-blue-700'
                : 'bg-white border-gray-200 text-gray-600 hover:bg-gray-50'
            }`}
          >
            <Percent className="w-3 h-3" />
            비율
          </button>
          <button
            onClick={() => setPivotDisplayMode('both')}
            className={`flex-1 flex items-center justify-center gap-1 px-2 py-1.5 text-xs rounded-lg border transition-colors ${
              pivotDisplayMode === 'both'
                ? 'bg-blue-50 border-blue-300 text-blue-700'
                : 'bg-white border-gray-200 text-gray-600 hover:bg-gray-50'
            }`}
          >
            모두
          </button>
        </div>
      </div>

      {/* 선택 상태 요약 */}
      {(pivotRowVar || pivotColVar) && (
        <div className="p-3 bg-blue-50 rounded-lg border border-blue-200">
          <div className="text-xs text-blue-700 space-y-1">
            {pivotRowVar && (
              <div className="flex items-center gap-1">
                <Rows3 className="w-3 h-3" />
                <span>행: {categoricalVars.find((v) => v.name === pivotRowVar)?.shortName}</span>
              </div>
            )}
            {pivotColVar && (
              <div className="flex items-center gap-1">
                <Columns3 className="w-3 h-3" />
                <span>열: {categoricalVars.find((v) => v.name === pivotColVar)?.shortName}</span>
              </div>
            )}
          </div>
        </div>
      )}

      {/* 초기화 버튼 */}
      {(pivotRowVar || pivotColVar) && (
        <button
          onClick={resetPivotSettings}
          className="w-full px-3 py-2 text-xs text-gray-500 hover:text-gray-700 hover:bg-gray-100 rounded-lg transition-colors"
        >
          설정 초기화
        </button>
      )}
    </div>
  );
}
