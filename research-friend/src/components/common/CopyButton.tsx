import { useState } from 'react';
import { Check, Image, Table, Copy } from 'lucide-react';
import html2canvas from 'html2canvas';

interface CopyButtonProps {
  type: 'chart' | 'table';
  targetRef: React.RefObject<HTMLElement | null>;
  tableData?: { headers: string[]; rows: (string | number)[][] };
}

// 텍스트 복사 버튼
interface TextCopyButtonProps {
  text: string;
  label?: string;
}

export function TextCopyButton({ text, label = '복사' }: TextCopyButtonProps) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (error) {
      console.error('복사 실패:', error);
    }
  };

  return (
    <button
      onClick={handleCopy}
      className={`
        inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded-md
        transition-all
        ${copied
          ? 'bg-green-100 text-green-700'
          : 'bg-gray-200 text-gray-600 hover:bg-gray-300'
        }
      `}
      title="텍스트 복사"
    >
      {copied ? (
        <>
          <Check className="w-3.5 h-3.5" />
          복사됨
        </>
      ) : (
        <>
          <Copy className="w-3.5 h-3.5" />
          {label}
        </>
      )}
    </button>
  );
}

export function CopyButton({ type, targetRef, tableData }: CopyButtonProps) {
  const [copied, setCopied] = useState(false);
  const [copying, setCopying] = useState(false);

  const handleCopy = async () => {
    if (copying) return;

    try {
      setCopying(true);

      if (type === 'chart' && targetRef.current) {
        // 차트를 이미지로 복사
        const canvas = await html2canvas(targetRef.current, {
          backgroundColor: '#ffffff',
          scale: 2, // 고해상도
        });

        canvas.toBlob(async (blob) => {
          if (blob) {
            try {
              await navigator.clipboard.write([
                new ClipboardItem({ 'image/png': blob }),
              ]);
              setCopied(true);
              setTimeout(() => setCopied(false), 2000);
            } catch {
              // 이미지 클립보드 실패 시 데이터 URL로 폴백
              const dataUrl = canvas.toDataURL('image/png');
              await navigator.clipboard.writeText(dataUrl);
              setCopied(true);
              setTimeout(() => setCopied(false), 2000);
            }
          }
        }, 'image/png');
      } else if (type === 'table' && tableData) {
        // HTML 테이블 생성 (Word, hwp에서 표로 붙여넣기 가능)
        const htmlTable = `
<table style="border-collapse: collapse; width: 100%;">
  <thead>
    <tr>
      ${tableData.headers.map((h) => `<th style="border: 1px solid #000; padding: 8px; background-color: #f0f0f0; text-align: left;">${h}</th>`).join('')}
    </tr>
  </thead>
  <tbody>
    ${tableData.rows.map((row) => `
    <tr>
      ${row.map((cell, i) => `<td style="border: 1px solid #000; padding: 8px; text-align: ${i === 0 ? 'left' : 'right'};">${cell}</td>`).join('')}
    </tr>`).join('')}
  </tbody>
</table>`;

        // 탭으로 구분된 텍스트 (엑셀용 폴백)
        const headerRow = tableData.headers.join('\t');
        const dataRows = tableData.rows.map((row) => row.join('\t')).join('\n');
        const plainText = `${headerRow}\n${dataRows}`;

        try {
          // HTML과 Plain text 둘 다 클립보드에 저장 (Word/hwp는 HTML 사용, Excel은 텍스트 사용)
          const htmlBlob = new Blob([htmlTable], { type: 'text/html' });
          const textBlob = new Blob([plainText], { type: 'text/plain' });

          await navigator.clipboard.write([
            new ClipboardItem({
              'text/html': htmlBlob,
              'text/plain': textBlob,
            }),
          ]);
        } catch {
          // ClipboardItem 지원 안되면 텍스트만 복사
          await navigator.clipboard.writeText(plainText);
        }

        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
      }
    } catch (error) {
      console.error('복사 실패:', error);
    } finally {
      setCopying(false);
    }
  };

  return (
    <button
      onClick={handleCopy}
      disabled={copying}
      className={`
        inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded-md
        transition-all
        ${copied
          ? 'bg-green-100 text-green-700'
          : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
        }
        ${copying ? 'opacity-50 cursor-wait' : ''}
      `}
      title={type === 'chart' ? '차트를 이미지로 복사' : '표를 복사 (엑셀에 붙여넣기 가능)'}
    >
      {copied ? (
        <>
          <Check className="w-3.5 h-3.5" />
          복사됨
        </>
      ) : (
        <>
          {type === 'chart' ? (
            <Image className="w-3.5 h-3.5" />
          ) : (
            <Table className="w-3.5 h-3.5" />
          )}
          {copying ? '복사 중...' : type === 'chart' ? '차트 복사' : '표 복사'}
        </>
      )}
    </button>
  );
}
