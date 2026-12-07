import { Check, Plus, Tag, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import {
  MAX_TAG_LENGTH,
  MAX_TAGS_PER_CARD,
  normalizeTagName,
  normalizeTags,
  SUGGESTED_PRESET_TAGS,
} from '../utils/tags';

interface CardTagEditorProps {
  tags: string[];
  availableTags: string[];
  onChange: (nextTags: string[]) => void;
  label?: string;
  compact?: boolean;
}

export function CardTagEditor({
  tags,
  availableTags,
  onChange,
  label = '分類標籤：',
  compact = false,
}: CardTagEditorProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [draft, setDraft] = useState('');
  const containerRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const currentTags = normalizeTags(tags);
  const currentSet = new Set(currentTags.map((t) => t.toLowerCase()));

  useEffect(() => {
    if (!isOpen) return;
    function handleOutside(e: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    }
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, [isOpen]);

  function handleAddTag(raw: string) {
    const clean = normalizeTagName(raw);
    if (!clean) return;
    if (currentSet.has(clean.toLowerCase())) {
      setDraft('');
      return;
    }
    if (currentTags.length >= MAX_TAGS_PER_CARD) return;
    onChange(normalizeTags([...currentTags, clean]));
    setDraft('');
  }

  function handleToggleTag(tagName: string) {
    const key = tagName.toLowerCase();
    if (currentSet.has(key)) {
      onChange(currentTags.filter((t) => t.toLowerCase() !== key));
    } else if (currentTags.length < MAX_TAGS_PER_CARD) {
      onChange(normalizeTags([...currentTags, tagName]));
    }
  }

  function handleRemoveTag(tagName: string) {
    const key = tagName.toLowerCase();
    onChange(currentTags.filter((t) => t.toLowerCase() !== key));
  }

  const trimmedDraft = normalizeTagName(draft).toLowerCase();
  const filteredExisting = availableTags.filter((t) =>
    trimmedDraft ? t.toLowerCase().includes(trimmedDraft) : true
  );
  const unusedPresets = SUGGESTED_PRESET_TAGS.filter(
    (preset) =>
      !availableTags.some((t) => t.toLowerCase() === preset.toLowerCase()) &&
      (trimmedDraft ? preset.toLowerCase().includes(trimmedDraft) : true)
  );
  const exactExists =
    Boolean(trimmedDraft) &&
    (availableTags.some((t) => t.toLowerCase() === trimmedDraft) ||
      currentSet.has(trimmedDraft));

  return (
    <div ref={containerRef} className="relative flex flex-wrap items-center gap-2">
      {label ? (
        <span className="inline-flex items-center gap-1 text-xs font-medium text-slate-500 shrink-0">
          <Tag className="w-3.5 h-3.5 text-sky-700" />
          <span>{label}</span>
        </span>
      ) : null}

      {currentTags.length === 0 && !isOpen ? (
        <span className="text-xs text-slate-400">未分類</span>
      ) : (
        currentTags.map((tag) => (
          <span
            key={tag}
            className="inline-flex items-center gap-1 px-2 py-0.5 bg-sky-50 text-sky-900 border border-sky-200 rounded-md text-xs font-medium"
          >
            <span>{tag}</span>
            <button
              type="button"
              onClick={() => handleRemoveTag(tag)}
              aria-label={`移除標籤 ${tag}`}
              className="text-sky-700 hover:text-rose-700 p-0.5 rounded transition-colors"
            >
              <X className="w-3 h-3" />
            </button>
          </span>
        ))
      )}

      <button
        type="button"
        onClick={() => {
          setIsOpen((v) => !v);
          window.setTimeout(() => inputRef.current?.focus(), 0);
        }}
        className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
          isOpen
            ? 'bg-sky-700 text-white'
            : 'bg-slate-100 hover:bg-slate-200 text-slate-700'
        }`}
      >
        <Plus className="w-3 h-3" />
        <span>{compact ? '標籤' : '設定標籤'}</span>
      </button>

      {isOpen ? (
        <div className="absolute left-0 top-full mt-2 z-30 w-72 sm:w-80 bg-white border border-slate-200 rounded-xl shadow-lg p-3.5 space-y-3">
          <div className="flex items-center gap-1.5">
            <input
              ref={inputRef}
              type="text"
              maxLength={MAX_TAG_LENGTH}
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  handleAddTag(draft);
                } else if (e.key === 'Escape') {
                  setIsOpen(false);
                }
              }}
              placeholder="輸入新標籤或點選下方分類..."
              className="flex-1 h-8 px-2.5 text-xs text-slate-900 bg-slate-50 border border-slate-300 rounded-md focus:outline-none focus:bg-white focus:border-sky-700"
            />
            {draft.trim() && !exactExists ? (
              <button
                type="button"
                onClick={() => handleAddTag(draft)}
                disabled={currentTags.length >= MAX_TAGS_PER_CARD}
                className="h-8 px-2.5 text-xs font-semibold text-white bg-sky-700 hover:bg-sky-800 disabled:opacity-50 rounded-md whitespace-nowrap shrink-0"
              >
                建立
              </button>
            ) : null}
          </div>

          {filteredExisting.length > 0 ? (
            <div className="space-y-1.5">
              <div className="text-[11px] font-semibold text-slate-500">
                單字庫現有分類（點擊勾選）
              </div>
              <div className="flex flex-wrap gap-1.5 max-h-32 overflow-y-auto">
                {filteredExisting.map((tag) => {
                  const selected = currentSet.has(tag.toLowerCase());
                  return (
                    <button
                      key={tag}
                      type="button"
                      onClick={() => handleToggleTag(tag)}
                      className={`inline-flex items-center gap-1 px-2 py-1 rounded-md text-xs font-medium border transition-colors ${
                        selected
                          ? 'bg-sky-50 border-sky-300 text-sky-900'
                          : 'bg-white border-slate-200 text-slate-700 hover:border-slate-300 hover:bg-slate-50'
                      }`}
                    >
                      {selected ? <Check className="w-3 h-3 text-sky-700" /> : null}
                      <span>{tag}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          ) : null}

          {unusedPresets.length > 0 ? (
            <div className="space-y-1.5 pt-2 border-t border-slate-100">
              <div className="text-[11px] font-semibold text-slate-500">常用推薦分類</div>
              <div className="flex flex-wrap gap-1.5">
                {unusedPresets.slice(0, 5).map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => handleAddTag(preset)}
                    className="px-2 py-1 rounded-md text-xs text-slate-600 bg-slate-100 hover:bg-slate-200 hover:text-slate-900 transition-colors"
                  >
                    + {preset}
                  </button>
                ))}
              </div>
            </div>
          ) : null}

          <div className="flex items-center justify-between pt-2 border-t border-slate-100 text-[11px] text-slate-400">
            <span className="font-mono-tabular">
              {currentTags.length} / {MAX_TAGS_PER_CARD} 個標籤
            </span>
            <button
              type="button"
              onClick={() => setIsOpen(false)}
              className="text-xs font-semibold text-sky-700 hover:underline"
            >
              完成
            </button>
          </div>
        </div>
      ) : null}
    </div>
  );
}

interface TargetTagPickerProps {
  value: string;
  availableTags: string[];
  onChange: (nextTag: string) => void;
  label?: string;
}

export function TargetTagPicker({
  value,
  availableTags,
  onChange,
  label = '歸類至標籤（選填）',
}: TargetTagPickerProps) {
  const [isCreating, setIsCreating] = useState(false);
  const [customInput, setCustomInput] = useState('');

  const allOptions = Array.from(new Set([...availableTags, ...(value ? [value] : [])])).sort((a, b) =>
    a.localeCompare(b, 'zh-Hant')
  );

  if (isCreating) {
    return (
      <div className="inline-flex items-center gap-1.5">
        <input
          type="text"
          maxLength={MAX_TAG_LENGTH}
          value={customInput}
          onChange={(e) => setCustomInput(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault();
              const clean = normalizeTagName(customInput);
              if (clean) onChange(clean);
              setCustomInput('');
              setIsCreating(false);
            } else if (e.key === 'Escape') {
              setCustomInput('');
              setIsCreating(false);
            }
          }}
          placeholder="輸入分類標籤名稱..."
          autoFocus
          className="h-8 w-36 px-2.5 text-xs text-slate-900 bg-white border border-slate-300 rounded-md focus:outline-none focus:border-sky-700"
        />
        <button
          type="button"
          onClick={() => {
            const clean = normalizeTagName(customInput);
            if (clean) onChange(clean);
            setCustomInput('');
            setIsCreating(false);
          }}
          className="h-8 px-2.5 text-xs font-semibold text-white bg-sky-700 hover:bg-sky-800 rounded-md whitespace-nowrap"
        >
          套用
        </button>
        <button
          type="button"
          onClick={() => {
            setCustomInput('');
            setIsCreating(false);
          }}
          className="text-xs text-slate-500 hover:text-slate-800 px-1"
        >
          取消
        </button>
      </div>
    );
  }

  return (
    <div className="inline-flex items-center gap-1.5">
      <Tag className="w-3.5 h-3.5 text-slate-500 shrink-0" />
      <select
        value={value}
        aria-label={label}
        onChange={(e) => {
          if (e.target.value === '__new__') {
            setIsCreating(true);
          } else {
            onChange(e.target.value);
          }
        }}
        className="h-8 px-2.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-md focus:outline-none focus:border-sky-700"
      >
        <option value="">不指定分類（待整理）</option>
        {allOptions.map((tag) => (
          <option key={tag} value={tag}>
            分類：{tag}
          </option>
        ))}
        <option value="__new__">+ 建立新分類標籤...</option>
      </select>
    </div>
  );
}
