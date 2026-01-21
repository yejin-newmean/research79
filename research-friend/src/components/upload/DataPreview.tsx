import { useState } from 'react';
import { ChevronDown, AlertTriangle } from 'lucide-react';
import { useStore } from '../../store/useStore';
import type { VariableType } from '../../types';

const TYPE_LABELS: Record<VariableType, string> = {
  categorical: '범주형',
  continuous: '연속형',
  text: '텍스트',
};

const TYPE_DESCRIPTIONS: Record<VariableType, string> = {
  categorical: '성별, 연령대 등 구분되는 그룹',
  continuous: '점수, 척도 등 연속적인 숫자',
  text: '주관식 응답 등 텍스트',
};

export function DataPreview() {
  const dataset = useStore((state) => state.dataset);
  const updateVariableType = useStore((state) => state.updateVariableType);
  const isPreviewMode = useStore((state) => state.isPreviewMode);

  if (!dataset) return null;

  const previewRows = dataset.rows.slice(0, 10);

  return (
    <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
      {/* 헤더 */}
      <div className="px-6 py-4 border-b border-gray-200 bg-gray-50">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-lg font-semibold text-gray-800">
              데이터 미리보기
            </h3>
            <p className="text-sm text-gray-600 mt-1">
              총 <span className="font-medium">{dataset.totalRows}개</span>의 응답
              {isPreviewMode && (
                <span className="text-amber-600 ml-2">
                  (미리보기: 80%인 {Math.floor(dataset.totalRows * 0.8)}개 사용)
                </span>
              )}
            </p>
          </div>
        </div>
      </div>

      {/* 테이블 */}
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="bg-gray-50 border-b border-gray-200">
            <tr>
              <th className="px-4 py-3 text-left text-gray-500 font-medium w-12">
                #
              </th>
              {dataset.variables.map((variable) => (
                <th
                  key={variable.name}
                  className={`px-4 py-3 text-left min-w-[150px] ${variable.isMetadata ? 'bg-gray-100' : ''}`}
                >
                  <div className="space-y-2">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-mono text-gray-400 bg-gray-100 px-1.5 py-0.5 rounded">
                        {variable.columnLetter}열
                      </span>
                      {variable.isMetadata && (
                        <span className="text-xs bg-gray-200 text-gray-500 px-1.5 py-0.5 rounded">
                          제외
                        </span>
                      )}
                    </div>
                    <div className={`font-medium truncate ${variable.isMetadata ? 'text-gray-400' : 'text-gray-800'}`}>
                      {variable.name}
                    </div>
                    {!variable.isMetadata && (
                      <VariableTypeSelect
                        type={variable.type}
                        onChange={(newType) =>
                          updateVariableType(variable.name, newType)
                        }
                      />
                    )}
                    {variable.missingCount > 0 && (
                      <div className="flex items-center gap-1 text-amber-600 text-xs">
                        <AlertTriangle className="w-3 h-3" />
                        <span>결측 {variable.missingCount}개</span>
                      </div>
                    )}
                  </div>
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {previewRows.map((row, index) => (
              <tr key={index} className="hover:bg-gray-50">
                <td className="px-4 py-3 text-gray-400">{index + 1}</td>
                {dataset.variables.map((variable) => (
                  <td
                    key={variable.name}
                    className="px-4 py-3 text-gray-700 truncate max-w-[200px]"
                    title={String(row[variable.name] ?? '')}
                  >
                    {row[variable.name] === null || row[variable.name] === '' ? (
                      <span className="text-gray-300 italic">비어있음</span>
                    ) : (
                      String(row[variable.name])
                    )}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {dataset.rows.length > 10 && (
        <div className="px-6 py-3 bg-gray-50 border-t border-gray-200 text-center text-sm text-gray-500">
          처음 10개 행만 표시됩니다.
        </div>
      )}
    </div>
  );
}

interface VariableTypeSelectProps {
  type: VariableType;
  onChange: (type: VariableType) => void;
}

function VariableTypeSelect({ type, onChange }: VariableTypeSelectProps) {
  const [isOpen, setIsOpen] = useState(false);

  const typeColors: Record<VariableType, string> = {
    categorical: 'bg-purple-100 text-purple-700 border-purple-200',
    continuous: 'bg-blue-100 text-blue-700 border-blue-200',
    text: 'bg-gray-100 text-gray-700 border-gray-200',
  };

  return (
    <div className="relative">
      <button
        onClick={() => setIsOpen(!isOpen)}
        className={`
          inline-flex items-center gap-1 px-2 py-1 rounded border text-xs font-medium
          ${typeColors[type]}
          hover:opacity-80 transition-opacity
        `}
      >
        {TYPE_LABELS[type]}
        <ChevronDown className="w-3 h-3" />
      </button>

      {isOpen && (
        <>
          <div
            className="fixed inset-0 z-10"
            onClick={() => setIsOpen(false)}
          />
          <div className="absolute top-full left-0 mt-1 z-20 bg-white rounded-lg shadow-lg border border-gray-200 py-1 min-w-[160px]">
            {(Object.keys(TYPE_LABELS) as VariableType[]).map((t) => (
              <button
                key={t}
                onClick={() => {
                  onChange(t);
                  setIsOpen(false);
                }}
                className={`
                  w-full px-3 py-2 text-left text-sm hover:bg-gray-50
                  ${t === type ? 'bg-gray-50' : ''}
                `}
              >
                <div className="font-medium text-gray-800">{TYPE_LABELS[t]}</div>
                <div className="text-xs text-gray-500">{TYPE_DESCRIPTIONS[t]}</div>
              </button>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
