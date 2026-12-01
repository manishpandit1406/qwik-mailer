"use client";
import { useEffect, useState } from "react";
import { AlertTriangle } from "lucide-react";

interface ConfirmModalProps {
  isOpen: boolean;
  title: string;
  message: string;
  confirmText?: string;
  cancelText?: string;
  onConfirm: () => void;
  onCancel: () => void;
  isLoading?: boolean;
  isDestructive?: boolean;
  requiredConfirmationText?: string;
  confirmationPlaceholder?: string;
}

export function ConfirmModal({
  isOpen,
  title,
  message,
  confirmText = "Confirm",
  cancelText = "Cancel",
  onConfirm,
  onCancel,
  isLoading = false,
  isDestructive = true,
  requiredConfirmationText,
  confirmationPlaceholder,
}: ConfirmModalProps) {
  const [typedText, setTypedText] = useState("");

  useEffect(() => {
    if (!isOpen) {
      setTypedText("");
    }
  }, [isOpen, requiredConfirmationText]);

  if (!isOpen) return null;

  const isConfirmationRequired = Boolean(requiredConfirmationText);
  const isConfirmed = !isConfirmationRequired || typedText.trim() === requiredConfirmationText!.trim();

  return (
    <div
      className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4 animate-fade-in"
      onClick={isLoading ? undefined : onCancel}
    >
      <div
        className="bg-white rounded-2xl shadow-2xl w-full max-w-md overflow-hidden transform transition-all"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="p-6">
          <div className="flex items-start gap-4">
            <div className={`w-10 h-10 rounded-full flex items-center justify-center shrink-0 ${isDestructive ? 'bg-red-100 text-red-600' : 'bg-indigo-100 text-indigo-600'}`}>
              <AlertTriangle size={20} />
            </div>
            <div className="flex-1 min-w-0">
              <h3 className="text-lg font-bold text-gray-900 mb-2">
                {title}
              </h3>
              <p className="text-sm text-gray-500 leading-relaxed">
                {message}
              </p>
            </div>
          </div>

          {isConfirmationRequired && (
            <div className="mt-5 pt-4 border-t border-gray-100 space-y-2.5">
              <label className="block text-xs text-gray-600 leading-relaxed">
                Type <span className="font-mono font-bold text-gray-900 bg-gray-100 px-1.5 py-0.5 rounded select-all">{requiredConfirmationText}</span> below to confirm:
              </label>
              <input
                type="text"
                value={typedText}
                onChange={(e) => setTypedText(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && isConfirmed && !isLoading) {
                    onConfirm();
                  }
                }}
                placeholder={confirmationPlaceholder || requiredConfirmationText}
                disabled={isLoading}
                autoFocus
                className="w-full px-3.5 py-2 text-sm border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-red-500/25 focus:border-red-500 transition-all"
              />
            </div>
          )}
        </div>
        
        <div className="p-4 bg-gray-50 border-t border-gray-100 flex justify-end gap-3">
          <button 
            type="button"
            onClick={onCancel} 
            disabled={isLoading}
            className="btn-secondary"
          >
            {cancelText}
          </button>
          <button 
            type="button"
            onClick={onConfirm} 
            disabled={isLoading || !isConfirmed}
            className={`flex items-center justify-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold transition-all disabled:opacity-40 disabled:cursor-not-allowed ${
              isDestructive 
                ? "bg-red-600 hover:bg-red-700 text-white shadow-md hover:shadow-lg focus:ring-2 focus:ring-red-500/30" 
                : "bg-indigo-600 hover:bg-indigo-700 text-white shadow-md hover:shadow-lg focus:ring-2 focus:ring-indigo-500/30"
            }`}
          >
            {isLoading ? (
              <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
            ) : confirmText}
          </button>
        </div>
      </div>
    </div>
  );
}
