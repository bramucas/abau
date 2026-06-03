import { useState, useRef, useEffect } from "react";
import { X, Search } from "lucide-react";

export interface SelectOption {
  label: string;
  value: string;
  badge?: React.ReactNode;
}

interface SelectModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSelect: (value: string) => void;
  options: SelectOption[];
  title: string;
  searchPlaceholder?: string;
}

export function SelectModal({
  isOpen,
  onClose,
  onSelect,
  options,
  title,
  searchPlaceholder = "Search...",
}: SelectModalProps) {
  const [search, setSearch] = useState("");
  const searchInputRef = useRef<HTMLInputElement>(null);

  const filtered = options.filter((opt) =>
    opt.label.toLowerCase().includes(search.toLowerCase())
  );

  useEffect(() => {
    if (isOpen) {
      setTimeout(() => searchInputRef.current?.focus(), 100);
    }
  }, [isOpen]);

  useEffect(() => {
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === "Escape" && isOpen) {
        onClose();
      }
    };

    document.addEventListener("keydown", handleEscape);
    return () => document.removeEventListener("keydown", handleEscape);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-end lg:items-center justify-center bg-black/50">
      {/* Mobile: bottom sheet | Desktop: centered modal */}
      <div className="flex flex-col bg-white rounded-t-2xl lg:rounded-2xl max-h-[80vh] w-full lg:max-w-md lg:max-h-96">
        {/* Header */}
        <div className="flex items-center justify-between px-4 py-3 border-b border-gray-200 shrink-0">
          <h3 className="text-sm font-semibold text-gray-900">{title}</h3>
          <button
            onClick={onClose}
            className="p-1 rounded-full text-gray-400 hover:text-gray-600 hover:bg-gray-100 transition-colors"
          >
            <X size={20} />
          </button>
        </div>

        {/* Search input */}
        <div className="px-4 py-3 border-b border-gray-200 shrink-0">
          <div className="relative">
            <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
            <input
              ref={searchInputRef}
              type="text"
              placeholder={searchPlaceholder}
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-9 pr-3 py-2 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>
        </div>

        {/* Options list */}
        <div className="overflow-y-auto flex-1">
          {filtered.length > 0 ? (
            <div className="divide-y divide-gray-100">
              {filtered.map((opt) => (
                <button
                  key={opt.value}
                  onClick={() => {
                    onSelect(opt.value);
                    onClose();
                    setSearch("");
                  }}
                  className="w-full text-left px-4 py-3 text-sm text-gray-700 hover:bg-indigo-50 hover:text-indigo-700 transition-colors flex items-center justify-between gap-2"
                >
                  <span>{opt.label}</span>
                  {opt.badge && <div className="flex gap-1 shrink-0">{opt.badge}</div>}
                </button>
              ))}
            </div>
          ) : (
            <div className="px-4 py-8 text-center text-sm text-gray-500">
              No options found
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
