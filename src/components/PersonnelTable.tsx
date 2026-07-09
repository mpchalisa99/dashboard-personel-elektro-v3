import React, { useState, useMemo, useEffect } from "react";
import { Personnel } from "../mockData";
import {
  Search,
  ArrowUpDown,
  ChevronLeft,
  ChevronRight,
  Download,
  AlertTriangle,
  Award,
  BookOpen,
  Globe,
  Settings2,
  Calendar,
  GraduationCap,
  CheckCircle2,
  XCircle,
  HelpCircle,
  MapPin,
  UserCheck,
  Shield,
  Zap,
} from "lucide-react";
import {
  checkSetukpaEligibility,
  checkUKPBataEligibility,
  checkSusbamenjurlekEligibility,
  checkSusjurlataEligibility,
  checkSetukbaEligibility,
  checkDikbangumEligibility,
  calculateAge,
  calculateMDDP,
  checkGeneralUKPEligibility
} from "../utils/criteriaChecker";

interface PersonnelTableProps {
  data: Personnel[];
}

type FilterType = 
  | "Semua" 
  | "Pensiun" 
  | "UKP" 
  | "Luar_TNI_AU" 
  | "Pendidikan" 
  | "Lemhannas" 
  | "Sesko_TNI" 
  | "Seskoau" 
  | "Sekkau"
  | "SETUKPA"
  | "SETUKBA"
  | "SUSBAMENJURLEK"
  | "SUSJURLATA"
  | "Lulus_Lemhannas"
  | "Lulus_Sesko_TNI"
  | "Lulus_Seskoau"
  | "Lulus_Sekkau";

