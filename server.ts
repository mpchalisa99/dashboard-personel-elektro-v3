import express from "express";
import path from "path";
import * as XLSX from "xlsx";
import { GoogleGenAI } from "@google/genai";
import { mockPersonnelData, Personnel } from "./src/mockData.js";
import { calculateRequiredMDP } from "./src/utils/criteriaChecker.js";
import dotenv from "dotenv";

dotenv.config();

const app = express();
const PORT = 3000;

app.use(express.json());

// Initialize Gemini SDK
const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY || "",
  httpOptions: {
    headers: {
      "User-Agent": "aistudio-build",
    },
  },
});

// In-memory data store cache
let personnelCache: any[] = [];
let lastFetchedTime: number = 0;

function parseExcelDate(serial: any): string {
  if (typeof serial === "number") {
    try {
      const date = new Date(Math.round((serial - 25569) * 86400 * 1000));
      return date.toISOString().split("T")[0];
    } catch {
      return "";
    }
  }
  return String(serial || "").trim();
}

async function loadPersonnelData(forceRefresh = false) {
  // Return cached data if available and fresh (1 hour)
  if (personnelCache.length > 0 && !forceRefresh && (Date.now() - lastFetchedTime < 3600 * 1000)) {
    return personnelCache;
  }

  const fileIds = [
    "1R4mhla2tVYbMbYVnS_SX7TX1CfhAJf5C", // Perwira Google Sheet
    "1o62zMsof5eu2STYvmHxlWl_097k0RdwI"  // New MASTER BATA (Bintara & Tamtama) Google Sheet
  ];

  const parsedRecords: any[] = [];

  for (const fileId of fileIds) {
    let url = `https://docs.google.com/spreadsheets/d/${fileId}/export?format=xlsx`;
    try {
      let response = await fetch(url);
      if (!response.ok) {
        console.warn(`Direct sheets export returned status ${response.status}. Trying Google Drive download fallback...`);
        url = `https://docs.google.com/uc?id=${fileId}&export=download`;
        response = await fetch(url);
      }
      if (!response.ok) {
        throw new Error(`Google Drive returned status: ${response.status}`);
      }
      const buffer = await response.arrayBuffer();
      const workbook = XLSX.read(new Uint8Array(buffer), { type: "array" });
      const firstSheetName = workbook.SheetNames[0];
      const worksheet = workbook.Sheets[firstSheetName];
      const jsonData: any[] = XLSX.utils.sheet_to_json(worksheet);

      for (const row of jsonData) {
        // Standardize column names to uppercase & strip whitespace
        const cleanRow: any = {};
        for (const key of Object.keys(row)) {
          const cleanKey = key.toUpperCase().trim();
          let value = row[key];
          if (typeof value === "string") {
            value = value.trim();
          }
          cleanRow[cleanKey] = value;
        }

        // Skip spreadsheet instructions, placeholder or headers
        const nrpStr = String(cleanRow.NRP || cleanRow["N R P"] || "").trim();
        const namaStr = String(cleanRow.NAMA || "").trim();
        if (!nrpStr || nrpStr === "5" || nrpStr === "6" || nrpStr === "6 ANGKA" || nrpStr.includes("NRP") || nrpStr === "1") {
          continue; // skip explanation / header rows
        }
        if (!namaStr || namaStr === "2" || namaStr === "3" || namaStr === "NAMA" || namaStr.match(/^\d+$/)) {
          continue; // skip explanation / header rows
        }

        parsedRecords.push(cleanRow);
      }
    } catch (error) {
      console.warn(`Gagal memuat data dari file Google Drive ${fileId}:`, error);
    }
  }

  // Merge & de-duplicate based on NRP
  let finalDataset: any[] = [];
  if (parsedRecords.length > 0) {
    const uniqueMap = new Map();
    for (const record of parsedRecords) {
      const nrp = String(record.NRP || record["N R P"] || "").trim();
      if (nrp) {
        uniqueMap.set(nrp, record);
      }
    }
    finalDataset = Array.from(uniqueMap.values());
  } else {
    // If google drive fetch yielded no data, use the high-quality local fallback data
    console.log("Using high-quality mock personnel dataset fallback...");
    finalDataset = [...mockPersonnelData];
  }

  // Post-process rows to enrich with Date objects and calculation metrics
  const processedData = finalDataset.map((row: any) => {
    // Standardize variables with comprehensive spreadsheet fallback mappings
    const nrp = String(row.NRP || row["N R P"] || "").trim();
    const nama = String(row.NAMA || "").trim();
    
    let pangkat = String(row.PANGKAT || row.PKT || "").trim();
    // Remove TNI or Special Corps suffixes (e.g. "Marsma TNI", "Letkol Lek" -> "Marsma", "Letkol")
    pangkat = pangkat.replace(/\s+TNI.*$/i, "").replace(/\s+Lek.*$/i, "").trim();

    let subKorps = String(row.SUB_KORPS || row.KEJURUAN || row.JUR || "").trim();
    const subLower = subKorps.toLowerCase();
    if (subLower.includes("rad")) {
      subKorps = "Radar";
    } else if (subLower.includes("kom") || subLower.includes("monrad") || subLower.includes("telekom") || subLower.includes("komunikasi")) {
      subKorps = "Komunikasi";
    } else if (subLower.includes("avi") || subLower.includes("avionik")) {
      subKorps = "Avionik";
    } else {
      subKorps = "Radar"; // fallback default
    }

    // Determine Status Dinas dynamically based on JABATAN / SATUAN keywords
    const jabatanRaw = String(row.JABATAN || row.JAB || row.JAB_TERAKHIR || row.JABATAN_TERAKHIR || row.JAB_SEKARANG || "").trim();
    const jabatan = jabatanRaw.toLowerCase();
    const satuan = String(row.SATUAN || "").toLowerCase();
    let statusDinas = String(row.STATUS_DINAS || "").trim();
    if (!statusDinas) {
      if (jabatan.includes("luar struktural") || jabatan.includes("mabes tni") || satuan.includes("mabes tni") || jabatan.includes("kemhan") || satuan.includes("kemhan")) {
        statusDinas = "Luar Struktural";
      } else if (jabatan.includes("siswa") || jabatan.includes("dik") || jabatan.includes("pendidikan") || satuan.includes("sekolah")) {
        statusDinas = "Pendidikan";
      } else {
        statusDinas = "Struktural";
      }
    }

    let sumberPa = String(row.SUMBER_PA || row.ASLMSK || row.LLS || "").trim();
    if (sumberPa.toUpperCase().includes("AAU")) {
      sumberPa = "AAU";
    } else if (sumberPa.toUpperCase().includes("PK")) {
      sumberPa = "Pa PK";
    } else if (sumberPa.toUpperCase().includes("TUKPA")) {
      sumberPa = "Tukpa";
    }

    let rawThn = row.THN || row.TAHUN_LULUS || row.MSK || 0;
    let tahunLulus = parseInt(rawThn) || 0;
    if (tahunLulus > 0 && tahunLulus < 100) {
      tahunLulus = tahunLulus < 30 ? 2000 + tahunLulus : 1900 + tahunLulus;
    }

    const dikbangFields = [
      row.DIKBANG,
      row.DIKMILTI,
      row.DIKBANGUM,
      row.__EMPTY,
      row.__EMPTY_1,
      row.__EMPTY_2,
      row.TRAINING,
      row["KURSUS / DIKLAT"]
    ];
    const dikbang = dikbangFields.filter(Boolean).map(v => String(v).trim()).join(" / ");

    let pendidikan = String(row.PENDIDIKAN || row.DIKUMTI || "").trim();
    const eduUpper = pendidikan.toUpperCase();
    if (eduUpper.includes("S-2") || eduUpper.includes("S2")) pendidikan = "S2";
    else if (eduUpper.includes("S-1") || eduUpper.includes("S1")) pendidikan = "S1";
    else if (eduUpper.includes("S-3") || eduUpper.includes("S3")) pendidikan = "S3";
    else if (eduUpper.includes("D-3") || eduUpper.includes("D3")) pendidikan = "D3";
    else if (eduUpper.includes("SMA") || eduUpper.includes("SMK") || eduUpper.includes("SLTA")) pendidikan = "SMA";

    let tglLahir = parseExcelDate(row["TGL LAHIR"] || row.TGL_LAHIR || row.TGLLAHIR || "");
    let tmtPangkat = parseExcelDate(row["TMT PKT"] || row.TMT_PANGKAT || row.TMTPKT || "");

    // Standardize TGL_LAHIR and TMT_PANGKAT formats if string but formatted differently (e.g., DD-MM-YYYY or DD/MM/YYYY)
    const parseFormattedDate = (str: string) => {
      if (!str) return null;
      const s = String(str).trim();
      if (s.includes("-")) {
        const parts = s.split("-");
        if (parts[0].length === 4) return s; // already YYYY-MM-DD
        if (parts.length >= 3 && parts[2].length === 4) return `${parts[2]}-${parts[1]}-${parts[0]}`; // DD-MM-YYYY
      }
      if (s.includes("/")) {
        const parts = s.split("/");
        if (parts.length >= 3 && parts[2].length === 4) return `${parts[2]}-${parts[1]}-${parts[0]}`; // DD/MM/YYYY
      }
      const parsed = Date.parse(s);
      if (!isNaN(parsed)) {
        const date = new Date(parsed);
        return date.toISOString().split("T")[0];
      }
      return s;
    };

    const cleanTglLahir = parseFormattedDate(tglLahir) || tglLahir;
    const cleanTmtPangkat = parseFormattedDate(tmtPangkat) || tmtPangkat;

    // Calculate pension date (58 years old for Perwira, 53 years old for Bintara & Tamtama)
    const isOfficer = ["letda", "lettu", "kapten", "mayor", "letkol", "kolonel", "marsma", "marsda", "marsdya", "marsekal"].some(r => pangkat.toLowerCase().includes(r));
    const retirementAge = isOfficer ? 58 : 53;

    let tglPensiun = "";
    if (cleanTglLahir) {
      const birthDate = new Date(cleanTglLahir);
      if (!isNaN(birthDate.getTime())) {
        const pensionDate = new Date(birthDate);
        pensionDate.setFullYear(birthDate.getFullYear() + retirementAge);
        tglPensiun = pensionDate.toISOString().split("T")[0];
      }
    }

    // Calculate UKP Promotion Eligibility Date
    let tmtBaruEligible = "";
    let mdpDibutuhkan = 99;
    if (cleanTmtPangkat) {
      mdpDibutuhkan = calculateRequiredMDP(pangkat, sumberPa, tahunLulus, dikbang);
      
      if (isOfficer) {
        // For Perwira, eligibility is based on cumulative MDP since graduation (tahunLulus)
        const eligibleYear = tahunLulus + Math.floor(mdpDibutuhkan);
        const fraction = mdpDibutuhkan % 1;
        const baseMonth = 9; // October (0-indexed is 9)
        const eligibleDate = new Date(eligibleYear, baseMonth, 1);
        if (fraction > 0) {
          eligibleDate.setMonth(baseMonth + Math.round(fraction * 12));
        }
        tmtBaruEligible = eligibleDate.toISOString().split("T")[0];
      } else {
        // For Bintara & Tamtama, eligibility is based on MDDP since current rank TMT
        const tmtDate = new Date(cleanTmtPangkat);
        if (!isNaN(tmtDate.getTime())) {
          const yearsToAdd = Math.floor(mdpDibutuhkan);
          const monthsToAdd = Math.round((mdpDibutuhkan % 1) * 12);

          const eligibleDate = new Date(tmtDate);
          eligibleDate.setFullYear(tmtDate.getFullYear() + yearsToAdd);
          eligibleDate.setMonth(tmtDate.getMonth() + monthsToAdd);
          tmtBaruEligible = eligibleDate.toISOString().split("T")[0];
        }
      }
    }

    return {
      NRP: nrp,
      NAMA: nama,
      PANGKAT: pangkat,
      SUB_KORPS: subKorps,
      JABATAN: jabatanRaw || "-",
      STATUS_DINAS: statusDinas,
      TGL_LAHIR: cleanTglLahir,
      TMT_PANGKAT: cleanTmtPangkat,
      SUMBER_PA: sumberPa,
      TAHUN_LULUS: tahunLulus,
      DIKBANG: dikbang,
      PENDIDIKAN: pendidikan,
      TGL_PENSIUN: tglPensiun,
      UKP_ELIGIBLE_DATE: tmtBaruEligible,
      MDP_DIBUTUHKAN: mdpDibutuhkan,
    };
  });

  personnelCache = processedData;
  lastFetchedTime = Date.now();
  return processedData;
}

