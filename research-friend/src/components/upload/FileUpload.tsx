import { useCallback, useState } from 'react';
import { Upload, FileSpreadsheet, AlertCircle, PlayCircle } from 'lucide-react';
import { parseFile } from '../../utils/dataParser';
import { loadSampleData } from '../../utils/sampleData';
import { useStore } from '../../store/useStore';

export function FileUpload() {
  const [isDragOver, setIsDragOver] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const setDataset = useStore((state) => state.setDataset);

  const handleFile = useCallback(
    async (file: File) => {
      setError(null);
      setIsLoading(true);

      try {
        const dataset = await parseFile(file);
        setDataset(dataset);
      } catch (err) {
        setError(err instanceof Error ? err.message : '파일을 읽는 중 오류가 발생했습니다.');
      } finally {
        setIsLoading(false);
      }
    },
    [setDataset]
  );

  const handleDrop = useCallback(
    (e: React.DragEvent<HTMLDivElement>) => {
      e.preventDefault();
      setIsDragOver(false);

      const files = e.dataTransfer.files;
      if (files.length > 0) {
        handleFile(files[0]);
      }
    },
    [handleFile]
  );

  const handleDragOver = useCallback((e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragOver(true);
  }, []);

  const handleDragLeave = useCallback((e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragOver(false);
  }, []);

  const handleInputChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const files = e.target.files;
      if (files && files.length > 0) {
        handleFile(files[0]);
      }
    },
    [handleFile]
  );

  const handleLoadSample = useCallback(async () => {
    setError(null);
    setIsLoading(true);
    try {
      const dataset = await loadSampleData();
      setDataset(dataset);
    } catch (err) {
      setError(err instanceof Error ? err.message : '샘플 데이터를 불러오는 중 오류가 발생했습니다.');
    } finally {
      setIsLoading(false);
    }
  }, [setDataset]);

  return (
    <div className="w-full max-w-2xl mx-auto">
      <div
        onDrop={handleDrop}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        className={`
          relative border-2 border-dashed rounded-2xl p-14
          transition-all duration-200 cursor-pointer
          ${isDragOver
            ? 'border-blue-500 bg-blue-50'
            : 'border-gray-300 bg-white hover:border-gray-400 hover:bg-gray-50'
          }
          ${isLoading ? 'opacity-50 pointer-events-none' : ''}
        `}
      >
        <input
          type="file"
          accept=".csv,.xlsx,.xls"
          onChange={handleInputChange}
          className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
          disabled={isLoading}
        />

        <div className="flex flex-col items-center text-center">
          {isLoading ? (
            <>
              <div className="w-16 h-16 border-4 border-blue-500 border-t-transparent rounded-full animate-spin mb-4" />
              <p className="text-lg text-gray-600">파일을 분석하고 있어요...</p>
            </>
          ) : (
            <>
              <div className="w-20 h-20 bg-blue-50 rounded-full flex items-center justify-center mb-4">
                {isDragOver ? (
                  <FileSpreadsheet className="w-10 h-10 text-blue-600" />
                ) : (
                  <Upload className="w-10 h-10 text-blue-600" />
                )}
              </div>
              <p className="text-lg font-semibold text-gray-900 mb-2">
                파일을 여기에 드래그하거나 클릭해서 업로드하세요
              </p>
              <p className="text-sm text-gray-400">
                지원 형식: CSV, Excel (.xlsx, .xls)
              </p>
            </>
          )}
        </div>
      </div>

      <button
        onClick={handleLoadSample}
        disabled={isLoading}
        className="mt-3 w-full flex items-center justify-center gap-2 py-3 text-sm text-blue-600 hover:text-blue-700 hover:bg-blue-50 rounded-lg transition-colors cursor-pointer disabled:opacity-50 disabled:pointer-events-none"
      >
        <PlayCircle className="w-4 h-4" />
        파일 없이 샘플 데이터로 체험하기
      </button>

      {error && (
        <div className="mt-4 p-4 bg-red-50 border border-red-200 rounded-lg flex items-start gap-3">
          <AlertCircle className="w-5 h-5 text-red-500 flex-shrink-0 mt-0.5" />
          <p className="text-red-700">{error}</p>
        </div>
      )}
    </div>
  );
}