export default function PersonnelTable({ data }: PersonnelTableProps) {
  const [searchQuery, setSearchQuery] = useState("");
  const [activeFilter, setActiveFilter] = useState<FilterType>("Semua");
  const [pangkatFilter, setPangkatFilter] = useState<string[]>([]);
  const [pendidikanFilter, setPendidikanFilter] = useState<string[]>([]);
  
  // Criteria Checker state
  const [selectedPersonNrp, setSelectedPersonNrp] = useState<string>("");
  const [checkerPapuaMode, setCheckerPapuaMode] = useState<boolean>(false);
  const [selectedCheckerTab, setSelectedCheckerTab] = useState<"SETUKPA" | "UKPBATA" | "SUSBAMEN" | "SUSJUR" | "SETUKBA" | "SEKKAU" | "SESKO" | "SESKOTNI" | "LEMHANNAS" | "UKP" | "SESAU" | "SUSPAJEMEN">("UKP");
  const [checkerSearchQuery, setCheckerSearchQuery] = useState<string>("");
  const [showCheckerSearchResults, setShowCheckerSearchResults] = useState<boolean>(false);

  // Synchronize checkerSearchQuery with selected person
  useEffect(() => {
    if (selectedPersonNrp) {
      const p = data.find((item) => item.NRP === selectedPersonNrp);
      if (p) {
        setCheckerSearchQuery(`${p.PANGKAT} ${p.NAMA}`);
      }
    } else {
      setCheckerSearchQuery("");
    }
  }, [selectedPersonNrp, data]);

  // Synchronize selectedCheckerTab with eligibility
  useEffect(() => {
    if (selectedPersonNrp) {
      const p = data.find((item) => item.NRP === selectedPersonNrp);
      if (p) {
        const dikbangum = checkDikbangumEligibility(p);
        const eligibleOptions = {
          UKP: true, // Always visible
          SUSPAJEMEN: dikbangum.SUSPAJEMEN.isEligible,
          SEKKAU: dikbangum.SEKKAU.isEligible,
          SESAU: dikbangum.SESAU.isEligible,
          SESKO: dikbangum.SESKOAU.isEligible,
          SESKOTNI: dikbangum.SESKOTNI.isEligible,
          LEMHANNAS: dikbangum.LEMHANNAS.isEligible,
          SUSBAMEN: checkSusbamenjurlekEligibility(p).isEligible,
          SETUKPA: checkSetukpaEligibility(p, checkerPapuaMode).isEligible,
          SUSJUR: checkSusjurlataEligibility(p).isEligible,
          SETUKBA: checkSetukbaEligibility(p, checkerPapuaMode).isEligible,
          UKPBATA: checkUKPBataEligibility(p).isEligible,
        };

        // If current tab is not eligible, switch to the first eligible tab
        if (!eligibleOptions[selectedCheckerTab]) {
          const tabsOrder: ("SETUKPA" | "UKPBATA" | "SUSBAMEN" | "SUSJUR" | "SETUKBA" | "SEKKAU" | "SESKO" | "SESKOTNI" | "LEMHANNAS" | "UKP" | "SESAU" | "SUSPAJEMEN")[] = [
            "UKP",
            "SUSPAJEMEN",
            "SEKKAU",
            "SESAU",
            "SESKO",
            "SESKOTNI",
            "LEMHANNAS",
            "SETUKPA",
            "SUSBAMEN",
            "SETUKBA",
            "SUSJUR",
            "UKPBATA",
          ];
          const firstEligible = tabsOrder.find((t) => eligibleOptions[t]);
          if (firstEligible) {
            setSelectedCheckerTab(firstEligible);
          }
        }
      }
    }
  }, [selectedPersonNrp, checkerPapuaMode, data, selectedCheckerTab]);

  // Function to format date cleanly
  const formatDate = (dateStr: string) => {
    if (!dateStr) return "-";
    try {
      const d = new Date(dateStr);
      if (isNaN(d.getTime())) return dateStr;
      return d.toLocaleDateString("id-ID", {
        day: "2-digit",
        month: "2-digit",
        year: "numeric",
      });
    } catch {
      return dateStr;
    }
  };

  // Pagination & Sorting state
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(10);
  const [sortColumn, setSortColumn] = useState<keyof Personnel | "TGL_PENSIUN" | "UKP_ELIGIBLE_DATE">("NAMA");
  const [sortDirection, setSortDirection] = useState<"asc" | "desc">("asc");

  // Column visibility state
  const [visibleColumns, setVisibleColumns] = useState({
    NRP: true,
    NAMA: true,
    PANGKAT: true,
    SUB_KORPS: true,
    JABATAN: true,
    STATUS_DINAS: true,
    TGL_LAHIR: false,
    TGL_PENSIUN: true,
    TMT_PANGKAT: false,
    UKP_ELIGIBLE_DATE: true,
    SUMBER_PA: true,
    TAHUN_LULUS: true,
    DIKBANG: true,
    PENDIDIKAN: true,
  });
  const [showColumnConfig, setShowColumnConfig] = useState(false);

  // Constants
  const availablePangkat = ["Marsdya", "Marsda", "Marsma", "Kolonel", "Letkol", "Mayor", "Kapten", "Lettu", "Letda"];
  const availablePendidikan = ["S3", "S2", "S1", "D3", "SMA"];

  // Handle Sort
  const handleSort = (colName: keyof typeof visibleColumns) => {
    if (sortColumn === colName) {
      setSortDirection(sortDirection === "asc" ? "desc" : "asc");
    } else {
      setSortColumn(colName as any);
      setSortDirection("asc");
    }
    setCurrentPage(1);
  };

  // 1. Get UKP target information text (matching Streamlit's target calculation)
  const ukpPeriodText = useMemo(() => {
    const now = new Date();
    const currentMonth = now.getMonth() + 1; // 1-indexed
    let targetBulan = 4;
    let targetTahun = now.getFullYear();

    if (currentMonth < 4) {
      targetBulan = 4;
      targetTahun = now.getFullYear();
    } else if (currentMonth < 10) {
      targetBulan = 10;
      targetTahun = now.getFullYear();
    } else {
      targetBulan = 4;
      targetTahun = now.getFullYear() + 1;
    }
    return `Kandidat UKP (SE/2/IV/2025) Periode Depan: 1 ${
      targetBulan === 4 ? "April" : "Oktober"
    } ${targetTahun}`;
  }, []);

  // 2. Perform all filtering
  const filteredData = useMemo(() => {
    const now = new Date();

    return data.filter((row: any) => {
      // Fast search
      if (searchQuery) {
        const query = searchQuery.toLowerCase();
        const matchesName = String(row.NAMA || "").toLowerCase().includes(query);
        const matchesNrp = String(row.NRP || "").toLowerCase().includes(query);
        if (!matchesName && !matchesNrp) return false;
      }

      // Fast Administrative Buttons
      if (activeFilter === "Pensiun") {
        if (!row.TGL_PENSIUN) return false;
        const pensionDate = new Date(row.TGL_PENSIUN);
        const oneYearFromNow = new Date();
        oneYearFromNow.setFullYear(now.getFullYear() + 1);

        // Check if pension date is within the next 1 year
        const isRetiringSoon = pensionDate >= now && pensionDate <= oneYearFromNow;
        if (!isRetiringSoon) return false;
      } else if (activeFilter === "UKP") {
        if (!row.UKP_ELIGIBLE_DATE) return false;
        const eligibleDate = new Date(row.UKP_ELIGIBLE_DATE);

        // Target Date based on Streamlit logic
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

        // Eligible if UKP eligible date is <= target UKP date
        if (eligibleDate > targetUKPDate) return false;
      } else if (activeFilter === "Luar_TNI_AU") {
        const status = String(row.STATUS_DINAS || "").toLowerCase();
        if (!status.includes("luar struktural") && !status.includes("luar tni au")) return false;
      } else if (activeFilter === "Pendidikan") {
        const status = String(row.STATUS_DINAS || "").toLowerCase();
        if (!status.includes("pendidikan") && !status.includes("dik")) return false;
      } else if (activeFilter === "Lemhannas") {
        if (!checkDikbangumEligibility(row).LEMHANNAS.isEligible) return false;
      } else if (activeFilter === "Sesko_TNI") {
        if (!checkDikbangumEligibility(row).SESKOTNI.isEligible) return false;
      } else if (activeFilter === "Seskoau") {
        if (!checkDikbangumEligibility(row).SESKOAU.isEligible) return false;
      } else if (activeFilter === "Sekkau") {
        if (!checkDikbangumEligibility(row).SEKKAU.isEligible) return false;
      } else if (activeFilter === "SETUKPA") {
        if (!checkSetukpaEligibility(row, checkerPapuaMode).isEligible) return false;
      } else if (activeFilter === "SETUKBA") {
        if (!checkSetukbaEligibility(row, checkerPapuaMode).isEligible) return false;
      } else if (activeFilter === "SUSBAMENJURLEK") {
        if (!checkSusbamenjurlekEligibility(row).isEligible) return false;
      } else if (activeFilter === "SUSJURLATA") {
        if (!checkSusjurlataEligibility(row).isEligible) return false;
      } else if (activeFilter === "Lulus_Lemhannas") {
        const dikbang = String(row.DIKBANG || "").toLowerCase();
        if (!dikbang.includes("lemhannas") && !dikbang.includes("lemhanas")) return false;
      } else if (activeFilter === "Lulus_Sesko_TNI") {
        const dikbang = String(row.DIKBANG || "").toLowerCase();
        if (!dikbang.includes("sesko tni") && !dikbang.includes("seskotni")) return false;
      } else if (activeFilter === "Lulus_Seskoau") {
        const dikbang = String(row.DIKBANG || "").toLowerCase();
        if (!dikbang.includes("seskoau") && !dikbang.includes("sesko au")) return false;
      } else if (activeFilter === "Lulus_Sekkau") {
        const dikbang = String(row.DIKBANG || "").toLowerCase();
        if (!dikbang.includes("sekkau")) return false;
      }

      // Multi-select Pangkat
      if (pangkatFilter.length > 0) {
        if (!pangkatFilter.includes(row.PANGKAT)) return false;
      }

      // Multi-select Pendidikan
      if (pendidikanFilter.length > 0) {
        if (!pendidikanFilter.includes(row.PENDIDIKAN)) return false;
      }

      return true;
    });
  }, [data, searchQuery, activeFilter, pangkatFilter, pendidikanFilter]);

  // Determine if the current view is for Bintara / Tamtama
  const isBintaraTamtamaView = useMemo(() => {
    // If the active filter is Bintara/Tamtama specific
    if (["SETUKPA", "SETUKBA", "SUSBAMENJURLEK", "SUSJURLATA"].includes(activeFilter)) {
      return true;
    }
    // If the pangkatFilter is specified and only contains Bintara/Tamtama ranks
    if (pangkatFilter.length > 0) {
      const perwiraRanks = ["Marsdya", "Marsda", "Marsma", "Kolonel", "Letkol", "Mayor", "Kapten", "Lettu", "Letda"];
      const hasPerwira = pangkatFilter.some(r => perwiraRanks.includes(r));
      const hasBata = pangkatFilter.some(r => !perwiraRanks.includes(r));
      if (hasBata && !hasPerwira) return true;
    }
    // Otherwise, check the filtered data: if mostly Bintara/Tamtama
    if (filteredData.length > 0) {
      const perwiraCount = filteredData.filter(row => {
        const p = String(row.PANGKAT || "").toLowerCase();
        return ["mars", "kol", "letk", "may", "kap", "lett", "letd"].some(r => p.includes(r));
      }).length;
      return perwiraCount < (filteredData.length / 2);
    }
    return false;
  }, [activeFilter, pangkatFilter, filteredData]);

  // Dynamic header labels based on whether it is Bintara/Tamtama view or Perwira view
  const columnLabels = useMemo(() => {
    if (isBintaraTamtamaView) {
      return {
        NRP: "NRP",
        NAMA: "Nama",
        PANGKAT: "Pangkat",
        JABATAN: "Jabatan",
        SUB_KORPS: "Kejuruan",
        STATUS_DINAS: "Status Dinas",
        TGL_LAHIR: "Tgl Lahir",
        TGL_PENSIUN: "Tgl Pensiun",
        TMT_PANGKAT: "TMT Pkt",
        UKP_ELIGIBLE_DATE: "TMT UKP",
        SUMBER_PA: "Asal Masuk",
        TAHUN_LULUS: "Thn Masuk / Lls",
        DIKBANG: "Pendidikan Militer",
        PENDIDIKAN: "Pendidikan Umum"
      };
    } else {
      return {
        NRP: "NRP",
        NAMA: "Nama Lengkap",
        PANGKAT: "Pangkat",
        JABATAN: "Jabatan",
        SUB_KORPS: "Sub Korps",
        STATUS_DINAS: "Status Dinas",
        TGL_LAHIR: "Tgl Lahir",
        TGL_PENSIUN: "Tgl Pensiun",
        TMT_PANGKAT: "TMT Pangkat",
        UKP_ELIGIBLE_DATE: "TMT UKP",
        SUMBER_PA: "Sumber PA",
        TAHUN_LULUS: "Thn Lulus",
        DIKBANG: "Dikbangum",
        PENDIDIKAN: "Pendidikan"
      };
    }
  }, [isBintaraTamtamaView]);

  // 3. Perform sorting
  const sortedData = useMemo(() => {
    const sorted = [...filteredData];
    sorted.sort((a: any, b: any) => {
      let valA = a[sortColumn] ?? "";
      let valB = b[sortColumn] ?? "";

      // Convert to dates or string comparisons
      if (typeof valA === "string") valA = valA.toLowerCase();
      if (typeof valB === "string") valB = valB.toLowerCase();

      if (valA < valB) return sortDirection === "asc" ? -1 : 1;
      if (valA > valB) return sortDirection === "asc" ? 1 : -1;
      return 0;
    });
    return sorted;
  }, [filteredData, sortColumn, sortDirection]);

  // 4. Paginate data
  const paginatedData = useMemo(() => {
    const startIndex = (currentPage - 1) * itemsPerPage;
    return sortedData.slice(startIndex, startIndex + itemsPerPage);
  }, [sortedData, currentPage, itemsPerPage]);

  const totalPages = Math.ceil(sortedData.length / itemsPerPage) || 1;

  // 5. Handle CSV download
  const handleCSVDownload = () => {
    const keys = Object.keys(visibleColumns) as Array<keyof typeof visibleColumns>;
    const csvRows = [];

    // Add human-readable headers that matches the current Excel format
    const headers = keys.map(k => (columnLabels as any)[k] || String(k).replace(/_/g, " "));
    csvRows.push(headers.join(","));

    // Add rows
    for (const row of sortedData) {
      const values = keys.map((header) => {
        const escaped = String((row as any)[header] ?? "").replace(/"/g, '\\"');
        return `"${escaped}"`;
      });
      csvRows.push(values.join(","));
    }

    const blob = new Blob([csvRows.join("\n")], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.setAttribute("href", url);
    link.setAttribute("download", `Data_Personel_Elektronika_${activeFilter}_${new Date().toISOString().split("T")[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const togglePangkat = (rank: string) => {
    setPangkatFilter((prev) =>
      prev.includes(rank) ? prev.filter((r) => r !== rank) : [...prev, rank]
    );
    setCurrentPage(1);
  };

  const togglePendidikan = (edu: string) => {
    setPendidikanFilter((prev) =>
      prev.includes(edu) ? prev.filter((e) => e !== edu) : [...prev, edu]
    );
    setCurrentPage(1);
  };

  return (
    <div className="bg-zinc-900 border border-zinc-800 p-6 rounded-xl space-y-6 shadow-xl">
      {/* Filters Head */}
      <div className="flex flex-col gap-4">
        {/* Row 1: Search and Column setup */}
        <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between">
          <div className="relative flex-1 max-w-md">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-500" />
            <input
              id="search-input"
              type="text"
              placeholder="Cari berdasarkan nama atau NRP..."
              className="w-full pl-10 pr-4 py-2 border border-zinc-800 rounded-xl text-sm focus:outline-hidden focus:ring-1 focus:ring-emerald-500 focus:border-transparent text-white placeholder-zinc-500 bg-zinc-950"
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setCurrentPage(1);
              }}
            />
          </div>

          <div className="flex gap-2 items-center justify-end">
            {/* Toggle Config Menu */}
            <button
              id="col-config-btn"
              onClick={() => setShowColumnConfig(!showColumnConfig)}
              className="px-3.5 py-2 border border-zinc-800 rounded-xl text-zinc-300 bg-zinc-800/80 hover:bg-zinc-700 hover:text-white transition-colors text-xs font-bold flex items-center gap-1.5 cursor-pointer"
            >
              <Settings2 className="w-3.5 h-3.5" />
              Kolom
            </button>

            {/* Export CSV */}
            <button
              id="export-csv-btn"
              onClick={handleCSVDownload}
              className="px-4 py-2 bg-emerald-600 text-white border border-emerald-500 rounded-xl hover:bg-emerald-500 hover:brightness-110 transition-all text-xs font-bold flex items-center gap-1.5 shadow-md cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              Ekspor CSV
            </button>
          </div>
        </div>

        {/* Column Visibility Config Panel */}
        {showColumnConfig && (
          <div id="col-config-panel" className="bg-zinc-950 p-4 rounded-xl border border-zinc-800 grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-6 gap-3">
            {Object.keys(visibleColumns).map((col) => (
              <label key={col} className="flex items-center gap-2 text-xs font-bold text-zinc-400 hover:text-white cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={(visibleColumns as any)[col]}
                  onChange={() =>
                    setVisibleColumns((prev: any) => ({
                      ...prev,
                      [col]: !prev[col],
                    }))
                  }
                  className="rounded-sm accent-emerald-500 text-emerald-500 focus:ring-emerald-500 w-3.5 h-3.5 border-zinc-800 bg-zinc-900"
                />
                {(columnLabels as any)[col] || col.replace(/_/g, " ")}
              </label>
            ))}
          </div>
        )}

        {/* Strata Pangkat & Kualifikasi Akademik (Moved to first position) */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pb-4 border-b border-zinc-800/80">
          {/* Pangkat Dropdowns */}
          <div>
            <span className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest block mb-2">Strata Pangkat:</span>
            <div className="flex flex-wrap gap-1.5">
              {availablePangkat.map((rank) => {
                const isSelected = pangkatFilter.includes(rank);
                
                // Determine strata coloring
                let btnClass = "";
                if (["Marsdya", "Marsda", "Marsma"].includes(rank)) {
                  // Pati: Amber Theme
                  btnClass = isSelected
                    ? "bg-amber-600 text-white border-amber-500 shadow-md shadow-amber-950/20"
                    : "bg-amber-950/20 text-amber-400 border-amber-900/30 hover:bg-amber-950/45 hover:text-amber-200";
                } else if (["Kolonel", "Letkol", "Mayor"].includes(rank)) {
                  // Pamen: Blue Theme
                  btnClass = isSelected
                    ? "bg-blue-600 text-white border-blue-500 shadow-md shadow-blue-950/20"
                    : "bg-blue-950/20 text-blue-400 border-blue-900/30 hover:bg-blue-950/45 hover:text-blue-200";
                } else {
                  // Pama: Teal Theme
                  btnClass = isSelected
                    ? "bg-teal-600 text-white border-teal-500 shadow-md shadow-teal-950/20"
                    : "bg-teal-950/20 text-teal-400 border-teal-900/30 hover:bg-teal-950/45 hover:text-teal-200";
                }

                return (
                  <button
                    key={rank}
                    onClick={() => togglePangkat(rank)}
                    className={`px-2.5 py-1.5 rounded-lg text-[11px] font-bold border transition-all cursor-pointer ${btnClass}`}
                  >
                    {rank}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Pendidikan Dropdowns */}
          <div className="space-y-4">
            <div>
              <span className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest block mb-2">Kualifikasi Akademik:</span>
              <div className="flex flex-wrap gap-1.5">
                {availablePendidikan.map((edu) => {
                  const isSelected = pendidikanFilter.includes(edu);
                  return (
                    <button
                      key={edu}
                      onClick={() => togglePendidikan(edu)}
                      className={`px-2.5 py-1.5 rounded-lg text-xs font-bold border transition-colors cursor-pointer ${
                        isSelected
                          ? "bg-emerald-600 text-white border-emerald-500 shadow-sm"
                          : "bg-zinc-950/40 text-zinc-400 border-zinc-800 hover:bg-zinc-800 hover:text-zinc-200"
                      }`}
                    >
                      {edu}
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <span className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest block mb-2">Pendidikan Militer (Lulusan):</span>
              <div className="flex flex-wrap gap-1.5">
                {[
                  { id: "Lulus_Lemhannas", label: "Lemhannas" },
                  { id: "Lulus_Sesko_TNI", label: "Sesko TNI" },
                  { id: "Lulus_Seskoau", label: "Seskoau" },
                  { id: "Lulus_Sekkau", label: "Sekkau" },
                ].map((item) => {
                  const isSelected = activeFilter === item.id;
                  return (
                    <button
                      key={item.id}
                      onClick={() => {
                        setActiveFilter(isSelected ? "Semua" : (item.id as FilterType));
                        setCurrentPage(1);
                      }}
                      className={`px-2.5 py-1.5 rounded-lg text-xs font-bold border transition-colors cursor-pointer flex items-center gap-1.5 ${
                        isSelected
                          ? "bg-amber-600 text-white border-amber-500 shadow-sm"
                          : "bg-zinc-950/40 text-zinc-400 border-zinc-800 hover:bg-zinc-800 hover:text-zinc-200"
                      }`}
                    >
                      <GraduationCap className="w-3.5 h-3.5" />
                      Lulus {item.label}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </div>

        {/* Row 2: Fast Administrative Quick Filters */}
        <div>
          <span className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest block mb-2">Filter Cepat Administratif:</span>
          <div className="flex flex-wrap gap-2">
            <button
              id="filter-all"
              onClick={() => {
                setActiveFilter("Semua");
                setCurrentPage(1);
              }}
              className={`px-4 py-2 rounded-xl text-xs font-bold transition-all border ${
                activeFilter === "Semua"
                  ? "bg-zinc-850 text-emerald-400 border-emerald-500/50 shadow-sm"
                  : "bg-zinc-950/40 text-zinc-400 border-zinc-800 hover:bg-zinc-800 hover:text-zinc-200"
              }`}
            >
              Semua Personel
            </button>

            <button
              id="filter-pensiun"
              onClick={() => {
                setActiveFilter("Pensiun");
                setCurrentPage(1);
              }}
              className={`px-4 py-2 rounded-xl text-xs font-bold transition-all border flex items-center gap-1.5 ${
                activeFilter === "Pensiun"
                  ? "bg-red-950/20 text-red-400 border-red-900/80 shadow-sm"
                  : "bg-zinc-950/40 text-zinc-400 border-zinc-800 hover:bg-zinc-800 hover:text-zinc-200"
              }`}
            >
              <AlertTriangle className="w-3.5 h-3.5 text-red-400" />
              Pensiun 1 Thn Kedepan
            </button>

            <button
              id="filter-ukp"
              onClick={() => {
                setActiveFilter("UKP");
                setCurrentPage(1);
              }}
              className={`px-4 py-2 rounded-xl text-xs font-bold transition-all border flex items-center gap-1.5 ${
                activeFilter === "UKP"
                  ? "bg-blue-950/20 text-blue-400 border-blue-900/80 shadow-sm"
                  : "bg-zinc-950/40 text-zinc-400 border-zinc-800 hover:bg-zinc-800 hover:text-zinc-200"
              }`}
            >
              <Award className="w-3.5 h-3.5 text-blue-400" />
              Kandidat UKP (SE/2/IV/2025)
            </button>

            <button
              id="filter-luar"
              onClick={() => {
                setActiveFilter("Luar_TNI_AU");
                setCurrentPage(1);
              }}
              className={`px-4 py-2 rounded-xl text-xs font-bold transition-all border flex items-center gap-1.5 ${
                activeFilter === "Luar_TNI_AU"
                  ? "bg-emerald-950/20 text-emerald-400 border-emerald-900/80 shadow-sm"
                  : "bg-zinc-950/40 text-zinc-400 border-zinc-800 hover:bg-zinc-800 hover:text-zinc-200"
              }`}
            >
              <Globe className="w-3.5 h-3.5 text-emerald-400" />
              Dinas Luar TNI AU
            </button>

            <button
              id="filter-pendidikan"
              onClick={() => {
                setActiveFilter("Pendidikan");
                setCurrentPage(1);
              }}
              className={`px-4 py-2 rounded-xl text-xs font-bold transition-all border flex items-center gap-1.5 ${
                activeFilter === "Pendidikan"
                  ? "bg-purple-950/20 text-purple-400 border-purple-900/80 shadow-sm"
                  : "bg-zinc-950/40 text-zinc-400 border-zinc-800 hover:bg-zinc-800 hover:text-zinc-200"
              }`}
            >
              <BookOpen className="w-3.5 h-3.5 text-purple-400" />
              Sedang Pendidikan
            </button>
          </div>
        </div>

        {/* Grouped Target School and Personnel Classification Filters */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 p-4 bg-zinc-950/30 rounded-xl border border-zinc-900">
          
          {/* Column 1: Perwira (SEKKAU, SESKO, SESKO TNI, LEMHANNAS) */}
          <div className="space-y-3">
            <div className="flex items-center gap-1.5 border-b border-zinc-900 pb-1.5">
              <span className="w-2 h-2 rounded-full bg-amber-500"></span>
              <span className="text-[11px] font-black text-amber-400 uppercase tracking-wider">
                Perwira (Sekolah Target)
              </span>
            </div>
            <div className="flex flex-col gap-1.5">
              <button
                id="filter-sekkau"
                onClick={() => {
                  setActiveFilter("Sekkau");
                  setCurrentPage(1);
                }}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all border flex items-center gap-1.5 cursor-pointer w-full ${
                  activeFilter === "Sekkau"
                    ? "bg-amber-950/20 text-amber-400 border-amber-500/50 shadow-sm"
                    : "bg-zinc-950/40 text-zinc-400 border-zinc-900 hover:bg-zinc-800 hover:text-zinc-200"
                }`}
              >
                <GraduationCap className="w-3.5 h-3.5 text-amber-400" />
                SEKKAU
              </button>

              <button
                id="filter-seskoau"
                onClick={() => {
                  setActiveFilter("Seskoau");
                  setCurrentPage(1);
                }}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all border flex items-center gap-1.5 cursor-pointer w-full ${
                  activeFilter === "Seskoau"
                    ? "bg-amber-950/20 text-amber-400 border-amber-500/50 shadow-sm"
                    : "bg-zinc-950/40 text-zinc-400 border-zinc-900 hover:bg-zinc-800 hover:text-zinc-200"
                }`}
              >
                <GraduationCap className="w-3.5 h-3.5 text-amber-400" />
                SESKO (Seskoau)
              </button>

              <button
                id="filter-seskotni"
                onClick={() => {
                  setActiveFilter("Sesko_TNI");
                  setCurrentPage(1);
                }}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all border flex items-center gap-1.5 cursor-pointer w-full ${
                  activeFilter === "Sesko_TNI"
                    ? "bg-amber-950/20 text-amber-400 border-amber-500/50 shadow-sm"
                    : "bg-zinc-950/40 text-zinc-400 border-zinc-900 hover:bg-zinc-800 hover:text-zinc-200"
                }`}
              >
                <GraduationCap className="w-3.5 h-3.5 text-amber-400" />
                SESKO TNI
              </button>

              <button
                id="filter-lemhannas"
                onClick={() => {
                  setActiveFilter("Lemhannas");
                  setCurrentPage(1);
                }}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all border flex items-center gap-1.5 cursor-pointer w-full ${
                  activeFilter === "Lemhannas"
                    ? "bg-amber-950/20 text-amber-400 border-amber-500/50 shadow-sm"
                    : "bg-zinc-950/40 text-zinc-400 border-zinc-900 hover:bg-zinc-800 hover:text-zinc-200"
                }`}
              >
                <GraduationCap className="w-3.5 h-3.5 text-amber-400" />
                LEMHANNAS
              </button>
            </div>
          </div>

          {/* Column 2: Bintara (D2, SETUKPA) */}
          <div className="space-y-3">
            <div className="flex items-center gap-1.5 border-b border-zinc-900 pb-1.5">
              <span className="w-2 h-2 rounded-full bg-emerald-500"></span>
              <span className="text-[11px] font-black text-emerald-400 uppercase tracking-wider">
                Bintara (Sekolah Target)
              </span>
            </div>
            <div className="flex flex-col gap-1.5">
              <button
                id="filter-susbamen"
                onClick={() => {
                  setActiveFilter("SUSBAMENJURLEK");
                  setCurrentPage(1);
                }}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all border flex items-center gap-1.5 cursor-pointer w-full ${
                  activeFilter === "SUSBAMENJURLEK"
                    ? "bg-emerald-950/20 text-emerald-400 border-emerald-500/50 shadow-sm"
                    : "bg-zinc-950/40 text-zinc-400 border-zinc-900 hover:bg-zinc-800 hover:text-zinc-200"
                }`}
              >
                <Shield className="w-3.5 h-3.5 text-emerald-400" />
                D2 SUSBAMENJURLEK
              </button>

              <button
                id="filter-setukpa"
                onClick={() => {
                  setActiveFilter("SETUKPA");
                  setCurrentPage(1);
                }}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all border flex items-center gap-1.5 cursor-pointer w-full ${
                  activeFilter === "SETUKPA"
                    ? "bg-emerald-950/20 text-emerald-400 border-emerald-500/50 shadow-sm"
                    : "bg-zinc-950/40 text-zinc-400 border-zinc-900 hover:bg-zinc-800 hover:text-zinc-200"
                }`}
              >
                <UserCheck className="w-3.5 h-3.5 text-emerald-400" />
                SETUKPA (Dik 4 Bln)
              </button>
            </div>
          </div>

          {/* Column 3: Tamtama (D1, SETUKBA) */}
          <div className="space-y-3">
            <div className="flex items-center gap-1.5 border-b border-zinc-900 pb-1.5">
              <span className="w-2 h-2 rounded-full bg-sky-500"></span>
              <span className="text-[11px] font-black text-sky-400 uppercase tracking-wider">
                Tamtama (Sekolah Target)
              </span>
            </div>
            <div className="flex flex-col gap-1.5">
              <button
                id="filter-susjurlata"
                onClick={() => {
                  setActiveFilter("SUSJURLATA");
                  setCurrentPage(1);
                }}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all border flex items-center gap-1.5 cursor-pointer w-full ${
                  activeFilter === "SUSJURLATA"
                    ? "bg-sky-950/20 text-sky-400 border-sky-500/50 shadow-sm"
                    : "bg-zinc-950/40 text-zinc-400 border-zinc-900 hover:bg-zinc-800 hover:text-zinc-200"
                }`}
              >
                <Shield className="w-3.5 h-3.5 text-sky-400" />
                D1 SUSJURLATA
              </button>

              <button
                id="filter-setukba"
                onClick={() => {
                  setActiveFilter("SETUKBA");
                  setCurrentPage(1);
                }}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all border flex items-center gap-1.5 cursor-pointer w-full ${
                  activeFilter === "SETUKBA"
                    ? "bg-sky-950/20 text-sky-400 border-sky-500/50 shadow-sm"
                    : "bg-zinc-950/40 text-zinc-400 border-zinc-900 hover:bg-zinc-800 hover:text-zinc-200"
                }`}
              >
                <UserCheck className="w-3.5 h-3.5 text-sky-400" />
                SETUKBA (Dik 2 Bln)
              </button>

              {/* Quick Papua Mode Toggle placed elegantly below Tamtama buttons */}
              <div className="pt-2">
                <label className="flex items-center justify-between gap-2 px-3 py-1.5 bg-zinc-950/80 border border-zinc-800/65 rounded-xl text-[10px] font-bold text-zinc-400 hover:text-white cursor-pointer select-none">
                  <span className="flex items-center gap-1.5">
                    <MapPin className="w-3 h-3 text-red-400 animate-pulse" />
                    Papua / Perbatasan
                  </span>
                  <input
                    type="checkbox"
                    checked={checkerPapuaMode}
                    onChange={(e) => {
                      setCheckerPapuaMode(e.target.checked);
                      setCurrentPage(1);
                    }}
                    className="rounded-sm accent-emerald-500 text-emerald-500 focus:ring-emerald-500 w-3.5 h-3.5 border-zinc-850 bg-zinc-900 cursor-pointer"
                  />
                </label>
              </div>
            </div>
          </div>

        </div>

        {/* Info Banner when filter is selected */}
        {activeFilter === "UKP" && (
          <div className="bg-blue-950/20 text-blue-300 p-3 rounded-xl text-xs font-semibold border border-blue-900/50 flex items-center gap-2">
            <Calendar className="w-4 h-4 text-blue-400 shrink-0 animate-pulse" />
            <span>{ukpPeriodText}</span>
          </div>
        )}

        {activeFilter === "Pensiun" && (
          <div className="bg-red-950/20 text-red-300 p-3 rounded-xl text-xs font-semibold border border-red-900/50 flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 text-red-400 shrink-0 animate-bounce" />
            <span>Mendata personel elektronika yang berusia mendekati batas usia pensiun maksimum (58 tahun untuk Perwira, 53 tahun untuk Bintara & Tamtama) dalam periode 1 tahun mendatang.</span>
          </div>
        )}

        {activeFilter === "Lemhannas" && (
          <div className="bg-amber-950/20 text-amber-300 p-3 rounded-xl text-xs font-semibold border border-amber-900/50 flex flex-col gap-1.5 animate-fade-in">
            <div className="flex items-center gap-2">
              <GraduationCap className="w-4 h-4 text-amber-400 shrink-0 animate-pulse" />
              <span className="font-bold">Kandidat Seleksi LEMHANNAS</span>
            </div>
            <p className="text-[11px] text-zinc-400">
              Syarat Utama: Strata Perwira Menengah/Pati (Kolonel ke atas) dan sisa masa dinas sebelum pensiun minimal 5 tahun.
            </p>
          </div>
        )}

        {activeFilter === "Sesko_TNI" && (
          <div className="bg-indigo-950/20 text-indigo-300 p-3 rounded-xl text-xs font-semibold border border-indigo-900/50 flex flex-col gap-1.5 animate-fade-in">
            <div className="flex items-center gap-2">
              <GraduationCap className="w-4 h-4 text-indigo-400 shrink-0 animate-pulse" />
              <span className="font-bold">Kandidat Seleksi SESKO TNI</span>
            </div>
            <p className="text-[11px] text-zinc-400">
              Syarat Utama: Pangkat Kolonel, Usia maksimal 49 tahun, dan lulusan Sesko Angkatan (Seskoau/Seskoad/Seskoal) minimal 3 tahun.
            </p>
          </div>
        )}

        {activeFilter === "Seskoau" && (
          <div className="bg-sky-950/20 text-sky-300 p-3 rounded-xl text-xs font-semibold border border-sky-900/50 flex flex-col gap-1.5 animate-fade-in">
            <div className="flex items-center gap-2">
              <GraduationCap className="w-4 h-4 text-sky-400 shrink-0 animate-pulse" />
              <span className="font-bold">Kandidat Seleksi SESKOAU</span>
            </div>
            <p className="text-[11px] text-zinc-400">
              Syarat Utama: Pangkat Mayor / Letkol, Usia maksimal 43 tahun, dan lulusan Sekkau / setingkat.
            </p>
          </div>
        )}

        {activeFilter === "Sekkau" && (
          <div className="bg-teal-950/20 text-teal-300 p-3 rounded-xl text-xs font-semibold border border-teal-900/50 flex flex-col gap-1.5 animate-fade-in">
            <div className="flex items-center gap-2">
              <GraduationCap className="w-4 h-4 text-teal-400 shrink-0 animate-pulse" />
              <span className="font-bold">Kandidat Seleksi SEKKAU</span>
            </div>
            <p className="text-[11px] text-zinc-400">
              Syarat Utama: Pangkat Kapten, Usia maksimal 40 tahun, dan lulusan Sesarcab / setingkat.
            </p>
          </div>
        )}

        {activeFilter === "Lulus_Lemhannas" && (
          <div className="bg-amber-950/20 text-amber-300 p-3 rounded-xl text-xs font-semibold border border-amber-900/50 flex flex-col gap-1.5 animate-fade-in">
            <div className="flex items-center gap-2">
              <GraduationCap className="w-4 h-4 text-amber-400 shrink-0 animate-pulse" />
              <span className="font-bold">Alumni Pendidikan LEMHANNAS</span>
            </div>
            <p className="text-[11px] text-zinc-400">
              Menampilkan personel elektronika yang sudah lulus Lembaga Ketahanan Nasional (Lemhannas).
            </p>
          </div>
        )}

        {activeFilter === "Lulus_Sesko_TNI" && (
          <div className="bg-amber-950/20 text-amber-300 p-3 rounded-xl text-xs font-semibold border border-amber-900/50 flex flex-col gap-1.5 animate-fade-in">
            <div className="flex items-center gap-2">
              <GraduationCap className="w-4 h-4 text-amber-400 shrink-0 animate-pulse" />
              <span className="font-bold">Alumni Pendidikan SESKO TNI</span>
            </div>
            <p className="text-[11px] text-zinc-400">
              Menampilkan personel elektronika yang sudah lulus Sekolah Staf dan Komando TNI (Sesko TNI).
            </p>
          </div>
        )}

        {activeFilter === "Lulus_Seskoau" && (
          <div className="bg-amber-950/20 text-amber-300 p-3 rounded-xl text-xs font-semibold border border-amber-900/50 flex flex-col gap-1.5 animate-fade-in">
            <div className="flex items-center gap-2">
              <GraduationCap className="w-4 h-4 text-amber-400 shrink-0 animate-pulse" />
              <span className="font-bold">Alumni Pendidikan SESKOAU</span>
            </div>
            <p className="text-[11px] text-zinc-400">
              Menampilkan personel elektronika yang sudah lulus Sekolah Staf dan Komando Angkatan Udara (Seskoau).
            </p>
          </div>
        )}

        {activeFilter === "Lulus_Sekkau" && (
          <div className="bg-amber-950/20 text-amber-300 p-3 rounded-xl text-xs font-semibold border border-amber-900/50 flex flex-col gap-1.5 animate-fade-in">
            <div className="flex items-center gap-2">
              <GraduationCap className="w-4 h-4 text-amber-400 shrink-0 animate-pulse" />
              <span className="font-bold">Alumni Pendidikan SEKKAU</span>
            </div>
            <p className="text-[11px] text-zinc-400">
              Menampilkan personel elektronika yang sudah lulus Sekolah Komando Kesatuan Angkatan Udara (Sekkau).
            </p>
          </div>
        )}

        {activeFilter === "SETUKPA" && (
          <div className="bg-emerald-950/20 text-emerald-300 p-3 rounded-xl text-xs font-semibold border border-emerald-900/50 flex flex-col gap-1.5 animate-fade-in">
            <div className="flex items-center gap-2">
              <UserCheck className="w-4 h-4 text-emerald-400 shrink-0 animate-pulse" />
              <span className="font-bold">Kandidat Seleksi SETUKPA (DIK 4 BLN) - {checkerPapuaMode ? "Kriteria Papua (MDPA 4 Th)" : "Kriteria Reguler"}</span>
            </div>
            <p className="text-[11px] text-zinc-400">
              Syarat Utama: Pangkat min Sertu (Sertu, Serka, Serma, Pelda, Peltu), Usia maks 47 tahun (lulusan Semaba) / 49 tahun (lulusan Setukba). Masa dinas Sertu disesuaikan berdasarkan kualifikasi pendidikan (S1/D3/SBITL/ISD).
            </p>
          </div>
        )}

        {activeFilter === "SETUKBA" && (
          <div className="bg-teal-950/20 text-teal-300 p-3 rounded-xl text-xs font-semibold border border-teal-900/50 flex flex-col gap-1.5 animate-fade-in">
            <div className="flex items-center gap-2">
              <UserCheck className="w-4 h-4 text-teal-400 shrink-0 animate-pulse" />
              <span className="font-bold">Kandidat Seleksi SETUKBA (DIK 2 BLN) - {checkerPapuaMode ? "Kriteria Papua" : "Kriteria Reguler"}</span>
            </div>
            <p className="text-[11px] text-zinc-400">
              Syarat Utama: Pangkat Praka atau Kopda, Usia maks 45 tahun 0 bulan. Masa dinas Praka disesuaikan berdasarkan kualifikasi akademik (S1/D3/SLTA/SLTP).
            </p>
          </div>
        )}

        {activeFilter === "SUSBAMENJURLEK" && (
          <div className="bg-amber-950/20 text-amber-300 p-3 rounded-xl text-xs font-semibold border border-amber-900/50 flex flex-col gap-1.5 animate-fade-in">
            <div className="flex items-center gap-2">
              <Shield className="w-4 h-4 text-amber-400 shrink-0" />
              <span className="font-bold">Kandidat Pendidikan SUSBAMENJURLEK (D2 Bintara)</span>
            </div>
            <p className="text-[11px] text-zinc-400">
              Syarat Utama: Golongan pangkat Bintara minimal Sersan Satu (Sertu ke atas), lulusan Sejurba/SBIT, dan usia maksimal pendidikan 38 tahun. Susbamenjurlek setara dengan jenjang Diploma 2 (D2) khusus untuk golongan Bintara.
            </p>
          </div>
        )}

        {activeFilter === "SUSJURLATA" && (
          <div className="bg-sky-950/20 text-sky-300 p-3 rounded-xl text-xs font-semibold border border-sky-900/50 flex flex-col gap-1.5 animate-fade-in">
            <div className="flex items-center gap-2">
              <Shield className="w-4 h-4 text-sky-400 shrink-0" />
              <span className="font-bold">Kandidat Pendidikan SUSJURLATA (D1 Tamtama)</span>
            </div>
            <p className="text-[11px] text-zinc-400">
              Syarat Utama: Golongan pangkat Tamtama minimal Prajurit Satu (Pratu) Masa Dinas minimal 2 Tahun atau lebih tinggi, lulusan Sejursarta, dan usia maksimal pendidikan 38 tahun. Susjurlata setara dengan jenjang Diploma 1 (D1) khusus untuk golongan Tamtama.
            </p>
          </div>
        )}

      </div>

      {/* Main Table View */}
      <div className="border border-zinc-800 rounded-xl overflow-hidden shadow-2xl bg-zinc-950">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-zinc-800/40 border-b border-zinc-800 text-zinc-400 text-[10px] uppercase font-extrabold tracking-wider select-none">
                {visibleColumns.NRP && (
                  <th onClick={() => handleSort("NRP")} className="p-4 cursor-pointer hover:bg-zinc-800 transition-colors">
                    <div className="flex items-center gap-1.5">
                      {columnLabels.NRP}
                      <ArrowUpDown className="w-3.5 h-3.5 text-zinc-500" />
                    </div>
                  </th>
                )}
                {visibleColumns.NAMA && (
                  <th onClick={() => handleSort("NAMA")} className="p-4 cursor-pointer hover:bg-zinc-800 transition-colors min-w-[200px]">
                    <div className="flex items-center gap-1.5">
                      {columnLabels.NAMA}
                      <ArrowUpDown className="w-3.5 h-3.5 text-zinc-500" />
                    </div>
                  </th>
                )}
                {visibleColumns.PANGKAT && (
                  <th onClick={() => handleSort("PANGKAT")} className="p-4 cursor-pointer hover:bg-zinc-800 transition-colors">
                    <div className="flex items-center gap-1.5">
                      {columnLabels.PANGKAT}
                      <ArrowUpDown className="w-3.5 h-3.5 text-zinc-500" />
                    </div>
                  </th>
                )}
                {visibleColumns.JABATAN && (
                  <th onClick={() => handleSort("JABATAN" as any)} className="p-4 cursor-pointer hover:bg-zinc-800 transition-colors min-w-[185px]">
                    <div className="flex items-center gap-1.5">
                      {columnLabels.JABATAN}
                      <ArrowUpDown className="w-3.5 h-3.5 text-zinc-500" />
                    </div>
                  </th>
                )}
                {visibleColumns.SUB_KORPS && (
                  <th onClick={() => handleSort("SUB_KORPS")} className="p-4 cursor-pointer hover:bg-zinc-800 transition-colors">
                    <div className="flex items-center gap-1.5">
                      {columnLabels.SUB_KORPS}
                      <ArrowUpDown className="w-3.5 h-3.5 text-zinc-500" />
                    </div>
                  </th>
                )}
                {visibleColumns.STATUS_DINAS && (
                  <th onClick={() => handleSort("STATUS_DINAS")} className="p-4 cursor-pointer hover:bg-zinc-800 transition-colors">
                    <div className="flex items-center gap-1.5">
                      {columnLabels.STATUS_DINAS}
                      <ArrowUpDown className="w-3.5 h-3.5 text-zinc-500" />
                    </div>
                  </th>
                )}
                {visibleColumns.TGL_LAHIR && (
                  <th onClick={() => handleSort("TGL_LAHIR")} className="p-4 cursor-pointer hover:bg-zinc-800 transition-colors">
                    <div className="flex items-center gap-1.5">
                      {columnLabels.TGL_LAHIR}
                      <ArrowUpDown className="w-3.5 h-3.5 text-zinc-500" />
                    </div>
                  </th>
                )}
                {visibleColumns.TGL_PENSIUN && (
                  <th onClick={() => handleSort("TGL_PENSIUN" as any)} className="p-4 cursor-pointer hover:bg-zinc-800 transition-colors">
                    <div className="flex items-center gap-1.5">
                      {columnLabels.TGL_PENSIUN}
                      <ArrowUpDown className="w-3.5 h-3.5 text-zinc-500" />
                    </div>
                  </th>
                )}
                {visibleColumns.TMT_PANGKAT && (
                  <th onClick={() => handleSort("TMT_PANGKAT")} className="p-4 cursor-pointer hover:bg-zinc-800 transition-colors">
                    <div className="flex items-center gap-1.5">
                      {columnLabels.TMT_PANGKAT}
                      <ArrowUpDown className="w-3.5 h-3.5 text-zinc-500" />
                    </div>
                  </th>
                )}
                {visibleColumns.UKP_ELIGIBLE_DATE && (
                  <th onClick={() => handleSort("UKP_ELIGIBLE_DATE" as any)} className="p-4 cursor-pointer hover:bg-zinc-800 transition-colors">
                    <div className="flex items-center gap-1.5">
                      {columnLabels.UKP_ELIGIBLE_DATE}
                      <ArrowUpDown className="w-3.5 h-3.5 text-zinc-500" />
                    </div>
                  </th>
                )}
                {visibleColumns.SUMBER_PA && (
                  <th onClick={() => handleSort("SUMBER_PA")} className="p-4 cursor-pointer hover:bg-zinc-800 transition-colors">
                    <div className="flex items-center gap-1.5">
                      {columnLabels.SUMBER_PA}
                      <ArrowUpDown className="w-3.5 h-3.5 text-zinc-500" />
                    </div>
                  </th>
                )}
                {visibleColumns.TAHUN_LULUS && (
                  <th onClick={() => handleSort("TAHUN_LULUS")} className="p-4 cursor-pointer hover:bg-zinc-800 transition-colors">
                    <div className="flex items-center gap-1.5">
                      {columnLabels.TAHUN_LULUS}
                      <ArrowUpDown className="w-3.5 h-3.5 text-zinc-500" />
                    </div>
                  </th>
                )}
                {visibleColumns.DIKBANG && (
                  <th onClick={() => handleSort("DIKBANG")} className="p-4 cursor-pointer hover:bg-zinc-800 transition-colors">
                    <div className="flex items-center gap-1.5">
                      {columnLabels.DIKBANG}
                      <ArrowUpDown className="w-3.5 h-3.5 text-zinc-500" />
                    </div>
                  </th>
                )}
                {visibleColumns.PENDIDIKAN && (
                  <th onClick={() => handleSort("PENDIDIKAN")} className="p-4 cursor-pointer hover:bg-zinc-800 transition-colors">
                    <div className="flex items-center gap-1.5">
                      {columnLabels.PENDIDIKAN}
                      <ArrowUpDown className="w-3.5 h-3.5 text-zinc-500" />
                    </div>
                  </th>
                )}
              </tr>
            </thead>
            <tbody className="text-xs">
              {paginatedData.length > 0 ? (
                paginatedData.map((row: any, rIdx) => {
                  // UKP alert or Pension highlight check
                  const isPensionSoon = (() => {
                    if (!row.TGL_PENSIUN) return false;
                    const pensionDate = new Date(row.TGL_PENSIUN);
                    const oneYearFromNow = new Date();
                    oneYearFromNow.setFullYear(new Date().getFullYear() + 1);
                    return pensionDate >= new Date() && pensionDate <= oneYearFromNow;
                  })();

                  const isUkpReady = (() => {
                    if (!row.UKP_ELIGIBLE_DATE) return false;
                    const eligibleDate = new Date(row.UKP_ELIGIBLE_DATE);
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
                    return eligibleDate <= targetUKPDate;
                  })();

                  // Styles depending on state
                  let rowBg = rIdx % 2 === 0 ? "bg-zinc-900" : "bg-zinc-900/50";
                  if (isPensionSoon && activeFilter === "Pensiun") {
                    rowBg = "bg-red-950/20 hover:bg-red-950/30";
                  } else if (isUkpReady && activeFilter === "UKP") {
                    rowBg = "bg-blue-950/20 hover:bg-blue-950/30";
                  }

                  return (
                    <tr
                      key={row.NRP || rIdx}
                      onClick={() => {
                        setSelectedPersonNrp(row.NRP);
                        const el = document.getElementById("eligibility-checker-panel");
                        if (el) {
                          el.scrollIntoView({ behavior: "smooth" });
                        }
                      }}
                      className={`${rowBg} border-b border-zinc-800 hover:bg-zinc-850/60 active:bg-zinc-800/80 transition-colors text-zinc-100 cursor-pointer`}
                      title="Klik untuk memilih & menganalisis kelayakan personel"
                    >
                      {visibleColumns.NRP && (
                        <td className="p-4 text-xs font-bold text-zinc-400 font-mono">
                          {row.NRP}
                        </td>
                      )}
                      {visibleColumns.NAMA && (
                        <td className="p-4 text-xs font-black text-white flex items-center justify-between gap-1.5 group/name">
                          <span>{row.NAMA}</span>
                          <button
                            onClick={() => {
                              setSelectedPersonNrp(row.NRP);
                              const el = document.getElementById("eligibility-checker-panel");
                              if (el) {
                                el.scrollIntoView({ behavior: "smooth" });
                              }
                            }}
                            className="opacity-0 group-hover/name:opacity-100 px-2 py-0.5 bg-zinc-800 hover:bg-emerald-600 hover:text-white text-emerald-400 rounded-md text-[10px] font-bold border border-zinc-700/50 transition-all cursor-pointer flex items-center gap-1 shrink-0"
                            title="Analisis kelayakan pendidikan & pangkat"
                          >
                            <Zap className="w-2.5 h-2.5 text-amber-400" />
                            Analisis
                          </button>
                        </td>
                      )}
                      {visibleColumns.PANGKAT && (
                        <td className="p-4 text-xs text-zinc-300">
                          <span className="inline-flex items-center px-2 py-0.5 rounded-md text-[10px] font-bold bg-zinc-800 text-zinc-200 border border-zinc-750 uppercase">
                            {row.PANGKAT}
                          </span>
                        </td>
                      )}
                      {visibleColumns.JABATAN && (
                        <td className="p-4 text-xs text-zinc-300 font-medium">
                          {row.JABATAN || "-"}
                        </td>
                      )}
                      {visibleColumns.SUB_KORPS && (
                        <td className="p-4 text-xs text-zinc-300">
                          <span
                            className={`inline-flex items-center px-2 py-0.5 rounded-md text-[10px] font-bold border ${
                              row.SUB_KORPS.toLowerCase().includes("radar")
                                ? "bg-orange-950/30 text-orange-400 border-orange-900/50"
                                : row.SUB_KORPS.toLowerCase().includes("komunikasi")
                                ? "bg-blue-950/30 text-blue-400 border-blue-900/50"
                                : "bg-purple-950/30 text-purple-400 border-purple-900/50"
                            }`}
                          >
                            {row.SUB_KORPS}
                          </span>
                        </td>
                      )}
                      {visibleColumns.STATUS_DINAS && (
                        <td className="p-4 text-xs text-zinc-400 font-medium">
                          {row.STATUS_DINAS}
                        </td>
                      )}
                      {visibleColumns.TGL_LAHIR && (
                        <td className="p-4 text-xs text-zinc-500 font-mono">
                          {formatDate(row.TGL_LAHIR)}
                        </td>
                      )}
                      {visibleColumns.TGL_PENSIUN && (
                        <td className="p-4 text-xs font-mono">
                          <span
                            className={
                              isPensionSoon
                                ? "text-red-400 font-bold flex items-center gap-1"
                                : "text-zinc-400"
                            }
                          >
                            {formatDate(row.TGL_PENSIUN)}
                            {isPensionSoon && <span className="w-1.5 h-1.5 rounded-full bg-red-500 inline-block animate-ping"></span>}
                          </span>
                        </td>
                      )}
                      {visibleColumns.TMT_PANGKAT && (
                        <td className="p-4 text-xs text-zinc-500 font-mono">
                          {formatDate(row.TMT_PANGKAT)}
                        </td>
                      )}
                      {visibleColumns.UKP_ELIGIBLE_DATE && (
                        <td className="p-4 text-xs font-mono">
                          <span
                            className={
                              isUkpReady
                                ? "text-blue-400 font-bold flex items-center gap-1"
                                : "text-zinc-400"
                            }
                          >
                            {formatDate(row.UKP_ELIGIBLE_DATE)}
                            {isUkpReady && <span className="w-1.5 h-1.5 rounded-full bg-blue-500 inline-block animate-ping"></span>}
                          </span>
                        </td>
                      )}
                      {visibleColumns.SUMBER_PA && (
                        <td className="p-4 text-xs text-zinc-400">
                          {row.SUMBER_PA}
                        </td>
                      )}
                      {visibleColumns.TAHUN_LULUS && (
                        <td className="p-4 text-xs text-zinc-400 font-mono">
                          {row.TAHUN_LULUS || "-"}
                        </td>
                      )}
                      {visibleColumns.DIKBANG && (
                        <td className="p-4 text-xs text-zinc-500 italic">
                          {row.DIKBANG || "-"}
                        </td>
                      )}
                      {visibleColumns.PENDIDIKAN && (
                        <td className="p-4 text-xs text-zinc-300 font-semibold text-center">
                          {row.PENDIDIKAN || "-"}
                        </td>
                      )}
                    </tr>
                  );
                })
              ) : (
                <tr>
                  <td colSpan={13} className="p-8 text-center text-zinc-500 text-sm">
                    Tidak ada personel yang sesuai dengan kriteria filter saat ini.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Pagination Controls */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-4 pt-4 text-xs text-zinc-500">
        <div className="flex items-center gap-4">
          <span>
            Menampilkan <strong>{Math.min(sortedData.length, (currentPage - 1) * itemsPerPage + 1)}-{Math.min(sortedData.length, currentPage * itemsPerPage)}</strong> dari <strong>{sortedData.length}</strong> Personel
          </span>

          <select
            id="items-per-page-select"
            value={itemsPerPage}
            onChange={(e) => {
              setItemsPerPage(Number(e.target.value));
              setCurrentPage(1);
            }}
            className="px-2.5 py-1 border border-zinc-800 rounded-lg bg-zinc-950 text-zinc-300 font-bold cursor-pointer focus:outline-hidden"
          >
            <option value={5}>5 per Hal</option>
            <option value={10}>10 per Hal</option>
            <option value={20}>20 per Hal</option>
            <option value={50}>50 per Hal</option>
          </select>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            id="prev-page-btn"
            onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
            disabled={currentPage === 1}
            className="p-1.5 border border-zinc-800 rounded-lg text-zinc-400 hover:bg-zinc-800 hover:text-white disabled:opacity-30 disabled:hover:bg-transparent transition-colors cursor-pointer"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>

          {Array.from({ length: totalPages }).map((_, idx) => {
            const pageNum = idx + 1;
            // Only show close pages to avoid huge pagination rows
            if (pageNum === 1 || pageNum === totalPages || Math.abs(pageNum - currentPage) <= 1) {
              return (
                <button
                  key={pageNum}
                  onClick={() => setCurrentPage(pageNum)}
                  className={`w-7 h-7 rounded-lg font-bold transition-all cursor-pointer ${
                    currentPage === pageNum
                      ? "bg-emerald-600 text-white border border-emerald-500 shadow-md"
                      : "border border-zinc-800 text-zinc-400 hover:bg-zinc-800 hover:text-white"
                  }`}
                >
                  {pageNum}
                </button>
              );
            } else if (pageNum === 2 || pageNum === totalPages - 1) {
              return <span key={pageNum} className="px-1 text-zinc-600">...</span>;
            }
            return null;
          })}

          <button
            id="next-page-btn"
            onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
            disabled={currentPage === totalPages}
            className="p-1.5 border border-zinc-800 rounded-lg text-zinc-400 hover:bg-zinc-800 hover:text-white disabled:opacity-30 disabled:hover:bg-transparent transition-colors cursor-pointer"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Interactive Eligibility Checker Panel */}
      <div id="eligibility-checker-panel" className="mt-8 pt-8 border-t border-zinc-800 space-y-6 animate-fade-in">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
          <div>
            <h3 className="text-sm font-black text-white uppercase tracking-wider flex items-center gap-2">
              <Zap className="w-4 h-4 text-emerald-400 animate-pulse" />
              Kalkulator Elektro-Eligibility &amp; Analisis Berkas
            </h3>
            <p className="text-xs text-zinc-400 mt-1">
              Analisis otomatis kualifikasi pendidikan, kenaikan pangkat (UKP), dan kelayakan dikbang berdasarkan dokumen kriteria terbaru.
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0 relative">
            <span className="text-[11px] font-bold text-zinc-500 uppercase tracking-widest">Cari Personel:</span>
            <div className="relative">
              <input
                id="checker-search-input"
                type="text"
                placeholder="Ketik nama atau NRP..."
                value={checkerSearchQuery}
                onChange={(e) => {
                  setCheckerSearchQuery(e.target.value);
                  setShowCheckerSearchResults(true);
                  if (e.target.value === "") {
                    setSelectedPersonNrp("");
                  }
                }}
                onFocus={() => setShowCheckerSearchResults(true)}
                onBlur={() => {
                  // Wait slightly so click events on results register before hiding
                  setTimeout(() => setShowCheckerSearchResults(false), 200);
                }}
                className="w-64 px-3 py-1.5 border border-zinc-800 rounded-xl bg-zinc-950 text-zinc-200 text-xs font-bold focus:outline-hidden focus:ring-1 focus:ring-emerald-500 placeholder-zinc-600"
              />
              
              {/* Floating results dropdown */}
              {showCheckerSearchResults && (
                <div className="absolute right-0 mt-1.5 w-72 bg-zinc-950 border border-zinc-800 rounded-xl shadow-2xl z-50 max-h-60 overflow-y-auto divide-y divide-zinc-900 scrollbar-none">
                  {(() => {
                    const matched = data.filter((p) => {
                      const q = checkerSearchQuery.toLowerCase();
                      return (
                        p.NAMA.toLowerCase().includes(q) ||
                        p.NRP.toLowerCase().includes(q) ||
                        p.PANGKAT.toLowerCase().includes(q)
                      );
                    });
                    
                    if (matched.length === 0) {
                      return (
                        <div className="p-3 text-center text-xs text-zinc-500">
                          Personel tidak ditemukan
                        </div>
                      );
                    }
                    
                    return matched.slice(0, 10).map((p) => (
                      <div
                        key={p.NRP}
                        onMouseDown={() => {
                          setSelectedPersonNrp(p.NRP);
                          setCheckerSearchQuery(`${p.PANGKAT} ${p.NAMA}`);
                          setShowCheckerSearchResults(false);
                        }}
                        className="w-full text-left p-2.5 hover:bg-zinc-900 transition-colors flex flex-col gap-0.5 cursor-pointer"
                      >
                        <div className="flex justify-between items-center">
                          <span className="text-xs font-black text-white">{p.NAMA}</span>
                          <span className="text-[9px] font-extrabold text-emerald-400 bg-emerald-950/20 px-1.5 py-0.5 rounded border border-emerald-900/40 uppercase">
                            {p.PANGKAT}
                          </span>
                        </div>
                        <span className="text-[10px] font-mono text-zinc-400">
                          NRP: {p.NRP} | {p.SUB_KORPS}
                        </span>
                      </div>
                    ));
                  })()}
                </div>
              )}
            </div>
          </div>
        </div>

        {(() => {
          const selectedPerson = data.find(p => p.NRP === selectedPersonNrp);
          if (!selectedPerson) {
            return (
              <div className="bg-zinc-950/50 p-8 text-center text-zinc-500 text-xs border border-zinc-850/65 rounded-xl border-dashed">
                <HelpCircle className="w-8 h-8 text-zinc-600 mx-auto mb-2 animate-bounce" />
                Silakan cari personel pada kotak pencarian di atas atau **klik langsung pada baris data personel** di tabel di atas untuk memulai pemeriksaan kelayakan secara mendalam.
              </div>
            );
          }

          const dikbangum = checkDikbangumEligibility(selectedPerson);
          const eligibleOptions = {
            UKP: true,
            SUSPAJEMEN: dikbangum.SUSPAJEMEN.isEligible,
            SEKKAU: dikbangum.SEKKAU.isEligible,
            SESAU: dikbangum.SESAU.isEligible,
            SESKO: dikbangum.SESKOAU.isEligible,
            SESKOTNI: dikbangum.SESKOTNI.isEligible,
            LEMHANNAS: dikbangum.LEMHANNAS.isEligible,
            SUSBAMEN: checkSusbamenjurlekEligibility(selectedPerson).isEligible,
            SETUKPA: checkSetukpaEligibility(selectedPerson, checkerPapuaMode).isEligible,
            SUSJUR: checkSusjurlataEligibility(selectedPerson).isEligible,
            SETUKBA: checkSetukbaEligibility(selectedPerson, checkerPapuaMode).isEligible,
            UKPBATA: checkUKPBataEligibility(selectedPerson).isEligible,
          };

          const checkerReport = (() => {
            if (selectedCheckerTab === "UKP") {
              return checkGeneralUKPEligibility(selectedPerson);
            } else if (selectedCheckerTab === "SETUKPA") {
              return checkSetukpaEligibility(selectedPerson, checkerPapuaMode);
            } else if (selectedCheckerTab === "UKPBATA") {
              return checkUKPBataEligibility(selectedPerson);
            } else if (selectedCheckerTab === "SUSBAMEN") {
              return checkSusbamenjurlekEligibility(selectedPerson);
            } else if (selectedCheckerTab === "SUSJUR") {
              return checkSusjurlataEligibility(selectedPerson);
            } else if (selectedCheckerTab === "SETUKBA") {
              return checkSetukbaEligibility(selectedPerson, checkerPapuaMode);
            } else if (selectedCheckerTab === "SUSPAJEMEN") {
              return checkDikbangumEligibility(selectedPerson).SUSPAJEMEN;
            } else if (selectedCheckerTab === "SEKKAU") {
              return checkDikbangumEligibility(selectedPerson).SEKKAU;
            } else if (selectedCheckerTab === "SESAU") {
              return checkDikbangumEligibility(selectedPerson).SESAU;
            } else if (selectedCheckerTab === "SESKO") {
              return checkDikbangumEligibility(selectedPerson).SESKOAU;
            } else if (selectedCheckerTab === "SESKOTNI") {
              return checkDikbangumEligibility(selectedPerson).SESKOTNI;
            } else if (selectedCheckerTab === "LEMHANNAS") {
              return checkDikbangumEligibility(selectedPerson).LEMHANNAS;
            }
            return null;
          })();

          return (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 bg-zinc-950 p-6 rounded-xl border border-zinc-800 shadow-xl">
              {/* Person Profile Cards */}
              <div className="lg:col-span-4 space-y-4 border-r border-zinc-800/50 pr-0 lg:pr-6">
                <div className="flex items-center gap-3 bg-zinc-900 p-4 rounded-xl border border-zinc-850">
                  <div className="w-10 h-10 rounded-full bg-zinc-800 flex items-center justify-center text-emerald-400 font-extrabold text-xs border border-zinc-700 shrink-0">
                    {selectedPerson.PANGKAT.substring(0, 2).toUpperCase()}
                  </div>
                  <div className="min-w-0">
                    <h4 className="text-xs font-black text-white truncate" title={selectedPerson.NAMA}>{selectedPerson.NAMA}</h4>
                    <p className="text-[10px] font-mono text-zinc-400 mt-0.5 truncate">NRP: {selectedPerson.NRP} | {selectedPerson.SUB_KORPS}</p>
                  </div>
                </div>

                <div className="space-y-2 text-xs font-medium">
                  <div className="flex justify-between py-1 border-b border-zinc-850">
                    <span className="text-zinc-500">Pangkat Saat Ini:</span>
                    <span className="text-zinc-200 font-bold">{selectedPerson.PANGKAT}</span>
                  </div>
                  <div className="flex justify-between py-1 border-b border-zinc-850">
                    <span className="text-zinc-500">TMT Pangkat:</span>
                    <span className="text-zinc-300 font-mono">{formatDate(selectedPerson.TMT_PANGKAT)} ({calculateMDDP(selectedPerson.TMT_PANGKAT)} Th)</span>
                  </div>
                  {["letda", "lettu", "kapten", "mayor", "letkol", "kolonel", "marsma", "marsda", "marsdya", "marsekal"].some(r => (selectedPerson.PANGKAT || "").toLowerCase().includes(r)) && (
                    <div className="flex justify-between py-1 border-b border-zinc-850">
                      <span className="text-zinc-500 font-bold text-emerald-400">Masa Dinas Perwira (MDP):</span>
                      <span className="text-zinc-300 font-mono font-bold text-emerald-400">
                        {new Date().getFullYear() - (selectedPerson.TAHUN_LULUS || 0)} Tahun
                      </span>
                    </div>
                  )}
                  <div className="flex justify-between py-1 border-b border-zinc-850">
                    <span className="text-zinc-500">Usia Saat Ini:</span>
                    <span className="text-zinc-300 font-mono">{calculateAge(selectedPerson.TGL_LAHIR)} Tahun</span>
                  </div>
                  <div className="flex justify-between py-1 border-b border-zinc-850">
                    <span className="text-zinc-500">Pendidikan Terakhir:</span>
                    <span className="text-zinc-200 font-bold">{selectedPerson.PENDIDIKAN || "-"}</span>
                  </div>
                  <div className="flex justify-between py-1 border-b border-zinc-850">
                    <span className="text-zinc-500">Dikbang / Kursus:</span>
                    <span className="text-zinc-300 italic truncate max-w-[150px]" title={selectedPerson.DIKBANG}>{selectedPerson.DIKBANG || "-"}</span>
                  </div>
                  <div className="flex justify-between py-1 border-b border-zinc-850">
                    <span className="text-zinc-500">Sumber Perwira:</span>
                    <span className="text-zinc-300">{selectedPerson.SUMBER_PA || "-"}</span>
                  </div>
                </div>

                {/* Special Papua Mode Option */}
                <div className="p-3 bg-red-950/10 border border-red-900/30 rounded-xl space-y-1.5">
                  <label className="flex items-center gap-2 text-xs font-bold text-red-400 cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={checkerPapuaMode}
                      onChange={(e) => setCheckerPapuaMode(e.target.checked)}
                      className="rounded-sm accent-red-500 text-red-500 focus:ring-red-500 w-3.5 h-3.5 border-zinc-800 bg-zinc-900"
                    />
                    <MapPin className="w-3.5 h-3.5" />
                    Kriteria Wilayah Papua / Perbatasan
                  </label>
                  <p className="text-[10px] text-zinc-500 leading-relaxed">
                    Mengaktifkan kriteria MDPA 4 tahun secara terus-menerus dan penyesuaian kelonggaran masa dinas pangkat (Setukpa/Setukba) sesuai berkas kebijakan terbaru.
                  </p>
                </div>
              </div>

              {/* Checker Tabs & Report View */}
              <div className="lg:col-span-8 flex flex-col space-y-4">
                {/* Tab Navigation Grouped by Classification */}
                <div className="space-y-4">
                  {/* Perwira Section */}
                  {(eligibleOptions.SUSPAJEMEN || eligibleOptions.SEKKAU || eligibleOptions.SESAU || eligibleOptions.SESKO || eligibleOptions.SESKOTNI || eligibleOptions.LEMHANNAS) && (
                    <div className="space-y-1.5">
                      <span className="text-[10px] font-black text-amber-500 uppercase tracking-widest block pl-1">Target Sekolah Golongan Perwira (Memenuhi Syarat)</span>
                      <div className="flex flex-wrap gap-1 bg-zinc-950 p-1 rounded-xl border border-zinc-900">
                        {eligibleOptions.SUSPAJEMEN && (
                          <button
                            onClick={() => setSelectedCheckerTab("SUSPAJEMEN")}
                            className={`flex-1 min-w-[80px] px-2.5 py-1.5 rounded-lg text-[10px] sm:text-[11px] font-extrabold transition-all cursor-pointer text-center ${
                              selectedCheckerTab === "SUSPAJEMEN"
                                ? "bg-amber-600 text-white shadow-sm"
                                : "text-zinc-400 hover:text-white hover:bg-zinc-900"
                            }`}
                          >
                            SUSPAJEMEN
                          </button>
                        )}
                        {eligibleOptions.SEKKAU && (
                          <button
                            onClick={() => setSelectedCheckerTab("SEKKAU")}
                            className={`flex-1 min-w-[80px] px-2.5 py-1.5 rounded-lg text-[10px] sm:text-[11px] font-extrabold transition-all cursor-pointer text-center ${
                              selectedCheckerTab === "SEKKAU"
                                ? "bg-amber-600 text-white shadow-sm"
                                : "text-zinc-400 hover:text-white hover:bg-zinc-900"
                            }`}
                          >
                            SEKKAU
                          </button>
                        )}
                        {eligibleOptions.SESAU && (
                          <button
                            onClick={() => setSelectedCheckerTab("SESAU")}
                            className={`flex-1 min-w-[80px] px-2.5 py-1.5 rounded-lg text-[10px] sm:text-[11px] font-extrabold transition-all cursor-pointer text-center ${
                              selectedCheckerTab === "SESAU"
                                ? "bg-amber-600 text-white shadow-sm"
                                : "text-zinc-400 hover:text-white hover:bg-zinc-900"
                            }`}
                          >
                            SESAU
                          </button>
                        )}
                        {eligibleOptions.SESKO && (
                          <button
                            onClick={() => setSelectedCheckerTab("SESKO")}
                            className={`flex-1 min-w-[80px] px-2.5 py-1.5 rounded-lg text-[10px] sm:text-[11px] font-extrabold transition-all cursor-pointer text-center ${
                              selectedCheckerTab === "SESKO"
                                ? "bg-amber-600 text-white shadow-sm"
                                : "text-zinc-400 hover:text-white hover:bg-zinc-900"
                            }`}
                          >
                            SESKOAU
                          </button>
                        )}
                        {eligibleOptions.SESKOTNI && (
                          <button
                            onClick={() => setSelectedCheckerTab("SESKOTNI")}
                            className={`flex-1 min-w-[80px] px-2.5 py-1.5 rounded-lg text-[10px] sm:text-[11px] font-extrabold transition-all cursor-pointer text-center ${
                              selectedCheckerTab === "SESKOTNI"
                                ? "bg-amber-600 text-white shadow-sm"
                                : "text-zinc-400 hover:text-white hover:bg-zinc-900"
                            }`}
                          >
                            SESKO TNI
                          </button>
                        )}
                        {eligibleOptions.LEMHANNAS && (
                          <button
                            onClick={() => setSelectedCheckerTab("LEMHANNAS")}
                            className={`flex-1 min-w-[80px] px-2.5 py-1.5 rounded-lg text-[10px] sm:text-[11px] font-extrabold transition-all cursor-pointer text-center ${
                              selectedCheckerTab === "LEMHANNAS"
                                ? "bg-amber-600 text-white shadow-sm"
                                : "text-zinc-400 hover:text-white hover:bg-zinc-900"
                            }`}
                          >
                            LEMHANNAS
                          </button>
                        )}
                      </div>
                    </div>
                  )}

                  {/* Bintara & Tamtama Row */}
                  {(eligibleOptions.SUSBAMEN || eligibleOptions.SETUKPA || eligibleOptions.SUSJUR || eligibleOptions.SETUKBA) && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      {/* Bintara Section */}
                      {(eligibleOptions.SUSBAMEN || eligibleOptions.SETUKPA) ? (
                        <div className="space-y-1.5">
                          <span className="text-[10px] font-black text-emerald-500 uppercase tracking-widest block pl-1">Target Sekolah Golongan Bintara</span>
                          <div className="flex gap-1 bg-zinc-950 p-1 rounded-xl border border-zinc-900">
                            {eligibleOptions.SUSBAMEN && (
                              <button
                                onClick={() => setSelectedCheckerTab("SUSBAMEN")}
                                className={`flex-1 px-2.5 py-1.5 rounded-lg text-[10px] sm:text-[11px] font-extrabold transition-all cursor-pointer text-center ${
                                  selectedCheckerTab === "SUSBAMEN"
                                    ? "bg-emerald-600 text-white shadow-sm"
                                    : "text-zinc-400 hover:text-white hover:bg-zinc-900"
                                }`}
                              >
                                D2 SUSBAMENJURLEK
                              </button>
                            )}
                            {eligibleOptions.SETUKPA && (
                              <button
                                onClick={() => setSelectedCheckerTab("SETUKPA")}
                                className={`flex-1 px-2.5 py-1.5 rounded-lg text-[10px] sm:text-[11px] font-extrabold transition-all cursor-pointer text-center ${
                                  selectedCheckerTab === "SETUKPA"
                                    ? "bg-emerald-600 text-white shadow-sm"
                                    : "text-zinc-400 hover:text-white hover:bg-zinc-900"
                                }`}
                              >
                                SETUKPA (PA)
                              </button>
                            )}
                          </div>
                        </div>
                      ) : <div className="hidden sm:block"></div>}

                      {/* Tamtama Section */}
                      {(eligibleOptions.SUSJUR || eligibleOptions.SETUKBA) ? (
                        <div className="space-y-1.5">
                          <span className="text-[10px] font-black text-sky-500 uppercase tracking-widest block pl-1">Target Sekolah Golongan Tamtama</span>
                          <div className="flex gap-1 bg-zinc-950 p-1 rounded-xl border border-zinc-900">
                            {eligibleOptions.SUSJUR && (
                              <button
                                onClick={() => setSelectedCheckerTab("SUSJUR")}
                                className={`flex-1 px-2.5 py-1.5 rounded-lg text-[10px] sm:text-[11px] font-extrabold transition-all cursor-pointer text-center ${
                                  selectedCheckerTab === "SUSJUR"
                                    ? "bg-sky-600 text-white shadow-sm"
                                    : "text-zinc-400 hover:text-white hover:bg-zinc-900"
                                }`}
                              >
                                D1 SUSJURLATA
                              </button>
                            )}
                            {eligibleOptions.SETUKBA && (
                              <button
                                onClick={() => setSelectedCheckerTab("SETUKBA")}
                                className={`flex-1 px-2.5 py-1.5 rounded-lg text-[10px] sm:text-[11px] font-extrabold transition-all cursor-pointer text-center ${
                                  selectedCheckerTab === "SETUKBA"
                                    ? "bg-sky-600 text-white shadow-sm"
                                    : "text-zinc-400 hover:text-white hover:bg-zinc-900"
                                }`}
                              >
                                SETUKBA (BA)
                              </button>
                            )}
                          </div>
                        </div>
                      ) : <div className="hidden sm:block"></div>}
                    </div>
                  )}

                  {/* General / UKP Utility Section */}
                  {eligibleOptions.UKP && (
                    <div className="space-y-1.5">
                      <span className="text-[10px] font-black text-blue-500 uppercase tracking-widest block pl-1">Analisis Kenaikan Pangkat (UKP)</span>
                      <div className="flex gap-1 bg-zinc-950 p-1 rounded-xl border border-zinc-900">
                        <button
                          onClick={() => setSelectedCheckerTab("UKP")}
                          className={`flex-1 px-3 py-1.5 rounded-lg text-[10px] sm:text-[11px] font-extrabold transition-all cursor-pointer flex items-center justify-center gap-1.5 ${
                            selectedCheckerTab === "UKP"
                              ? "bg-blue-600 text-white shadow-sm font-black"
                              : "text-zinc-400 hover:text-white hover:bg-zinc-900"
                          }`}
                        >
                          <UserCheck className="w-3.5 h-3.5" />
                          Analisis Kelayakan UKP (Kenaikan Pangkat) Setingkat di Atasnya
                        </button>
                      </div>
                    </div>
                  )}

                  {/* Empty state if NO schools/checks are eligible */}
                  {!Object.values(eligibleOptions).some(Boolean) && (
                    <div className="p-6 bg-red-950/10 border border-red-900/35 rounded-xl text-center space-y-2">
                      <AlertTriangle className="w-6 h-6 text-red-500 mx-auto animate-bounce" />
                      <h5 className="text-xs font-black text-white uppercase tracking-wider">Tidak Ada Data Sekolah yang Memenuhi Syarat</h5>
                      <p className="text-xs text-zinc-400 leading-relaxed max-w-md mx-auto">
                        Personel ini belum memenuhi kriteria kelayakan dasar/administratif untuk target sekolah manapun saat ini.
                      </p>
                    </div>
                  )}
                </div>

                {/* Report Panel */}
                <div className="flex-1 space-y-4">
                  {checkerReport && (
                    <div className="space-y-4 animate-fade-in">
                      <div className="flex flex-col sm:flex-row gap-3 sm:items-center justify-between p-4 bg-zinc-900 border border-zinc-800 rounded-xl">
                        <div>
                          <h5 className="text-[10px] font-bold text-zinc-500 uppercase tracking-wider">ANALISIS KELAYAKAN</h5>
                          <h6 className="text-xs sm:text-sm font-extrabold text-white mt-1">{(checkerReport as any).criteriaName}</h6>
                        </div>
                        <span
                          className={`px-3 py-1 rounded-xl text-xs font-black border flex items-center gap-1.5 shrink-0 self-start sm:self-center ${
                            (checkerReport as any).isEligible
                              ? "bg-emerald-950/30 text-emerald-400 border-emerald-500/30 shadow-[0_0_15px_rgba(16,185,129,0.15)]"
                              : "bg-red-950/30 text-red-400 border-red-500/30"
                          }`}
                        >
                          {(checkerReport as any).isEligible ? (
                            <>
                              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                              MEMENUHI SYARAT
                            </>
                          ) : (
                            <>
                              <XCircle className="w-3.5 h-3.5 text-red-400 shrink-0" />
                              BELUM MEMENUHI
                            </>
                          )}
                        </span>
                      </div>

                      <div className="text-xs font-semibold p-3 bg-zinc-905/60 text-zinc-300 border border-zinc-850/85 rounded-lg leading-relaxed">
                        {(checkerReport as any).details}
                      </div>

                      <div className="border border-zinc-850 rounded-xl overflow-hidden bg-zinc-950">
                        <div className="overflow-x-auto">
                          <table className="w-full text-left border-collapse text-xs">
                            <thead>
                              <tr className="bg-zinc-900/50 text-zinc-500 text-[9px] uppercase font-bold tracking-wider border-b border-zinc-850">
                                <th className="p-3">Kriteria Penilaian</th>
                                <th className="p-3">Kesesuaian</th>
                                <th className="p-3">Data Aktual</th>
                                <th className="p-3">Kebutuhan Berkas</th>
                              </tr>
                            </thead>
                            <tbody>
                              {(checkerReport as any).checklist.map((item: any, idx: number) => (
                                <tr key={idx} className="border-b border-zinc-850/50 hover:bg-zinc-900/30">
                                  <td className="p-3 font-medium text-zinc-300">{item.label}</td>
                                  <td className="p-3">
                                    <span
                                      className={`inline-flex items-center px-2 py-0.5 rounded-md text-[9px] font-extrabold border uppercase ${
                                        item.status === "pass"
                                          ? "bg-emerald-950/20 text-emerald-400 border-emerald-500/50"
                                          : item.status === "warning"
                                          ? "bg-amber-950/20 text-amber-400 border-amber-900/50"
                                          : "bg-red-950/20 text-red-400 border-red-900/50"
                                      }`}
                                    >
                                      {item.status === "pass" ? "LULUS" : item.status === "warning" ? "DITINJAU" : "GAGAL"}
                                    </span>
                                  </td>
                                  <td className="p-3 text-zinc-300 font-mono">{item.value}</td>
                                  <td className="p-3 text-zinc-400">{item.required}</td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>
          );
        })()}
      </div>
    </div>
  );
}

