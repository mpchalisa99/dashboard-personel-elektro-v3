import React, { useState, useEffect } from "react";
import DashboardStats from "./components/DashboardStats";
import PersonnelTable from "./components/PersonnelTable";
import AIAssistant from "./components/AIAssistant";
import { LogoElektronika } from "./components/LogoElektronika";
import { Personnel } from "./mockData";
import {
  ShieldAlert,
  BarChart3,
  Search,
  RefreshCw,
  AlertTriangle,
  CalendarRange,
  Zap,
} from "lucide-react";

export default function App() {
  const [data, setData] = useState<Personnel[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchData = async (forceRefresh = false) => {
    setLoading(true);
    setError(null);
    try {
      const response = await fetch(`/api/personel${forceRefresh ? "?refresh=true" : ""}`);
      const resData = await response.json();
      if (resData.success) {
        setData(resData.data);
      } else {
        setError(resData.error || "Gagal memuat data personel");
      }
    } catch (err: any) {
      setError("Gagal menghubungi server. Pastikan server full-stack Anda aktif.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData(true);
  }, []);

  return (
    <div className="min-h-screen bg-zinc-950 text-zinc-100 font-sans flex flex-col justify-between">
      {/* Top Header Navigation */}
      <header className="bg-zinc-900 text-white border-b border-zinc-800/80 shadow-lg sticky top-0 z-30">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-20 flex items-center justify-between">
          <div className="flex items-center gap-3.5">
            {/* Logo: Corps Electronica (Original Position as Inline SVG to prevent caching) */}
            <div className="relative w-12 h-12 sm:w-14 sm:h-14 shrink-0 rounded-full overflow-hidden bg-zinc-800/90 border-2 border-sky-500/20 shadow-[0_0_15px_rgba(56,189,248,0.3)] flex items-center justify-center">
              <LogoElektronika className="w-full h-full object-contain p-0.5 shrink-0" />
            </div>
            
            <div className="ml-1 flex flex-col justify-center">
              <h1 className="text-sm sm:text-base font-extrabold tracking-wide uppercase flex flex-wrap items-center gap-2.5 text-zinc-100">
                <span>Dashboard Kekuatan Personel Elektronika DISKOMLEKAU</span>
                <span className="bg-emerald-500/20 text-emerald-400 text-[9px] px-1.5 py-0.5 rounded-sm font-semibold border border-emerald-500/30 shrink-0">
                  TNI AU
                </span>
              </h1>
              <p className="text-[10px] sm:text-xs text-zinc-400 font-medium mt-0.5">
                Sistem Informasi Pembinaan Profesi Elektronika (Radar, Komunikasi, Avionik)
              </p>
            </div>

            {/* Swa Bhuwana Paksa Logo (TNI AU Logo on the right) - Level-aligned and size-matched */}
            <div className="relative w-12 h-12 sm:w-14 sm:h-14 shrink-0 rounded-full overflow-hidden bg-zinc-800/90 border-2 border-sky-500/20 shadow-[0_0_15px_rgba(56,189,248,0.3)] flex items-center justify-center">
              <img
                src="/tni_au.svg?v=12"
                alt="Swa Bhuwana Paksa"
                className="w-full h-full object-contain p-0.5 shrink-0 filter drop-shadow-[0_4px_10px_rgba(0,0,0,0.5)]"
                referrerPolicy="no-referrer"
              />
            </div>
          </div>

          <div className="flex items-center gap-3">
            {/* Sync Refresh Button */}
            <button
              id="sync-refresh-btn"
              onClick={() => fetchData(true)}
              disabled={loading}
              className="p-2 bg-zinc-800 hover:bg-zinc-750 text-emerald-400 hover:text-white border border-zinc-700 rounded-xl transition-all disabled:opacity-50 cursor-pointer flex items-center gap-1.5 text-xs font-semibold"
              title="Sinkronisasi Ulang Data Google Drive"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} />
              <span className="hidden sm:inline">Sinkronisasi</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Body Stage */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
        {/* Banner Directive SE */}
        <div className="bg-zinc-900 text-white p-4 rounded-xl border border-zinc-800 shadow-xl flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 animate-fade-in">
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-zinc-850 text-emerald-400 rounded-xl border border-zinc-800">
              <CalendarRange className="w-5 h-5" />
            </div>
            <div>
              <h4 className="text-xs sm:text-sm font-bold tracking-wide">Penyelarasan Regulasi Kenaikan Pangkat (UKP)</h4>
              <p className="text-[11px] text-zinc-400 mt-0.5">
                Pemrosesan otomatis dan analisis MDP didasarkan pada Surat Edaran Kepala Staf Angkatan Udara No: <span className="text-emerald-400 font-bold font-mono">SE/2/IV/2025</span>.
              </p>
            </div>
          </div>
          <div className="flex items-center gap-1.5 px-3 py-1 bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 rounded-lg text-xs font-semibold">
            <Zap className="w-3.5 h-3.5 text-emerald-400" />
            Terintegrasi Real-time
          </div>
        </div>

        {/* Error State */}
        {error && (
          <div className="bg-red-950/20 text-red-300 p-5 rounded-xl border border-red-900/40 flex items-center gap-4 animate-bounce">
            <AlertTriangle className="w-6 h-6 text-red-500 shrink-0" />
            <div className="flex-1">
              <h5 className="font-bold text-sm text-red-300">Kesalahan Memuat Data</h5>
              <p className="text-xs text-red-400 mt-0.5">{error}</p>
            </div>
            <button
              onClick={() => fetchData()}
              className="px-4 py-2 bg-red-600 text-white text-xs font-bold rounded-xl hover:bg-red-500 transition-colors cursor-pointer border border-red-500"
            >
              Coba Lagi
            </button>
          </div>
        )}

        {/* Loading Spinner */}
        {loading ? (
          <div className="h-96 flex flex-col items-center justify-center gap-4 bg-zinc-900 p-6 rounded-xl border border-zinc-800 shadow-xl">
            <RefreshCw className="w-8 h-8 text-emerald-400 animate-spin" />
            <div className="text-center">
              <p className="text-xs font-bold text-zinc-200">Mengkoneksikan Database Kekuatan Personel...</p>
              <p className="text-[10px] text-zinc-400 mt-1">Mengunduh &amp; menyeimbangkan file excel militer dari Google Drive...</p>
            </div>
          </div>
        ) : (
          !error && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start animate-fade-in">
              {/* Section 1: Pencarian & Analisis Detail (Top & Left) */}
              <div className="lg:col-span-8 space-y-4">
                <div className="flex items-center gap-2 border-b border-zinc-800 pb-2">
                  <Search className="w-4 h-4 text-emerald-400" />
                  <h2 className="text-xs font-black uppercase tracking-widest text-zinc-300">
                    Pencarian &amp; Analisis Detail Personel
                  </h2>
                </div>
                <PersonnelTable data={data} />
              </div>

              {/* Section 2: Ringkasan & Grafik Kekuatan (Right Sidebar) */}
              <div className="lg:col-span-4 space-y-4">
                <div className="flex items-center gap-2 border-b border-zinc-800 pb-2">
                  <BarChart3 className="w-4 h-4 text-emerald-400" />
                  <h2 className="text-xs font-black uppercase tracking-widest text-zinc-300">
                    Ringkasan &amp; Grafik Kekuatan
                  </h2>
                </div>
                <DashboardStats data={data} />
              </div>
            </div>
          )
        )}
      </main>

      {/* Intelligent AI Assistant Floating Drawer */}
      <AIAssistant />

      {/* Footer Area */}
      <footer className="bg-zinc-900 border-t border-zinc-800 text-zinc-500 py-6 text-center text-[10px] sm:text-xs font-bold uppercase tracking-wider">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          &copy; {new Date().getFullYear()} Mabesau - Dinas Komunikasi dan Elektronika Angkatan Udara (DISKOMLEKAU)
        </div>
      </footer>
    </div>
  );
}
