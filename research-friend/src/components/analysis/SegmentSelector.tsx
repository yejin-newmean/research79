import { useMemo } from 'react';
import { Filter, X, Info } from 'lucide-react';
import { useStore } from '../../store/useStore';

// 리커트 척도 여부 판단
function isLikertScale(values: string[]): boolean {
  if (values.length === 0) return false;
  return values.every((v) => {
    const num = parseFloat(v);
    return !isNaN(num) && isFinite(num);
  });
}

export function SegmentSelector() {
  const sampledDataset = useStore((s) => s.sampledDataset);
  const segmentVariable = useStore((s) => s.segmentVariable);
  const segmentVisibleCategories = useStore((s) => s.segmentVisibleCategories);
  const setSegmentVariable = useStore((s) => s.setSegmentVariable);
  const toggleSegmentCategory = useStore((s) => s.toggleSegmentCategory);

  // 세그먼트 분석에 사용 가능한 범주형 변수 목록
  const segmentableVariables = useMemo(() => {
    if (!sampledDataset) return [];

    return sampledDataset.variables.filter((v) => {
      if (v.isMetadata) return false;
      // 범주형 변수만 (고유값 2~15개)
      const uniqueValues = new Set(v.values.filter((val) => val !== null && val !== '' && val !== undefined));
      const uniqueCount = uniqueValues.size;
      return uniqueCount >= 2 && uniqueCount <= 15;
    }).map((v) => {
      const categories = Array.from(new Set(v.values.filter((val) => val !== null && val !== '' && val !== undefined))).map(String);
      // 리커트 척도인 경우 숫자 오름차순 정렬
      if (isLikertScale(categories)) {
        categories.sort((a, b) => parseFloat(a) - parseFloat(b));
      }
      return {
        name: v.name,
        categories,
      };
    });
  }, [sampledDataset]);

  // 선택된 세그먼트 변수의 범주 목록
  const selectedSegmentInfo = useMemo(() => {
    if (!segmentVariable) return null;
    return segmentableVariables.find((v) => v.name === segmentVariable) || null;
  }, [segmentVariable, segmentableVariables]);

  if (!sampledDataset) return null;

  return (
    <div className="space-y-4">
      {/* 설명 */}
      <div className="p-3 bg-purple-50 rounded-lg border border-purple-200">
        <div className="flex items-start gap-2">
          <Filter className="w-4 h-4 text-purple-600 flex-shrink-0 mt-0.5" />
          <div>
            <h3 className="text-sm font-semibold text-purple-800 mb-1">세그먼트 분석</h3>
            <p className="text-xs text-purple-700 leading-relaxed">
              특정 변수를 기준으로 그룹별 응답을 비교할 수 있어요.
              예: 성별에 따른 응답 차이 비교
            </p>
          </div>
        </div>
      </div>

      {/* 세그먼트 변수 선택 */}
      <div>
        <div className="flex items-center justify-between mb-2">
          <label className="text-sm font-medium text-gray-700">기준 변수</label>
          {segmentVariable && (
            <button
              onClick={() => setSegmentVariable(null)}
              className="flex items-center gap-1 text-xs text-gray-500 hover:text-red-600 transition-colors"
            >
              <X className="w-3 h-3" />
              초기화
            </button>
          )}
        </div>
        <select
          value={segmentVariable || ''}
          onChange={(e) => setSegmentVariable(e.target.value || null)}
          className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-purple-500 bg-white"
        >
          <option value="">세그먼트 없음 (전체 데이터)</option>
          {segmentableVariables.map((v) => (
            <option key={v.name} value={v.name}>
              {v.name} ({v.categories.length}개 범주)
            </option>
          ))}
        </select>
      </div>

      {/* 선택된 세그먼트의 범주 선택 */}
      {selectedSegmentInfo && (
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            표시할 범주 선택
          </label>
          <div className="flex flex-wrap gap-2">
            {selectedSegmentInfo.categories.map((cat) => {
              const isVisible = segmentVisibleCategories.includes(cat);
              return (
                <button
                  key={cat}
                  onClick={() => toggleSegmentCategory(cat)}
                  className={`px-3 py-1.5 text-xs rounded-full border transition-colors ${
                    isVisible
                      ? 'bg-purple-100 border-purple-300 text-purple-700'
                      : 'bg-gray-100 border-gray-300 text-gray-500 hover:bg-gray-200'
                  }`}
                >
                  {cat}
                </button>
              );
            })}
          </div>
          <p className="mt-2 text-xs text-gray-500">
            선택한 범주별로 응답 비율을 비교합니다.
          </p>
        </div>
      )}

      {/* 안내 */}
      {!segmentVariable && (
        <div className="flex items-start gap-2 p-3 bg-gray-50 rounded-lg">
          <Info className="w-4 h-4 text-gray-400 flex-shrink-0 mt-0.5" />
          <p className="text-xs text-gray-500">
            세그먼트를 선택하지 않으면 전체 데이터의 빈도 분포를 표시합니다.
          </p>
        </div>
      )}
    </div>
  );
}