// 1. GET /api/personel - Get enriched list of personnel
app.get("/api/personel", async (req, res) => {
  try {
    const forceRefresh = req.query.refresh === "true";
    const data = await loadPersonnelData(forceRefresh);
    res.json({ success: true, data });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// 2. POST /api/chat - Natural language interface powered by Gemini
app.post("/api/chat", async (req, res) => {
  try {
    const { message, chatHistory } = req.body;
    if (!message) {
      return res.status(400).json({ success: false, error: "Pesan tidak boleh kosong" });
    }

    // Load active personnel database to feed as context for Gemini
    const personnelList = await loadPersonnelData();

    // Prepare structured list for Gemini to save context space but stay precise
    const compressedList = personnelList.map(p => ({
      nrp: p.NRP,
      nama: p.NAMA,
      pangkat: p.PANGKAT,
      sub_korps: p.SUB_KORPS,
      jabatan: p.JABATAN,
      status: p.STATUS_DINAS,
      sumber: p.SUMBER_PA,
      lulus: p.TAHUN_LULUS,
      dikbang: p.DIKBANG,
      pendidikan: p.PENDIDIKAN,
      pensiun: p.TGL_PENSIUN,
      ukp_tgl: p.UKP_ELIGIBLE_DATE
    }));

    // Generate prompt with context
    const systemInstruction = `Anda adalah "Asisten Pintar Pembinaan Profesi Elektronika TNI AU", asisten virtual profesional militer yang ahli dalam menganalisis data personel Korps Elektronika TNI AU (Sub Korps Radar, Komunikasi, dan Avionik).

Gunakan database personel riil di bawah ini untuk menjawab setiap pertanyaan pengguna secara akurat, taktis, ramah, dan profesional militer (gunakan istilah formal Indonesia yang baku seperti "Siap", "Komando", dll. jika dirasa cocok untuk nuansa militer):

DATABASE PERSONEL ELEKTRONIKA AKTIF:
${JSON.stringify(compressedList)}

ATURAN UTAMA:
1. Jawab HANYA berdasarkan database di atas. Jangan mengarang data (no hallucination).
2. Jika pengguna menanyakan data yang tidak tercantum dalam database, jawab dengan hormat bahwa data tersebut tidak ditemukan dalam pangkalan data saat ini.
3. Bantu pengguna memfilter, menghitung, atau menganalisis data tersebut secara ramah (misalnya menghitung pensiun, UKP, sebaran pangkat, atau perbandingan sub-korps).
4. Berikan format jawaban yang rapi, seperti tabel markdown, bullet points, atau cetak tebal (bold) untuk istilah kunci.
5. Gunakan bahasa Indonesia yang baik, lugas, santun, dan profesional militer.`;

    const contents = [];
    if (chatHistory && Array.isArray(chatHistory)) {
      for (const turn of chatHistory) {
        contents.push({
          role: turn.role === "user" ? "user" : "model",
          parts: [{ text: turn.text }]
        });
      }
    }
    contents.push({
      role: "user",
      parts: [{ text: message }]
    });

    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents,
      config: {
        systemInstruction,
        temperature: 0.3, // low temperature for analytical accuracy
      }
    });

    res.json({ success: true, text: response.text });
  } catch (error: any) {
    console.error("Gemini API Error:", error);
    res.status(500).json({ success: false, error: "Terjadi kesalahan pada asisten AI: " + error.message });
  }
});

// Serve frontend with Vite in dev, static files in prod
async function startServer() {
  if (process.env.NODE_ENV !== "production") {
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server TNI AU Dashboard berjalan di http://localhost:${PORT}`);
  });
}

startServer();
