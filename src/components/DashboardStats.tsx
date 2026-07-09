import React from "react";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
} from "recharts";
import { Personnel } from "../mockData";
import { Shield, Radio, Server, Cpu, GraduationCap, Users, CalendarDays, Award } from "lucide-react";

interface DashboardStatsProps {
  data: Personnel[];
}

export default function DashboardStats({ data }: DashboardStatsProps) {
  // 1. Calculate general numbers
  const total = data.length;
  const radar = data.filter((p) =>
    p.SUB_KORPS.toLowerCase().includes("radar")
  ).length;
  const komunikasi = data.filter((p) =>
    p.SUB_KORPS.toLowerCase().includes("komunikasi")
  ).length;
  const avionik = data.filter((p) =>
    p.SUB_KORPS.toLowerCase().includes("avionik")
  ).length;

  const radarPct = total > 0 ? Math.round((radar / total) * 100) : 0;
  const komunikasiPct = total > 0 ? Math.round((komunikasi / total) * 100) : 0;
  const avionikPct = total > 0 ? Math.round((avionik / total) * 100) : 0;

  // 2. Data for Sub-Korps Pie Chart
  const subKorpsChartData = [
    { name: "Radar", value: radar, color: "#f97316" }, // orange
    { name: "Komunikasi", value: komunikasi, color: "#3b82f6" }, // blue
    { name: "Avionik", value: avionik, color: "#a855f7" }, // purple
  ].filter((item) => item.value > 0);

  // 3. Data for Rank Distribution Bar Chart
  const rankOrder = [
    "Marsdya", "Marsda", "Marsma", 
    "Kolonel", "Letkol", "Mayor", 
    "Kapten", "Lettu", "Letda",
    "Peltu", "Pembantu Letnan Satu",
    "Pelda", "Pembantu Letnan Dua",
    "Serma", "Sersan Mayor",
    "Serka", "Sersan Kepala",
    "Sertu", "Sersan Satu", "Sertu (W)",
    "Serda", "Sersan Dua",
    "Kopka", "Kopral Kepala",
    "Koptu", "Kopral Satu",
    "Kopda", "Kopral Dua",
    "Praka", "Prajurit Kepala",
    "Pratu", "Prajurit Satu",
    "Prada", "Prajurit Dua"
  ];
  const rankCounts: { [key: string]: number } = {};
  data.forEach((p) => {
    const rank = p.PANGKAT.trim();
    rankCounts[rank] = (rankCounts[rank] || 0) + 1;
  });

  const rankChartData = rankOrder
    .map((rank) => ({
      name: rank,
      Jumlah: rankCounts[rank] || 0,
    }))
    .filter((item) => item.Jumlah > 0);

  // 4. Data for Education distribution (Real counts)
  const eduCounts: { [key: string]: number } = { S3: 0, S2: 0, S1: 0, D3: 0, SMA: 0 };
  data.forEach((p) => {
    const edu = p.PENDIDIKAN.trim().toUpperCase();
    if (edu in eduCounts) {
      eduCounts[edu]++;
    } else if (edu.includes("S3")) {
      eduCounts.S3++;
    } else if (edu.includes("S2")) {
      eduCounts.S2++;
    } else if (edu.includes("S1")) {
      eduCounts.S1++;
    } else if (edu.includes("D3") || edu.includes("D-3")) {
      eduCounts.D3++;
    } else {
      eduCounts.SMA++;
    }
  });

  const maxEduCount = Math.max(...Object.values(eduCounts), 1);
  const s1PlusCount = eduCounts.S1 + eduCounts.S2 + eduCounts.S3;
  const s1PlusPct = total > 0 ? Math.round((s1PlusCount / total) * 100) : 0;

  // 5. Dynamic UKP candidate calculations for sidebar block
  const now = new Date();
  const currentMonth = now.getMonth() + 1;
  let targetBulan = 4;
  let targetTahun = now.getFullYear();
  if (currentMonth < 4) {
    targetBulan = 4;
  } else if (currentMonth < 10) {
    targetBulan = 10;
  } else {
    targetBulan = 4;
    targetTahun = now.getFullYear() + 1;
  }
  const targetUKPDate = new Date(targetTahun, targetBulan - 1, 1);

  const eligibleUKP = data.filter((row: any) => {
    if (!row.UKP_ELIGIBLE_DATE) return false;
    const eligibleDate = new Date(row.UKP_ELIGIBLE_DATE);
    return eligibleDate <= targetUKPDate;
  });

  const waitingPrereq = eligibleUKP.filter((p) => {
    const rank = p.PANGKAT.toLowerCase();
    const dik = p.DIKBANG ? p.DIKBANG.toLowerCase() : "";
    
    // Perwira Rules
    if (rank === "kapten" && !dik.includes("sekkau") && !dik.includes("setingkat")) return true;
    if (rank === "mayor" && !dik.includes("seskoau")) return true;
    
    // Bintara Tinggi Rules (Sertu, Serka, Serma, Pelda, Peltu)
    const isBintaraTinggi = ["peltu", "pelda", "serma", "serka", "pembantu letnan", "sersan mayor", "sersan kepala"].some(r => rank.includes(r));
    if (isBintaraTinggi && !dik.includes("susbamen") && !dik.includes("setukba")) return true;
    
    // Tamtama Tinggi Rules (Kopda, Koptu, Kopka)
    const isTamtamaTinggi = ["kopka", "koptu", "kopda", "kopral"].some(r => rank.includes(r));
    if (isTamtamaTinggi && !dik.includes("susjurlata")) return true;
    
    return false;
  });

  const dataCompletenessPct = total > 0 ? Math.round(
    (data.filter(p => p.NRP && p.NAMA && p.TMT_PANGKAT && p.TGL_LAHIR).length / total) * 100
  ) : 88;

  return (
    <div className="space-y-4">
      {/* Metrics Grid (2x2) */}
      <div className="grid grid-cols-2 gap-3">
        {/* Metric 1: Total */}
        <div id="stat-total" className="bg-zinc-900 border border-zinc-800 p-4 rounded-xl flex flex-col justify-between min-h-[120px] hover:border-zinc-700 transition-all shadow-lg">
          <div className="flex justify-between items-start">
            <span className="text-[10px] font-bold text-zinc-500 uppercase tracking-wider">Total</span>
            <Users className="w-3.5 h-3.5 text-emerald-400" />
          </div>
          <div className="my-1.5">
            <div className="text-3xl font-black text-white leading-none">{total}</div>
            <p className="text-[9px] text-zinc-400 uppercase tracking-widest font-bold mt-1">Personel</p>
          </div>
          <div className="text-[9px] text-emerald-400 font-medium flex items-center gap-1">
            <span className="w-1 h-1 rounded-full bg-emerald-500 inline-block animate-ping"></span>
            Database Aktif
          </div>
        </div>

        {/* Metric 2: Radar */}
        <div id="stat-radar" className="bg-zinc-900 border border-zinc-800 p-4 rounded-xl flex flex-col justify-between min-h-[120px] hover:border-zinc-700 transition-all shadow-lg">
          <div className="flex justify-between items-start">
            <span className="text-[10px] font-bold text-zinc-500 uppercase tracking-wider">Radar</span>
            <Radio className="w-3.5 h-3.5 text-orange-400" />
          </div>
          <div className="my-1.5">
            <div className="text-3xl font-black text-orange-400 leading-none">{radar}</div>
            <p className="text-[9px] text-zinc-400 uppercase tracking-widest font-bold mt-1">{radarPct}% Kekuatan</p>
          </div>
          <div className="w-full h-1 bg-zinc-850 rounded-full overflow-hidden mt-0.5">
            <div className="h-full bg-orange-500 rounded-full transition-all duration-500" style={{ width: `${radarPct}%` }}></div>
          </div>
        </div>

        {/* Metric 3: Komunikasi */}
        <div id="stat-komunikasi" className="bg-zinc-900 border border-zinc-800 p-4 rounded-xl flex flex-col justify-between min-h-[120px] hover:border-zinc-700 transition-all shadow-lg">
          <div className="flex justify-between items-start">
            <span className="text-[10px] font-bold text-zinc-500 uppercase tracking-wider">Komunikasi</span>
            <Server className="w-3.5 h-3.5 text-blue-400" />
          </div>
          <div className="my-1.5">
            <div className="text-3xl font-black text-blue-400 leading-none">{komunikasi}</div>
            <p className="text-[9px] text-zinc-400 uppercase tracking-widest font-bold mt-1">{komunikasiPct}% Kekuatan</p>
          </div>
          <div className="w-full h-1 bg-zinc-850 rounded-full overflow-hidden mt-0.5">
            <div className="h-full bg-blue-500 rounded-full transition-all duration-500" style={{ width: `${komunikasiPct}%` }}></div>
          </div>
        </div>

        {/* Metric 4: Avionik */}
        <div id="stat-avionik" className="bg-zinc-900 border border-zinc-800 p-4 rounded-xl flex flex-col justify-between min-h-[120px] hover:border-zinc-700 transition-all shadow-lg">
          <div className="flex justify-between items-start">
            <span className="text-[10px] font-bold text-zinc-500 uppercase tracking-wider">Avionik</span>
            <Cpu className="w-3.5 h-3.5 text-purple-400" />
          </div>
          <div className="my-1.5">
            <div className="text-3xl font-black text-purple-400 leading-none">{avionik}</div>
            <p className="text-[9px] text-zinc-400 uppercase tracking-widest font-bold mt-1">{avionikPct}% Kekuatan</p>
          </div>
          <div className="w-full h-1 bg-zinc-850 rounded-full overflow-hidden mt-0.5">
            <div className="h-full bg-purple-500 rounded-full transition-all duration-500" style={{ width: `${avionikPct}%` }}></div>
          </div>
        </div>
      </div>

      {/* Sidebar Content Stack */}
      <div className="space-y-4">
        {/* Quick Analysis Sidebar */}
        <div className="bg-zinc-900 border border-zinc-800 p-5 rounded-xl shadow-lg flex flex-col justify-between min-h-[300px]">
          <div>
            <h3 className="text-xs font-bold text-zinc-400 uppercase tracking-widest flex items-center gap-2">
              <Award className="w-4 h-4 text-emerald-400" />
              Analisis UKP Periode 10/04
            </h3>
            <p className="text-[10px] text-zinc-500 mt-1">Analisis kelayakan kenaikan pangkat terotomatisasi regulasi militer.</p>
          </div>

          <div className="space-y-3 my-4">
            <div className="flex justify-between items-center border-b border-zinc-850 pb-2">
              <span className="text-xs text-zinc-400">Kandidat Layak (UKP)</span>
              <span className="text-sm font-black text-white">{eligibleUKP.length} Personel</span>
            </div>
            <div className="flex justify-between items-center border-b border-zinc-850 pb-2">
              <span className="text-xs text-zinc-400">Belum Dikbang Prasyarat</span>
              <span className="text-sm font-black text-yellow-500">{waitingPrereq.length} Personel</span>
            </div>
            <div>
              <div className="text-[10px] text-zinc-500 uppercase font-bold mb-1.5">Progress Kelengkapan Data</div>
              <div className="w-full h-1.5 bg-zinc-800 rounded-full overflow-hidden">
                <div className="h-full bg-emerald-500 rounded-full transition-all duration-500" style={{ width: `${dataCompletenessPct}%` }}></div>
              </div>
              <div className="flex justify-between items-center text-[9px] text-zinc-500 mt-1">
                <span>Standardisasi Sinkronisasi</span>
                <span>{dataCompletenessPct}%</span>
              </div>
            </div>
          </div>

          <div className="bg-zinc-850/50 p-2.5 rounded-lg border border-zinc-800/80 text-[10px] text-zinc-400 leading-relaxed">
            Kalkulasi Masa Dinas Personel (<span className="text-zinc-300 font-bold">MDP</span>) dievaluasi otomatis untuk usulan periode kenaikan pangkat berikutnya.
          </div>
        </div>

        {/* Pie Card */}
        <div className="bg-zinc-900 border border-zinc-800 p-5 rounded-xl flex flex-col justify-between h-[310px] shadow-lg">
          <div>
            <h4 className="text-xs font-bold text-zinc-400 uppercase tracking-widest flex items-center gap-2">
              <Shield className="w-3.5 h-3.5 text-emerald-400" />
              Komposisi Sub Korps
            </h4>
            <p className="text-[11px] text-zinc-500 mt-1">Perbandingan kekuatan personel di setiap keahlian profesi.</p>
          </div>
          <div className="h-40 relative flex items-center justify-center my-1">
            {subKorpsChartData.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={subKorpsChartData}
                    cx="50%"
                    cy="50%"
                    innerRadius={45}
                    outerRadius={65}
                    paddingAngle={4}
                    dataKey="value"
                  >
                    {subKorpsChartData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip
                    contentStyle={{
                      backgroundColor: "#18181b",
                      border: "1px solid #27272a",
                      borderRadius: "8px",
                      color: "#fff",
                      fontSize: "11px",
                    }}
                  />
                </PieChart>
              </ResponsiveContainer>
            ) : (
              <div className="text-zinc-500 text-xs">Tidak ada data</div>
            )}
            {/* Center absolute label */}
            <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
              <span className="text-xl font-black text-white">{total}</span>
              <span className="text-[8px] text-zinc-500 uppercase font-semibold tracking-wider">Personel</span>
            </div>
          </div>
          <div className="flex justify-center flex-wrap gap-2 text-[9px] font-bold text-zinc-400 border-t border-zinc-850 pt-2.5">
            {subKorpsChartData.map((item, index) => (
              <div key={index} className="flex items-center gap-1">
                <span
                  className="w-1.5 h-1.5 rounded-full inline-block"
                  style={{ backgroundColor: item.color }}
                ></span>
                <span>
                  {item.name} ({item.value})
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Bar Chart: Rank Strength */}
        <div className="bg-zinc-900 border border-zinc-800 p-5 rounded-xl flex flex-col justify-between h-[330px] shadow-lg">
          <div>
            <h4 className="text-xs font-bold text-zinc-400 uppercase tracking-widest flex items-center gap-2">
              <Shield className="w-3.5 h-3.5 text-emerald-400" />
              Kekuatan Berdasarkan Strata
            </h4>
            <p className="text-[11px] text-zinc-500 mt-1">Distribusi kekuatan personel profesi elektronika berdasarkan pangkat aktual.</p>
          </div>
          <div className="h-44 my-1">
            {rankChartData.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={rankChartData} margin={{ top: 10, right: 5, left: -30, bottom: 0 }}>
                  <XAxis dataKey="name" tick={{ fill: "#a1a1aa", fontSize: 9 }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fill: "#a1a1aa", fontSize: 9 }} axisLine={false} tickLine={false} />
                  <Tooltip
                    cursor={{ fill: "rgba(39, 39, 42, 0.4)" }}
                    contentStyle={{
                      backgroundColor: "#18181b",
                      border: "1px solid #27272a",
                      borderRadius: "8px",
                      color: "#fff",
                      fontSize: "11px",
                    }}
                  />
                  <Bar dataKey="Jumlah" radius={[3, 3, 0, 0]} barSize={16}>
                    {rankChartData.map((entry, index) => (
                      <Cell
                        key={`cell-${index}`}
                        fill={index % 2 === 0 ? "#10b981" : "#3b82f6"} // Emerald & Blue alternate
                      />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="text-zinc-500 text-xs h-full flex items-center justify-center">Tidak ada data</div>
            )}
          </div>
          <div className="flex items-center gap-1.5 text-[9px] text-zinc-500 border-t border-zinc-850 pt-2.5">
            <GraduationCap className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
            <span>Mempresentasikan sebaran berjenjang Korps Elektronika secara aktual.</span>
          </div>
        </div>

        {/* Education Breakdown (Bento Box) */}
        <div className="bg-zinc-900 border border-zinc-800 p-5 rounded-xl flex flex-col gap-4 shadow-lg">
          <div>
            <div className="text-[10px] font-bold text-zinc-500 uppercase tracking-wider mb-2.5">Kualifikasi Akademik (Ijazah Umum)</div>
            <div className="flex items-end justify-between gap-1.5">
              {Object.keys(eduCounts).map((edu) => {
                const count = eduCounts[edu];
                const heightPct = Math.max(8, Math.round((count / maxEduCount) * 100));
                return (
                  <div key={edu} className="flex flex-col items-center gap-1.5 flex-1">
                    <div className="w-full bg-zinc-800 rounded-t relative group flex items-end justify-center" style={{ height: "70px" }}>
                      {/* Hover count indicator */}
                      <span className="absolute -top-6 text-[9px] font-bold text-zinc-300 opacity-0 group-hover:opacity-100 transition-opacity bg-zinc-950 px-1 rounded border border-zinc-800">
                        {count}
                      </span>
                      <div
                        className={`w-full rounded-t transition-all duration-500 ${
                          edu === "S1" ? "bg-emerald-500" : "bg-zinc-600 group-hover:bg-zinc-500"
                        }`}
                        style={{ height: `${heightPct}%` }}
                      ></div>
                    </div>
                    <span className="text-[9px] font-bold text-zinc-400">{edu}</span>
                  </div>
                );
              })}
            </div>
          </div>
          <div className="border-t border-zinc-800 pt-3">
            <div className="text-[9px] text-zinc-500 uppercase tracking-widest font-bold">Kualifikasi Tertinggi</div>
            <div className="text-2xl font-black text-white mt-0.5">{s1PlusPct}% S1+</div>
            <p className="text-[10px] text-zinc-400 mt-1">Presentase personel yang memiliki latar akademik setingkat Sarjana ke atas.</p>
          </div>
        </div>

        {/* Quick Print Callout Bento Card */}
        <div className="bg-emerald-600 p-4 rounded-xl shadow-lg flex items-center justify-between group cursor-pointer hover:bg-emerald-500 transition-colors">
          <div>
            <div className="text-[9px] font-bold uppercase text-emerald-100 tracking-widest">Cetak Dokumen Kekuatan</div>
            <div className="text-sm font-black text-white leading-tight mt-0.5">REKAP BULANAN</div>
            <p className="text-[9px] text-emerald-200 mt-0.5">Ekspor format standar militer.</p>
          </div>
          <div className="w-8 h-8 bg-emerald-700/50 rounded-lg flex items-center justify-center text-white group-hover:scale-105 transition-transform">
            <svg className="w-4 h-4 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M17 17h2a2 2 0 002-2v-4a2 2 0 00-2-2H5a2 2 0 00-2 2v4a2 2 0 002 2h2m2 4h6a2 2 0 002-2v-4a2 2 0 00-2-2H9a2 2 0 00-2 2v4a2 2 0 002 2zm8-12V5a2 2 0 00-2-2H9a2 2 0 00-2 2v4h10z"></path>
            </svg>
          </div>
        </div>
      </div>
    </div>
  );
}

