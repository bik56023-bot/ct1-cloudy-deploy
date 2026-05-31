import React, { useState } from "react";
import { Sparkles, Key, AlertCircle, CheckCircle2 } from "lucide-react";

interface UnlockScreenProps {
  onUnlockSuccess: (token: string, expiresAt: number) => void;
}

export default function UnlockScreen({ onUnlockSuccess }: UnlockScreenProps) {
  const [key, setKey] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [successMsg, setSuccessMsg] = useState("");

  const handleVerify = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setSuccessMsg("");

    const trimmedKey = key.trim();
    if (!trimmedKey) {
      setError("请输入您的卡密授权码。");
      return;
    }

    setLoading(true);

    try {
      const response = await fetch("/api/verify-key", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ key: trimmedKey }),
      });

      const data = await response.json();

      if (response.ok && data.success) {
        setSuccessMsg("验证成功！正在为您开启学习通道...");
        setTimeout(() => {
          onUnlockSuccess(data.token, data.expiresAt);
        }, 1200);
      } else {
        // Handle specific error codes or generic error messages
        const errMsg = data.error || "验证失败，请检查重试。";
        if (errMsg === "This key has already been used.") {
          setError("该授权码已被使用，请更换新的授权码。");
        } else if (errMsg === "Invalid key") {
          setError("授权码无效，请检查后重试。");
        } else if (errMsg.includes("Missing")) {
          setError(`系统环境配置不完整: ${errMsg}`);
        } else {
          setError(errMsg);
        }
      }
    } catch (err) {
      console.error("Verification network error:", err);
      setError("网络连接失败，请检查是否已启动服务器。");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col items-center justify-center p-4 font-sans antialiased selection:bg-blue-100">
      {/* Background soft blurs for a premium modern feel */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-[20%] left-[10%] w-[400px] h-[400px] bg-blue-400/10 rounded-full blur-3xl"></div>
        <div className="absolute bottom-[20%] right-[10%] w-[400px] h-[400px] bg-indigo-400/10 rounded-full blur-3xl"></div>
      </div>

      <div className="w-full max-w-md bg-white rounded-2xl border border-slate-200/80 shadow-xl overflow-hidden relative z-10 transition-transform duration-300 transform hover:scale-[1.01]">
        {/* Brand/Header Banner */}
        <div className="p-6 bg-gradient-to-br from-blue-600 to-indigo-700 text-white flex flex-col items-center text-center relative">
          <div className="bg-white/15 p-3 rounded-2xl mb-4 backdrop-blur-md shadow-inner">
            <Sparkles className="w-8 h-8 text-white animate-pulse" />
          </div>
          <h2 className="text-xl font-bold tracking-tight">举一反三错题本</h2>
          <p className="text-xs text-blue-100 mt-2 max-w-xs leading-relaxed">
            AI 智能驱动的高精 OCR 识别、知识考点提取、以及多向变式强化训练系统
          </p>
        </div>

        {/* Verification Form Body */}
        <form onSubmit={handleVerify} className="p-6 sm:p-8 space-y-6">
          <div className="space-y-2">
            <h3 className="text-sm font-bold text-slate-800 flex items-center gap-1.5">
              <Key className="w-4 h-4 text-blue-600" />
              卡密授权解锁
            </h3>
            <p className="text-xs text-slate-500 leading-relaxed">
              本应用受访问控制保护。请输入 24 小时有效的授权码（一码一用，首次激活成功后失效）。
            </p>
          </div>

          <div className="space-y-4">
            <div className="relative">
              <input
                type="text"
                value={key}
                onChange={(e) => setKey(e.target.value)}
                disabled={loading || !!successMsg}
                placeholder="请输入激活授权码 (例: key001)"
                className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl text-slate-800 placeholder-slate-400 focus:outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100 text-sm font-mono tracking-wider transition-all disabled:opacity-65"
              />
            </div>

            {error && (
              <div className="p-3.5 bg-rose-50 border border-rose-100 rounded-xl flex items-start gap-2.5 animate-headShake">
                <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                <span className="text-xs text-rose-800 font-medium leading-relaxed">{error}</span>
              </div>
            )}

            {successMsg && (
              <div className="p-3.5 bg-emerald-50 border border-emerald-100 rounded-xl flex items-start gap-2.5 animate-flash">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                <span className="text-xs text-emerald-800 font-bold leading-relaxed">{successMsg}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={loading || !!successMsg}
              className="w-full py-3 px-4 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white font-bold rounded-xl text-sm transition shadow-md shadow-blue-500/15 hover:shadow-lg hover:shadow-blue-500/20 active:scale-[0.98] focus:outline-none cursor-pointer flex items-center justify-center gap-2 disabled:opacity-75 disabled:cursor-not-allowed"
            >
              {loading ? (
                <>
                  <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                  <span>正在验证并授信中...</span>
                </>
              ) : (
                <span>解锁全部智能练习</span>
              )}
            </button>
          </div>
        </form>

        {/* Card Footer tips */}
        <div className="px-6 py-4 bg-slate-50 border-t border-slate-100 text-center">
          <p className="text-[11px] text-slate-400">
            授权成功后授予 24 小时访问权限，期间重复进站无需二次输入。
          </p>
        </div>
      </div>
    </div>
  );
}
