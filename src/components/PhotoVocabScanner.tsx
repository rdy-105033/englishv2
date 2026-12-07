import {
  AlertCircle,
  BookmarkCheck,
  BookmarkPlus,
  Camera,
  Check,
  ImagePlus,
  Loader2,
  Trash2,
} from 'lucide-react';
import { useEffect, useRef, useState, type ChangeEvent, type DragEvent } from 'react';
import type { ImageScanResult, SrsCard } from '../types/vocabulary';
import { compressImageFileToBase64 } from '../utils/image';
import { extractDeckTagSummaries, normalizeTagName } from '../utils/tags';
import { TargetTagPicker } from './CardTagEditor';

interface PhotoVocabScannerProps {
  deck: SrsCard[];
  onInspectWord: (word: string) => void;
  onBatchAddWords: (
    words: string[],
    initialTags?: string[]
  ) => Promise<{ addedCount: number; failedWords: string[] }>;
}

export function PhotoVocabScanner({
  deck,
  onInspectWord,
  onBatchAddWords,
}: PhotoVocabScannerProps) {
  const [focusMode, setFocusMode] = useState<'highschool' | 'all'>('highschool');
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [isScanning, setIsScanning] = useState(false);
  const [scanError, setScanError] = useState<string | null>(null);
  const [scanResult, setScanResult] = useState<ImageScanResult | null>(null);
  const [selectedWords, setSelectedWords] = useState<string[]>([]);
  const [targetTag, setTargetTag] = useState('');
  const [isBatchAdding, setIsBatchAdding] = useState(false);
  const [batchMessage, setBatchMessage] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);

  const cameraInputRef = useRef<HTMLInputElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const deckIdSet = new Set(deck.map((c) => c.id.toLowerCase()));
  const availableTags = extractDeckTagSummaries(deck).map((t) => t.name);

  useEffect(() => {
    return () => {
      if (previewUrl) {
        URL.revokeObjectURL(previewUrl);
      }
    };
  }, [previewUrl]);

  // Support Ctrl+V / Cmd+V screenshot paste when scanner is active
  useEffect(() => {
    function handlePaste(e: ClipboardEvent) {
      const items = e.clipboardData?.items;
      if (!items) return;
      for (const item of items) {
        if (item.type.startsWith('image/')) {
          const file = item.getAsFile();
          if (file) {
            void processImageFile(file);
          }
          break;
        }
      }
    }
    window.addEventListener('paste', handlePaste);
    return () => window.removeEventListener('paste', handlePaste);
  });

  async function processImageFile(file: File) {
    setScanError(null);
    setBatchMessage(null);
    setIsScanning(true);

    try {
      const compressed = await compressImageFileToBase64(file);
      setPreviewUrl((prev) => {
        if (prev) URL.revokeObjectURL(prev);
        return compressed.previewUrl;
      });

      const response = await fetch('/api/scan-image', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          imageBase64: compressed.base64,
          mimeType: compressed.mimeType,
          focusMode,
        }),
      });

      const payload = (await response.json()) as {
        result?: ImageScanResult;
        error?: string;
      };

      if (!response.ok || !payload.result) {
        throw new Error(payload.error || '圖片偵測失敗，請確認照片清楚後重試。');
      }

      setScanResult(payload.result);
      const preselected = payload.result.words
        .map((w) => w.word)
        .filter((w) => !deckIdSet.has(w.trim().toLowerCase()));
      setSelectedWords(preselected);
    } catch (error) {
      setScanError(error instanceof Error ? error.message : '圖片偵測失敗，請稍後再試。');
    } finally {
      setIsScanning(false);
    }
  }

  function handleFileChange(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (file) {
      void processImageFile(file);
    }
    e.target.value = '';
  }

  function handleDrop(e: DragEvent<HTMLDivElement>) {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file && file.type.startsWith('image/')) {
      void processImageFile(file);
    }
  }

  function toggleWordSelection(word: string) {
    setSelectedWords((prev) =>
      prev.includes(word) ? prev.filter((w) => w !== word) : [...prev, word]
    );
  }

  async function handleBatchAdd() {
    if (selectedWords.length === 0 || isBatchAdding) return;
    setIsBatchAdding(true);
    setBatchMessage(null);
    try {
      const cleanTag = normalizeTagName(targetTag);
      const initialTags = cleanTag ? [cleanTag] : undefined;
      const { addedCount, failedWords } = await onBatchAddWords(selectedWords, initialTags);
      setSelectedWords([]);
      const tagSuffix = cleanTag ? `（已歸類至「${cleanTag}」）` : '';
      if (failedWords.length > 0) {
        setBatchMessage(
          `已成功加入 ${addedCount} 個單字卡${tagSuffix}；另有 ${failedWords.join(', ')} 暫時無法解析，可稍後單獨查詢。`
        );
      } else {
        setBatchMessage(`已成功將 ${addedCount} 個單字加入間隔重複複習清單${tagSuffix}！`);
      }
    } finally {
      setIsBatchAdding(false);
    }
  }

  function handleClear() {
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setPreviewUrl(null);
    setScanResult(null);
    setScanError(null);
    setSelectedWords([]);
    setBatchMessage(null);
  }

  return (
    <div className="mt-6 space-y-5">
      {/* Scanner Controls & Dropzone */}
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setIsDragging(true);
        }}
        onDragLeave={() => setIsDragging(false)}
        onDrop={handleDrop}
        className={`border-2 border-dashed rounded-xl p-6 transition-colors ${
          isDragging
            ? 'border-sky-700 bg-sky-50/70'
            : 'border-slate-300 bg-slate-50/80'
        }`}
      >
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1">
            <h2 className="text-sm font-semibold text-slate-900">
              拍攝課本、考卷或貼上英文閱讀截圖（支援 Ctrl+V 貼上）
            </h2>
            <p className="text-xs text-slate-600">
              AI 會自動辨識圖片中的英文內容，篩選高中核心單字並還原字根原形與例句。
            </p>
          </div>

          <div className="inline-flex items-center gap-1 p-1 bg-slate-200/70 rounded-lg self-start shrink-0">
            <button
              type="button"
              onClick={() => setFocusMode('highschool')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                focusMode === 'highschool'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              高中 Level 3–6 優先
            </button>
            <button
              type="button"
              onClick={() => setFocusMode('all')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                focusMode === 'all'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              全部關鍵字詞
            </button>
          </div>
        </div>

        <div className="mt-4 flex flex-wrap items-center gap-3">
          <button
            type="button"
            disabled={isScanning}
            onClick={() => cameraInputRef.current?.click()}
            className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold text-white bg-sky-700 hover:bg-sky-800 disabled:opacity-50 rounded-lg transition-colors whitespace-nowrap shrink-0"
          >
            <Camera className="w-4 h-4" />
            <span>開啟相機拍照</span>
          </button>

          <button
            type="button"
            disabled={isScanning}
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold text-slate-800 bg-white border border-slate-300 hover:bg-slate-100 disabled:opacity-50 rounded-lg transition-colors whitespace-nowrap shrink-0"
          >
            <ImagePlus className="w-4 h-4 text-sky-700" />
            <span>從裝置選擇照片／截圖</span>
          </button>

          {previewUrl ? (
            <button
              type="button"
              onClick={handleClear}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-600 hover:text-rose-700 transition-colors"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>清除圖片</span>
            </button>
          ) : null}

          <input
            ref={cameraInputRef}
            type="file"
            accept="image/*"
            capture="environment"
            onChange={handleFileChange}
            className="hidden"
          />
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            onChange={handleFileChange}
            className="hidden"
          />
        </div>
      </div>

      {scanError ? (
        <div
          role="alert"
          className="bg-rose-50 border border-rose-200 rounded-xl p-4 flex items-start gap-3 text-sm text-rose-800"
        >
          <AlertCircle className="w-4 h-4 text-rose-700 shrink-0 mt-0.5" />
          <span>{scanError}</span>
        </div>
      ) : null}

      {previewUrl ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start pt-2">
          {/* Uploaded Photo Preview */}
          <div className="lg:col-span-4 space-y-2">
            <div className="text-xs font-semibold text-slate-500">掃描圖片預覽</div>
            <div className="border border-slate-200 rounded-lg overflow-hidden bg-slate-100">
              <img
                src={previewUrl}
                alt="上傳掃描的英文教材圖片"
                referrerPolicy="no-referrer"
                className="w-full max-h-72 object-contain bg-slate-900/5"
              />
            </div>
          </div>

          {/* Detected Vocabulary Results */}
          <div className="lg:col-span-8 space-y-4">
            {isScanning ? (
              <div className="border border-slate-200 rounded-xl p-6 flex items-center gap-3 text-sm text-slate-700 bg-slate-50">
                <Loader2 className="w-4 h-4 text-sky-700 animate-spin shrink-0" />
                <span>AI 正在辨識照片中的英文句子與高中核心單字，請稍候...</span>
              </div>
            ) : scanResult ? (
              <div className="border border-slate-200 rounded-xl p-5 bg-white space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-200">
                  <div className="space-y-0.5">
                    <div className="text-xs font-semibold text-slate-500">AI 偵測摘要</div>
                    <p className="text-sm font-medium text-slate-900">
                      {scanResult.detectedSummaryZh}
                    </p>
                  </div>

                  {scanResult.words.length > 0 ? (
                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      <TargetTagPicker
                        value={targetTag}
                        availableTags={availableTags}
                        onChange={setTargetTag}
                      />
                      <button
                        type="button"
                        disabled={selectedWords.length === 0 || isBatchAdding}
                        onClick={handleBatchAdd}
                        className="inline-flex items-center justify-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-sky-700 hover:bg-sky-800 disabled:opacity-50 rounded-lg transition-colors whitespace-nowrap shrink-0"
                      >
                        {isBatchAdding ? (
                          <>
                            <Loader2 className="w-3.5 h-3.5 animate-spin" />
                            <span>正在建立完整 AI 單字卡...</span>
                          </>
                        ) : (
                          <>
                            <BookmarkPlus className="w-3.5 h-3.5" />
                            <span>批次加入單字卡 ({selectedWords.length})</span>
                          </>
                        )}
                      </button>
                    </div>
                  ) : null}
                </div>

                {batchMessage ? (
                  <div className="p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-xs font-medium text-emerald-900">
                    {batchMessage}
                  </div>
                ) : null}

                {scanResult.words.length === 0 ? (
                  <p className="text-sm text-slate-500 py-4">
                    未在圖片中偵測到適合加入的英文單字，請嘗試重新對焦拍攝文字區域。
                  </p>
                ) : (
                  <ul className="divide-y divide-slate-100">
                    {scanResult.words.map((item) => {
                      const alreadySaved = deckIdSet.has(item.word.trim().toLowerCase());
                      const isChecked = selectedWords.includes(item.word);
                      return (
                        <li key={item.word} className="py-3.5 flex items-start gap-3">
                          <button
                            type="button"
                            disabled={alreadySaved}
                            onClick={() => toggleWordSelection(item.word)}
                            aria-label={`選取單字 ${item.word}`}
                            className={`mt-1 w-5 h-5 rounded border flex items-center justify-center shrink-0 transition-colors ${
                              alreadySaved
                                ? 'bg-emerald-50 border-emerald-300 text-emerald-700'
                                : isChecked
                                ? 'bg-sky-700 border-sky-700 text-white'
                                : 'bg-white border-slate-300 hover:border-sky-600'
                            }`}
                          >
                            {alreadySaved || isChecked ? <Check className="w-3.5 h-3.5" /> : null}
                          </button>

                          <div className="flex-1 min-w-0 space-y-1">
                            <div className="flex flex-wrap items-baseline justify-between gap-2">
                              <div className="flex flex-wrap items-baseline gap-2">
                                <span className="font-display-serif text-lg font-bold text-slate-900">
                                  {item.word}
                                </span>
                                <span className="font-mono-tabular text-xs text-sky-800 font-semibold">
                                  {item.partOfSpeech}
                                </span>
                                <span className="text-sm font-medium text-slate-800">
                                  {item.meaningZh}
                                </span>
                                <span className="text-xs text-slate-500">
                                  · {item.twHighSchoolLevel}
                                </span>
                              </div>

                              <div className="flex items-center gap-3 shrink-0">
                                {alreadySaved ? (
                                  <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-700">
                                    <BookmarkCheck className="w-3.5 h-3.5" />
                                    <span>已在單字庫</span>
                                  </span>
                                ) : null}
                                <button
                                  type="button"
                                  onClick={() => onInspectWord(item.word)}
                                  className="text-xs font-semibold text-sky-700 hover:underline whitespace-nowrap"
                                >
                                  查看完整字典解析
                                </button>
                              </div>
                            </div>

                            <p className="text-xs text-slate-600 leading-relaxed">
                              語境：{item.contextSentence}
                            </p>
                            <p className="text-xs text-slate-500">{item.reasonZh}</p>
                          </div>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </div>
            ) : null}
          </div>
        </div>
      ) : null}
    </div>
  );
}
