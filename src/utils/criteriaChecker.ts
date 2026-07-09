import { Personnel } from "../mockData";

// Helper: Calculate age from birthdate
export function calculateAge(birthDateStr: string | null | undefined): number {
  if (!birthDateStr) return 0;
  const birth = new Date(birthDateStr);
  if (isNaN(birth.getTime())) return 0;
  const today = new Date();
  let age = today.getFullYear() - birth.getFullYear();
  const m = today.getMonth() - birth.getMonth();
  if (m < 0 || (m === 0 && today.getDate() < birth.getDate())) {
    age--;
  }
  return age;
}

// Helper: Calculate Masa Dinas Dalam Pangkat (MDDP) in years from TMT_PANGKAT
export function calculateMDDP(tmtPangkatStr: string | null | undefined): number {
  if (!tmtPangkatStr) return 0;
  const tmt = new Date(tmtPangkatStr);
  if (isNaN(tmt.getTime())) return 0;
  const today = new Date();
  
  // Calculate difference in fractional years
  const diffTime = Math.abs(today.getTime() - tmt.getTime());
  const diffYears = diffTime / (1000 * 60 * 60 * 24 * 365.25);
  return parseFloat(diffYears.toFixed(2));
}

// Interface for Eligibility Result
export interface EligibilityReport {
  isEligible: boolean;
  criteriaName: string;
  checklist: {
    label: string;
    status: "pass" | "fail" | "warning";
    value: string;
    required: string;
  }[];
  details?: string;
}

// 1. SETUKPA Checker (Dik 4 Bulan)
export function checkSetukpaEligibility(person: Personnel, isPapua = false): EligibilityReport {
  const age = calculateAge(person.TGL_LAHIR);
  const mddp = calculateMDDP(person.TMT_PANGKAT);
  const p = person.PANGKAT.trim().toLowerCase();
  const dikbang = String(person.DIKBANG || "").toLowerCase();
  
  const checklist: EligibilityReport["checklist"] = [];
  let isEligible = true;

  // Check if already completed SETUKPA or higher
  const hasDoneSetukpa = dikbang.includes("setukpa") || ["letda", "lettu", "kapten", "mayor", "letkol", "kolonel", "marsma", "marsda", "marsdya"].some(r => p.includes(r));
  checklist.push({
    label: "Belum Pernah Melaksanakan Setukpa",
    status: !hasDoneSetukpa ? "pass" : "fail",
    value: person.DIKBANG || person.PANGKAT,
    required: "Belum pernah mengikuti pendidikan Setukpa"
  });
  if (hasDoneSetukpa) isEligible = false;

  // Rule 1: Must be Bintara (Sertu, Serka, Serma, Pelda, Peltu)
  const allowedRanks = ["sertu", "serka", "serma", "pelda", "peltu"];
  const isAllowedRank = allowedRanks.some(r => p.includes(r));
  checklist.push({
    label: "Pangkat Bintara (Sertu ke atas)",
    status: isAllowedRank ? "pass" : "fail",
    value: person.PANGKAT,
    required: "Sertu, Serka, Serma, Pelda, atau Peltu"
  });
  if (!isAllowedRank) isEligible = false;

  // Rule 2: Usia Maksimum
  // Lulusan Setukba (Max 49), Lulusan Semaba (Max 47)
  // We check if "setukba" is in dikbang/sumber_pa
  const isSetukbaGrad = String(person.DIKBANG || "").toLowerCase().includes("setukba") || 
                        String(person.SUMBER_PA || "").toLowerCase().includes("setukba");
  const maxAge = isSetukbaGrad ? 49 : 47;
  const isAgeValid = age <= maxAge && age > 0;
  checklist.push({
    label: `Usia Maksimum (${isSetukbaGrad ? "Lulusan Setukba" : "Lulusan Semaba"})`,
    status: isAgeValid ? "pass" : (age > 0 ? "fail" : "warning"),
    value: age > 0 ? `${age.toFixed(1)} Tahun` : "Data Tgl Lahir tidak valid",
    required: `Maks ${maxAge} Tahun`
  });
  if (!isAgeValid) isEligible = false;

  // Rule 3: Masa Dinas Dalam Pangkat (MDDP) for Sertu, Serka, etc.
  // If rank is higher than Sertu (Serka, Serma, Pelda, Peltu), they already passed the Sertu minimum requirement.
  if (isAllowedRank) {
    if (p.includes("sertu")) {
      // Need to classify based on education & status
      const edu = String(person.PENDIDIKAN || "").toUpperCase();
      const dikbang = String(person.DIKBANG || "").toLowerCase();
      const isSemaba = !isSetukbaGrad; // Default fallback

      let requiredMddp = 4.0; // Default fallback for Non ISD/Non Specified
      let categoryText = "Bintara Non-Spesifik";

      if (edu.includes("S1") || edu.includes("S2") || edu.includes("S3")) {
        // S1 / D4 Biaya Dinas
        if (person.STATUS_DINAS.toLowerCase().includes("dinas") || person.JABATAN.toLowerCase().includes("dinas")) {
          requiredMddp = isPapua ? 0 : 0.5; // 6 Bln
          categoryText = "S1/D4 Biaya Dinas";
        } else {
          // S1 Biaya Sendiri
          requiredMddp = isPapua ? 0.5 : 1.0;
          categoryText = "S1 Biaya Sendiri";
        }
      } else if (edu.includes("D3")) {
        if (person.STATUS_DINAS.toLowerCase().includes("dinas") || person.JABATAN.toLowerCase().includes("dinas")) {
          requiredMddp = isPapua ? 1.0 : 1.5;
          categoryText = "D3 Biaya Dinas";
        } else {
          requiredMddp = isPapua ? 2.0 : 2.5;
          categoryText = "D3 Biaya Sendiri";
        }
      } else if (dikbang.includes("itc") || dikbang.includes("sekolah mekanik")) {
        requiredMddp = isPapua ? 1.0 : 1.5;
        categoryText = "ITC (Tanpa D2)";
      } else if (dikbang.includes("sbitl")) {
        requiredMddp = isPapua ? 1.5 : 2.0;
        categoryText = "SBITL";
      } else if (dikbang.includes("isd") || dikbang.includes("sbit")) {
        requiredMddp = isPapua ? 2.5 : 3.0;
        categoryText = "ISD/SBIT";
      } else if (isSetukbaGrad) {
        requiredMddp = isPapua ? 4.5 : 5.0;
        categoryText = "Setukba Tanpa D2";
      } else {
        requiredMddp = isPapua ? 3.5 : 4.0;
        categoryText = "Bintara Non-ISD (Semaba)";
      }

      const isMddpValid = mddp >= requiredMddp;
      checklist.push({
        label: `Masa Dinas Sertu (${categoryText} - ${isPapua ? "Papua/Perbatasan" : "Reguler"})`,
        status: isMddpValid ? "pass" : "fail",
        value: `${mddp} Tahun`,
        required: `Min ${requiredMddp} Tahun`
      });
      if (!isMddpValid) isEligible = false;
    } else {
      // Serka, Serma, Pelda, Peltu are automatically eligible for MDDP check for Setukpa
      checklist.push({
        label: "Kualifikasi Pangkat untuk Setukpa",
        status: "pass",
        value: `${person.PANGKAT} (Telah melewati Sertu)`,
        required: "Melewati Pangkat Sertu"
      });
    }
  }

  return {
    isEligible,
    criteriaName: `SETUKPA (DIK 4 BULAN) - ${isPapua ? "WILAYAH PAPUA/PERBATASAN" : "REGULER"}`,
    checklist,
    details: isEligible 
      ? "Memenuhi semua syarat administratif & masa dinas untuk mendaftar seleksi Setukpa."
      : "Belum memenuhi kriteria administratif untuk seleksi Setukpa."
  };
}

// 2. UKP (Usul Kenaikan Pangkat) Bintara & Tamtama Checker
export function checkUKPBataEligibility(person: Personnel): EligibilityReport {
  const mddp = calculateMDDP(person.TMT_PANGKAT);
  const p = person.PANGKAT.trim().toLowerCase();
  const edu = String(person.PENDIDIKAN || "").toUpperCase();
  const dikbang = String(person.DIKBANG || "").toLowerCase();

  const checklist: EligibilityReport["checklist"] = [];
  let isEligible = true;
  let requiredMddp = 4.0;
  let targetRank = "";

  const isBantama = ["peltu", "pelda", "serma", "serka", "sertu", "serda", "kopka", "koptu", "kopda", "praka", "pratu", "prada"].some(r => p.includes(r));

  if (!isBantama) {
    return {
      isEligible: false,
      criteriaName: "UKP BINTARA & TAMTAMA",
      checklist: [{
        label: "Pangkat Golongan Bintara/Tamtama",
        status: "fail",
        value: person.PANGKAT,
        required: "Bintara atau Tamtama"
      }],
      details: "Hanya berlaku untuk golongan Bintara dan Tamtama."
    };
  }

  // PELTU - LETDA
  if (p === "peltu") {
    requiredMddp = 5;
    targetRank = "Letda (UKP)";
  }
  // PELDA - PELTU
  else if (p === "pelda") {
    requiredMddp = 4;
    targetRank = "Peltu";
  }
  // SERMA - PELDA
  else if (p === "serma") {
    requiredMddp = 5;
    targetRank = "Pelda";
  }
  // SERKA - SERMA
  else if (p === "serka") {
    targetRank = "Serma";
    if (dikbang.includes("itc") || edu.includes("D3") || dikbang.includes("d3")) {
      requiredMddp = 4;
    } else if (edu.includes("D2") || dikbang.includes("d2")) {
      requiredMddp = 5;
    } else if (dikbang.includes("setukba")) {
      requiredMddp = 6;
    } else {
      requiredMddp = 7; // Non D-2
    }
  }
  // SERTU - SERKA
  else if (p === "sertu") {
    requiredMddp = 5;
    targetRank = "Serka";
  }
  // SERDA - SERTU
  else if (p === "serda") {
    targetRank = "Sertu";
    if (dikbang.includes("isd") || dikbang.includes("sbit")) {
      requiredMddp = 4;
    } else {
      requiredMddp = 5; // Non ISD
    }
  }
  // KOPKA - SERDA
  else if (p === "kopka") {
    requiredMddp = 5;
    targetRank = "Serda (UKP)";
  }
  // KOPTU - KOPKA
  else if (p === "koptu") {
    targetRank = "Kopka";
    if (edu.includes("D1") || edu.includes("D-1") || dikbang.includes("d1")) {
      requiredMddp = 5;
    } else {
      requiredMddp = 6;
    }
  }
  // KOPDA - KOPTU
  else if (p === "kopda") {
    targetRank = "Koptu";
    if (edu.includes("D1") || edu.includes("D-1") || dikbang.includes("d1")) {
      requiredMddp = 5;
    } else {
      requiredMddp = 8;
    }
  }
  // PRAKA - KOPDA
  else if (p === "praka") {
    targetRank = "Kopda";
    if (edu.includes("D1") || edu.includes("D-1") || dikbang.includes("d1")) {
      requiredMddp = 4;
    } else {
      requiredMddp = 5;
    }
  }
  // PRATU - PRAKA
  else if (p === "pratu") {
    requiredMddp = 4;
    targetRank = "Praka";
  }
  // PRADA - PRATU
  else if (p === "prada") {
    requiredMddp = 3;
    targetRank = "Pratu";
  }

  const isMddpValid = mddp >= requiredMddp;
  checklist.push({
    label: `Masa Dinas Dalam Pangkat (MDDP) untuk kenaikan ke ${targetRank}`,
    status: isMddpValid ? "pass" : "fail",
    value: `${mddp} Tahun`,
    required: `Min ${requiredMddp} Tahun`
  });
  if (!isMddpValid) isEligible = false;

  return {
    isEligible,
    criteriaName: `UKP BINTARA/TAMTAMA: ${person.PANGKAT.toUpperCase()} ➔ ${targetRank.toUpperCase()}`,
    checklist,
    details: isEligible
      ? `Memenuhi syarat masa dinas minimal (${requiredMddp} Th) untuk usulan kenaikan pangkat ke ${targetRank}.`
      : `Belum memenuhi syarat masa dinas minimal (${requiredMddp} Th, kurang ${(requiredMddp - mddp).toFixed(2)} Th) untuk usulan kenaikan pangkat ke ${targetRank}.`
  };
}

// 3. SUSBAMENJURLEK (D2) Checker
export function checkSusbamenjurlekEligibility(person: Personnel): EligibilityReport {
  const age = calculateAge(person.TGL_LAHIR);
  const p = person.PANGKAT.trim().toLowerCase();
  const dikbang = String(person.DIKBANG || "").toLowerCase();

  const checklist: EligibilityReport["checklist"] = [];
  let isEligible = true;

  // Check if already completed SUSBAMENJURLEK or higher (like Setukpa/Perwira)
  const hasDoneSusbamen = dikbang.includes("susbamen") || dikbang.includes("setukpa") || ["letda", "lettu", "kapten", "mayor", "letkol", "kolonel", "marsma", "marsda", "marsdya"].some(r => p.includes(r));
  checklist.push({
    label: "Belum Pernah Melaksanakan Susbamenjurlek",
    status: !hasDoneSusbamen ? "pass" : "fail",
    value: person.DIKBANG || person.PANGKAT,
    required: "Belum pernah mengikuti pendidikan Susbamen"
  });
  if (hasDoneSusbamen) isEligible = false;

  // Rule 1: Pangkat minimal Sertu (Sertu, Serka, Serma, Pelda, Peltu)
  const allowedRanks = ["sertu", "serka", "serma", "pelda", "peltu"];
  const isAllowedRank = allowedRanks.some(r => p.includes(r));
  checklist.push({
    label: "Pangkat minimal Sertu",
    status: isAllowedRank ? "pass" : "fail",
    value: person.PANGKAT,
    required: "Sertu, Serka, Serma, Pelda, atau Peltu"
  });
  if (!isAllowedRank) isEligible = false;

  // Rule 2: Lulusan Sejurba/SBIT
  const isSejurbaGrad = dikbang.includes("sejurba") || dikbang.includes("sbit") || dikbang.includes("ba");
  checklist.push({
    label: "Lulusan Sejurba/SBIT",
    status: isSejurbaGrad ? "pass" : "warning",
    value: person.DIKBANG || "Tidak terdata",
    required: "Lulusan Sejurba / SBIT (Ditinjau)"
  });

  // Rule 3: Usia maksimal 38 tahun
  const isAgeValid = age <= 38 && age > 0;
  checklist.push({
    label: "Usia Maksimal Pendidikan",
    status: isAgeValid ? "pass" : (age > 0 ? "fail" : "warning"),
    value: age > 0 ? `${age.toFixed(1)} Tahun` : "Data Tgl Lahir tidak valid",
    required: "Maks 38 Tahun"
  });
  if (!isAgeValid) isEligible = false;

  return {
    isEligible,
    criteriaName: "SUSBAMENJURLEK (D2 - GOLONGAN BINTARA)",
    checklist,
    details: isEligible
      ? "Memenuhi semua kriteria untuk mengikuti pendidikan Susbamenjurlek (D2) khusus Golongan Bintara."
      : "Belum memenuhi kriteria administratif untuk pendidikan Susbamenjurlek (D2) Golongan Bintara."
  };
}

// 4. SUSJURLATA (D1) Checker
export function checkSusjurlataEligibility(person: Personnel): EligibilityReport {
  const age = calculateAge(person.TGL_LAHIR);
  const p = person.PANGKAT.trim().toLowerCase();
  const mddp = calculateMDDP(person.TMT_PANGKAT);
  const dikbang = String(person.DIKBANG || "").toLowerCase();

  const checklist: EligibilityReport["checklist"] = [];
  let isEligible = true;

  // Check if already completed SUSJURLATA or higher (Bintara/Perwira)
  const hasDoneSusjurlata = dikbang.includes("susjurlata") || dikbang.includes("susjurlat") || dikbang.includes("susbamen") || dikbang.includes("setukba") || dikbang.includes("setukpa") || ["sertu", "serka", "serma", "pelda", "peltu", "letda", "lettu", "kapten", "mayor", "letkol", "kolonel", "marsma", "marsda", "marsdya"].some(r => p.includes(r));
  checklist.push({
    label: "Belum Pernah Melaksanakan Susjurlata",
    status: !hasDoneSusjurlata ? "pass" : "fail",
    value: person.DIKBANG || person.PANGKAT,
    required: "Belum pernah mengikuti pendidikan Susjurlata"
  });
  if (hasDoneSusjurlata) isEligible = false;

  // Rule 1: Golongan Tamtama & Pangkat minimal Pratu (MDDP 2 Th)
  let isPangkatValid = false;
  let currentRankStatus = "";
  
  // Tamtama ranks: prada, pratu, praka, kopda, koptu, kopka
  const isTamtama = ["prada", "pratu", "praka", "kopda", "koptu", "kopka"].some(r => p.includes(r));
  
  if (!isTamtama) {
    isPangkatValid = false;
    currentRankStatus = `${person.PANGKAT} (Bukan Golongan Tamtama)`;
  } else if (p === "pratu") {
    if (mddp >= 2.0) {
      isPangkatValid = true;
      currentRankStatus = "Pratu (MDDP " + mddp + " Th)";
    } else {
      currentRankStatus = "Pratu (MDDP " + mddp + " Th < 2 Th)";
    }
  } else {
    const betterTamtamaRanks = ["praka", "kopda", "koptu", "kopka"];
    isPangkatValid = betterTamtamaRanks.some(r => p.includes(r));
    currentRankStatus = person.PANGKAT;
  }

  checklist.push({
    label: "Golongan Tamtama & Pangkat minimal Pratu (MDDP 2 Th)",
    status: isPangkatValid ? "pass" : "fail",
    value: currentRankStatus,
    required: "Tamtama (Pratu MDDP >= 2 Th, Praka, Kopda, Koptu, Kopka)"
  });
  if (!isPangkatValid) isEligible = false;

  // Rule 2: Lulusan Sejursarta
  const isSejursartaGrad = dikbang.includes("sejursarta") || dikbang.includes("sarta") || dikbang.includes("tam");
  checklist.push({
    label: "Lulusan Sejursarta",
    status: isSejursartaGrad ? "pass" : "warning",
    value: person.DIKBANG || "Tidak terdata",
    required: "Lulusan Sejursarta"
  });

  // Rule 3: Usia maksimal 38 tahun
  const isAgeValid = age <= 38 && age > 0;
  checklist.push({
    label: "Usia Maksimal Pendidikan",
    status: isAgeValid ? "pass" : (age > 0 ? "fail" : "warning"),
    value: age > 0 ? `${age.toFixed(1)} Tahun` : "Data Tgl Lahir tidak valid",
    required: "Maks 38 Tahun"
  });
  if (!isAgeValid) isEligible = false;

  return {
    isEligible,
    criteriaName: "SUSJURLATA (D1 - GOLONGAN TAMTAMA)",
    checklist,
    details: isEligible
      ? "Memenuhi syarat administratif untuk mengikuti pendidikan Susjurlata (D1) khusus Golongan Tamtama."
      : "Belum memenuhi kriteria administratif untuk pendidikan Susjurlata (D1) Golongan Tamtama."
  };
}

// 5. SETUKBA (DIK 2 BLN) Checker
export function checkSetukbaEligibility(person: Personnel, isPapua = false): EligibilityReport {
  const age = calculateAge(person.TGL_LAHIR);
  const p = person.PANGKAT.trim().toLowerCase();
  const mddp = calculateMDDP(person.TMT_PANGKAT);
  const edu = String(person.PENDIDIKAN || "").toUpperCase();
  const dikbang = String(person.DIKBANG || "").toLowerCase();

  const checklist: EligibilityReport["checklist"] = [];
  let isEligible = true;

  // Check if already completed SETUKBA or higher (Bintara/Perwira)
  const hasDoneSetukba = dikbang.includes("setukba") || dikbang.includes("setukpa") || ["sertu", "serka", "serma", "pelda", "peltu", "letda", "lettu", "kapten", "mayor", "letkol", "kolonel", "marsma", "marsda", "marsdya"].some(r => p.includes(r));
  checklist.push({
    label: "Belum Pernah Melaksanakan Setukba",
    status: !hasDoneSetukba ? "pass" : "fail",
    value: person.DIKBANG || person.PANGKAT,
    required: "Belum pernah mengikuti pendidikan Setukba"
  });
  if (hasDoneSetukba) isEligible = false;

  // Rule 1: Pangkat Praka atau Kopda
  const allowedRanks = ["praka", "kopda"];
  const isAllowedRank = allowedRanks.some(r => p.includes(r));
  checklist.push({
    label: "Pangkat Praka atau Kopda",
    status: isAllowedRank ? "pass" : "fail",
    value: person.PANGKAT,
    required: "Praka atau Kopda"
  });
  if (!isAllowedRank) isEligible = false;

  // Rule 2: Usia Maksimum 45 tahun 0 Bulan
  const isAgeValid = age <= 45 && age > 0;
  checklist.push({
    label: "Usia Maksimal Saat Pembukaan Dik",
    status: isAgeValid ? "pass" : (age > 0 ? "fail" : "warning"),
    value: age > 0 ? `${age.toFixed(1)} Tahun` : "Data Tgl Lahir tidak valid",
    required: "Maks 45 Tahun 0 Bulan"
  });
  if (!isAgeValid) isEligible = false;

  // Rule 3: Masa Dinas Praka / Kopda
  if (isAllowedRank) {
    let requiredMddp = 0;
    let catText = "";

    if (p.includes("praka")) {
      if (isPapua) {
        if (edu.includes("SLTP") || edu.includes("SMP")) {
          requiredMddp = 3.0;
          catText = "Praka SLTP & D1 (Papua)";
        } else {
          requiredMddp = 0;
          catText = "Praka SLTA & D1 (Papua)";
        }
      } else {
        if (edu.includes("S1") || edu.includes("D3") || edu.includes("D4")) {
          requiredMddp = 0;
          catText = "Praka S1/D3/D4";
        } else {
          requiredMddp = 1.0;
          catText = "Praka SLTA & D1 (Reguler)";
        }
      }
    } else if (p.includes("kopda")) {
      requiredMddp = 0; // Kopda is 0 Th across SLTP / SLTA
      catText = "Kopda " + edu;
    }

    const isMddpValid = mddp >= requiredMddp;
    checklist.push({
      label: `Masa Dinas Pangkat (${catText})`,
      status: isMddpValid ? "pass" : "fail",
      value: `${mddp} Tahun`,
      required: `Min ${requiredMddp} Tahun`
    });
    if (!isMddpValid) isEligible = false;
  }

  return {
    isEligible,
    criteriaName: `SETUKBA (DIK 2 BLN) - ${isPapua ? "WILAYAH PAPUA/PERBATASAN" : "REGULER"}`,
    checklist,
    details: isEligible
      ? "Memenuhi syarat administratif untuk mendaftar seleksi Setukba (DIK 2 BLN)."
      : "Belum memenuhi kriteria administratif untuk seleksi Setukba."
  };
}

// 6. DIKBANGUM Checker
export interface DikbangumReport {
  LEMHANNAS: EligibilityReport;
  SESKOTNI: EligibilityReport;
  SESKOAU: EligibilityReport;
  SESAU: EligibilityReport;
  SEKKAU: EligibilityReport;
  SUSPAJEMEN: EligibilityReport;
}

export function checkDikbangumEligibility(person: Personnel): DikbangumReport {
  const age = calculateAge(person.TGL_LAHIR);
  const mddp = calculateMDDP(person.TMT_PANGKAT);
  const p = person.PANGKAT.trim().toLowerCase();
  const dikbang = String(person.DIKBANG || "").toLowerCase();

  // Retirement Age
  const isOfficer = ["letda", "lettu", "kapten", "mayor", "letkol", "kolonel", "marsma", "marsda", "marsdya"].some(r => p.includes(r));
  const retirementAge = isOfficer ? 58 : 53;
  const yearsToRetire = retirementAge - age;

  // LEMHANNAS
  const hasDoneLemhannas = dikbang.includes("lemhannas") || dikbang.includes("lemhanas");
  const lemhannasChecklist: EligibilityReport["checklist"] = [
    {
      label: "Belum Pernah Lemhannas",
      status: !hasDoneLemhannas ? "pass" : "fail",
      value: person.DIKBANG || "Belum Terdata",
      required: "Belum pernah mengikuti pendidikan Lemhannas"
    },
    {
      label: "Strata Perwira Menengah/Pati",
      status: ["kolonel", "marsma", "marsda", "marsdya"].some(r => p.includes(r)) ? "pass" : "fail",
      value: person.PANGKAT,
      required: "Kolonel atau Perwira Tinggi"
    },
    {
      label: "Masa Dinas Sebelum Pensiun",
      status: yearsToRetire >= 5.0 ? "pass" : "fail",
      value: `${yearsToRetire.toFixed(1)} Tahun`,
      required: "Min 5 Tahun sebelum pensiun"
    }
  ];
  const isLemhannasEligible = lemhannasChecklist.every(c => c.status === "pass");

  // SESKO TNI
  const hasDoneSeskotni = dikbang.includes("sesko tni") || dikbang.includes("seskotni") || hasDoneLemhannas;
  const seskotniChecklist: EligibilityReport["checklist"] = [
    {
      label: "Belum Pernah Sesko TNI",
      status: !hasDoneSeskotni ? "pass" : "fail",
      value: person.DIKBANG || "Belum Terdata",
      required: "Belum pernah mengikuti pendidikan Sesko TNI"
    },
    {
      label: "Pangkat Kolonel",
      status: p === "kolonel" ? "pass" : "fail",
      value: person.PANGKAT,
      required: "Kolonel"
    },
    {
      label: "Usia Maksimum",
      status: age <= 49 && age > 0 ? "pass" : "fail",
      value: `${age.toFixed(1)} Tahun`,
      required: "Maks 49 Tahun"
    },
    {
      label: "Lulusan Sesko Angkatan",
      status: dikbang.includes("seskoau") || dikbang.includes("sesko") ? "pass" : "warning",
      value: person.DIKBANG || "Tidak terdata",
      required: "Lulusan Sesko Angkatan Min 3 Th"
    }
  ];
  const isSeskotniEligible = seskotniChecklist.every(c => c.status === "pass");

  // SESKOAU
  const isMayorOrLetkol = p === "mayor" || p === "letkol";
  const hasDoneSeskoau = dikbang.includes("seskoau") || dikbang.includes("sesko au") || hasDoneSeskotni;
  const seskoauChecklist: EligibilityReport["checklist"] = [
    {
      label: "Belum Pernah Seskoau",
      status: !hasDoneSeskoau ? "pass" : "fail",
      value: person.DIKBANG || "Belum Terdata",
      required: "Belum pernah mengikuti pendidikan Seskoau"
    },
    {
      label: "Pangkat Mayor / Letkol",
      status: isMayorOrLetkol ? "pass" : "fail",
      value: person.PANGKAT,
      required: "Mayor atau Letkol"
    },
    {
      label: "Usia Maksimum",
      status: age <= 43 && age > 0 ? "pass" : (age <= 45 ? "warning" : "fail"), // 45 for Specialist Doctors
      value: `${age.toFixed(1)} Tahun`,
      required: "Maks 43 Tahun (Spesialis 45 Tahun)"
    },
    {
      label: "Lulusan Sekkau",
      status: dikbang.includes("sekkau") ? "pass" : "warning",
      value: person.DIKBANG || "Tidak terdata",
      required: "Lulusan Sekkau / Setingkat"
    }
  ];
  const isSeskoauEligible = seskoauChecklist.every(c => c.status === "pass" || c.status === "warning") && isMayorOrLetkol && age <= 43 && !hasDoneSeskoau;

  // SESAU
  const hasDoneSesau = dikbang.includes("sesau") || hasDoneSeskoau;
  const sesauChecklist: EligibilityReport["checklist"] = [
    {
      label: "Belum Pernah Sesau",
      status: !hasDoneSesau ? "pass" : "fail",
      value: person.DIKBANG || "Belum Terdata",
      required: "Belum pernah mengikuti pendidikan Sesau"
    },
    {
      label: "Pangkat Mayor / Letkol",
      status: isMayorOrLetkol ? "pass" : "fail",
      value: person.PANGKAT,
      required: "Mayor atau Letkol"
    },
    {
      label: "Usia Maksimum",
      status: age <= 49 && age > 0 ? "pass" : "fail",
      value: `${age.toFixed(1)} Tahun`,
      required: "Maks 49 Tahun"
    },
    {
      label: "Lulusan Sekkau / Setara",
      status: dikbang.includes("sekkau") ? "pass" : "warning",
      value: person.DIKBANG || "Tidak terdata",
      required: "Lulusan Sekkau"
    }
  ];
  const isSesauEligible = sesauChecklist.every(c => c.status === "pass" || c.status === "warning") && isMayorOrLetkol && age <= 49 && !hasDoneSesau;

  // SEKKAU
  const hasDoneSekkau = dikbang.includes("sekkau") || hasDoneSesau;
  const sekkauChecklist: EligibilityReport["checklist"] = [
    {
      label: "Belum Pernah Sekkau",
      status: !hasDoneSekkau ? "pass" : "fail",
      value: person.DIKBANG || "Belum Terdata",
      required: "Belum pernah mengikuti pendidikan Sekkau"
    },
    {
      label: "Pangkat Kapten",
      status: p === "kapten" ? "pass" : "fail",
      value: person.PANGKAT,
      required: "Kapten"
    },
    {
      label: "Masa Dinas Perwira (MDP)",
      status: mddp >= 0 ? "pass" : "fail", // Kapten usually has >= 5 years anyway
      value: `${mddp} Tahun pangkat Kapten`,
      required: "Min MDP 5 Tahun (MDDP Kapten Min 0 Th)"
    },
    {
      label: "Usia Maksimum",
      status: age <= 40 && age > 0 ? "pass" : (age <= 43 ? "warning" : "fail"), // 43 for Specialist Doctors
      value: `${age.toFixed(1)} Tahun`,
      required: "Maks 40 Tahun (Spesialis 43 Tahun)"
    },
    {
      label: "Lulusan Sesarcab",
      status: dikbang.includes("sesarcab") ? "pass" : "warning",
      value: person.DIKBANG || "Tidak terdata",
      required: "Lulusan Sesarcab / Setingkat"
    }
  ];
  const isSekkauEligible = sekkauChecklist.every(c => c.status === "pass" || c.status === "warning") && p === "kapten" && age <= 40 && !hasDoneSekkau;

  // SUSPAJEMEN
  const hasDoneSuspajemen = dikbang.includes("suspajemen") || hasDoneSekkau;
  const suspajemenChecklist: EligibilityReport["checklist"] = [
    {
      label: "Belum Pernah Suspajemen",
      status: !hasDoneSuspajemen ? "pass" : "fail",
      value: person.DIKBANG || "Belum Terdata",
      required: "Belum pernah mengikuti pendidikan Suspajemen"
    },
    {
      label: "Pangkat Kapten",
      status: p === "kapten" ? "pass" : "fail",
      value: person.PANGKAT,
      required: "Kapten (Diutamakan Mayor yg belum Sekkau)"
    },
    {
      label: "Usia Pendidikan",
      status: age >= 41 && age <= 57 ? "pass" : "fail",
      value: `${age.toFixed(1)} Tahun`,
      required: "Rentang 41 - 57 Tahun"
    },
    {
      label: "Kualifikasi Jabatan & Lulusan",
      status: dikbang.includes("setukpa") || dikbang.includes("sesarcab") ? "pass" : "warning",
      value: person.DIKBANG || "Tidak terdata",
      required: "Lulusan Setukpa / Sesarcab"
    }
  ];
  const isSuspajemenEligible = suspajemenChecklist.every(c => c.status === "pass" || c.status === "warning") && p === "kapten" && age >= 41 && age <= 57 && !hasDoneSuspajemen;

  return {
    LEMHANNAS: {
      isEligible: isLemhannasEligible,
      criteriaName: "LEMHANNAS",
      checklist: lemhannasChecklist,
      details: isLemhannasEligible ? "Memenuhi kriteria untuk Lembaga Ketahanan Nasional." : "Belum memenuhi kriteria."
    },
    SESKOTNI: {
      isEligible: isSeskotniEligible,
      criteriaName: "SESKO TNI",
      checklist: seskotniChecklist,
      details: isSeskotniEligible ? "Memenuhi kriteria untuk Sekolah Staf Komando TNI." : "Belum memenuhi kriteria."
    },
    SESKOAU: {
      isEligible: isSeskoauEligible,
      criteriaName: "SESKOAU",
      checklist: seskoauChecklist,
      details: isSeskoauEligible ? "Memenuhi kriteria untuk Sekolah Staf dan Komando AU." : "Belum memenuhi kriteria."
    },
    SESAU: {
      isEligible: isSesauEligible,
      criteriaName: "SESAU",
      checklist: sesauChecklist,
      details: isSesauEligible ? "Memenuhi kriteria untuk Sekolah Staf Angkatan Udara." : "Belum memenuhi kriteria."
    },
    SEKKAU: {
      isEligible: isSekkauEligible,
      criteriaName: "SEKKAU",
      checklist: sekkauChecklist,
      details: isSekkauEligible ? "Memenuhi kriteria untuk Sekolah Komando Kesatuan AU." : "Belum memenuhi kriteria."
    },
    SUSPAJEMEN: {
      isEligible: isSuspajemenEligible,
      criteriaName: "SUSPAJEMEN",
      checklist: suspajemenChecklist,
      details: isSuspajemenEligible ? "Memenuhi kriteria untuk Suspajemen." : "Belum memenuhi kriteria."
    }
  };
}

// Helper: Calculate required MDP according to SE/2/IV/2025
export function calculateRequiredMDP(pangkat: string, sumber: string, tahun: number, dikbang: string): number {
  const p = pangkat.trim().toLowerCase();
  const s = sumber.toUpperCase();
  const d = dikbang.toLowerCase();

  // Letda -> Lettu
  if (p === "letda") {
    if (tahun >= 2024) return 3;
    if (tahun === 2021) {
      if (s.includes("D-3") || s.includes("D3")) return 5;
      if (d.includes("gel ii") || d.includes("gelombang ii") || d.includes("gel. ii") || d.includes("gel2")) return 3.5;
      return 4;
    }
    if (tahun === 2022) {
      if (s.includes("D-3") || s.includes("D3")) return 4;
      return 3;
    }
    if (tahun === 2023) {
      if (s.includes("PROFESI")) return 2;
      if (s.includes("D-3") || s.includes("D3") || s.includes("PSDP")) return 4;
      return 3;
    }
    if (tahun < 2021) return 4; // Old requirement
    return 3; // Default
  }

  // Lettu -> Kapten
  if (p === "lettu") {
    if (tahun >= 2022) return 5;
    if (tahun === 2015) {
      if (s.includes("D-3") || s.includes("D3") || s.includes("PSDP")) return 10;
    }
    if (tahun === 2016) {
      if (s.includes("D-3") || s.includes("D3") || s.includes("PSDP")) return 10;
      return 9;
    }
    if (tahun === 2017) {
      if (s.includes("D-3") || s.includes("D3")) return 9;
      return 8;
    }
    if (tahun === 2018) {
      if (s.includes("D-3") || s.includes("D3") || s.includes("PSDP")) return 8;
      return 7;
    }
    if (tahun === 2019) {
      if (s.includes("D-3") || s.includes("D3")) return 7;
      return 6;
    }
    if (tahun === 2020) {
      if (s.includes("D-3") || s.includes("D3")) return 6;
      return 5;
    }
    if (tahun === 2021) {
      if (s.includes("PROFESI")) return 4;
      if (s.includes("D-3") || s.includes("D3")) return 6;
      return 5;
    }
    if (tahun < 2015) return 9; // Old requirement
    return 5;
  }

  // Kapten -> Mayor
  if (p === "kapten") {
    const hasSekkau = d.includes("sekkau") || d.includes("setingkat");
    const hasSuspajemen = d.includes("suspajemen") || d.includes("s-2 linier") || d.includes("s2");
    const hasSesarcab = d.includes("sesarcab");

    if (hasSekkau) {
      if (tahun >= 2020) return 8;
      if (tahun === 2012) {
        if (s.includes("D-3") || s.includes("D3")) return 14;
        return 13;
      }
      if (tahun === 2013) {
        if (s.includes("D-3") || s.includes("D3") || s.includes("PSDP")) return 13;
        return 12;
      }
      if (tahun === 2014) {
        if (s.includes("PROFESI")) return 11;
        if (s.includes("D-3") || s.includes("D3") || s.includes("PSDP")) return 13;
        return 12;
      }
      if (tahun === 2015) {
        if (s.includes("PROFESI")) return 10;
        if (s.includes("D-3") || s.includes("D3") || s.includes("PSDP")) return 12;
        return 11;
      }
      if (tahun === 2016) {
        if (s.includes("PROFESI")) return 9;
        if (s.includes("D-3") || s.includes("D3") || s.includes("PSDP")) return 11;
        return 10;
      }
      if (tahun === 2017) {
        if (s.includes("PROFESI")) return 8;
        if (s.includes("D-3") || s.includes("D3")) return 10;
        return 9;
      }
      if (tahun === 2018) {
        if (s.includes("PROFESI")) return 7;
        if (s.includes("D-3") || s.includes("D3")) return 9;
        if (s.includes("PSDP")) return 10;
        return 8;
      }
      if (tahun === 2019) {
        if (s.includes("PROFESI")) return 7;
        if (s.includes("D-3") || s.includes("D3")) return 9;
        return 8;
      }
      if (tahun < 2012) return 14; // Old requirement
      return 8;
    } else if (hasSuspajemen) {
      return 16;
    } else if (hasSesarcab) {
      return 18;
    }
    return 18;
  }

  // Mayor -> Letkol
  if (p === "mayor") {
    const hasSeskoau = d.includes("seskoau");
    const hasSesauOrS2 = d.includes("sesau") || d.includes("s-2 linier") || d.includes("s2");
    const hasSekkau = d.includes("sekkau");

    if (hasSeskoau) {
      if (tahun >= 2014) return 14;
      if (tahun === 2007) {
        if (s.includes("D-3") || s.includes("D3")) return 18;
        return 17.5;
      }
      if (tahun === 2008) {
        if (s.includes("AAU")) return 16.5;
        return 17;
      }
      if (tahun === 2009) {
        if (s.includes("AAU")) return 15.5;
        return 16;
      }
      if (tahun === 2010) {
        if (s.includes("D-3") || s.includes("D3")) return 15.5;
        return 15;
      }
      if (tahun === 2011) {
        if (s.includes("AAU") || s.includes("D-3") || s.includes("D3")) return 14.5;
        return 14;
      }
      if (tahun === 2012 || tahun === 2013) {
        if (s.includes("PROFESI")) return 13;
        if (s.includes("D-3") || s.includes("D3") || s.includes("PSDP")) return 15;
        return 14;
      }
      if (tahun < 2007) return 18; // Old requirement
      return 14;
    } else if (hasSesauOrS2) {
      return 21;
    } else if (hasSekkau) {
      return 23;
    }
    return 23;
  }

  // Letkol -> Kolonel
  if (p === "letkol") {
    const hasSeskoau = d.includes("seskoau");
    const hasSpesialis = d.includes("spesialis") || d.includes("kedokteran");
    const hasSesauOrS2 = d.includes("sesau") || d.includes("s-2 linier") || d.includes("s2");

    if (hasSeskoau) {
      if (tahun >= 2011) return 17;
      if (tahun === 2003) return 21.5;
      if (tahun === 2004) return 20.5;
      if (tahun === 2005) return 19.5;
      if (tahun === 2006) return 19;
      if (tahun === 2007) return 18.5;
      if (tahun === 2008) return 17.5;
      if (tahun === 2009 || tahun === 2010) return 17;
      if (tahun < 2003) return 22; // Old requirement
      return 17;
    } else if (hasSpesialis) {
      return 24;
    } else if (hasSesauOrS2) {
      if (tahun >= 2015) return 32;
      if (tahun === 2000) {
        if (s.includes("AAU") || s.includes("D-3") || s.includes("D3")) return 25;
      }
      if (tahun === 2001) {
        if (s.includes("D-3") || s.includes("D3")) return 26;
        return 25;
      }
      if (tahun === 2002) {
        if (s.includes("D-3") || s.includes("D3")) return 27;
        return 26;
      }
      if (tahun === 2003) {
        if (s.includes("D-3") || s.includes("D3")) return 27.5;
        return 26.5;
      }
      if (tahun === 2004) {
        if (s.includes("D-3") || s.includes("D3")) return 28;
        return 27;
      }
      if (tahun === 2005) {
        if (s.includes("D-3") || s.includes("D3")) return 28.5;
        return 27.5;
      }
      if (tahun === 2006) {
        if (s.includes("D-3") || s.includes("D3")) return 29;
        return 28;
      }
      if (tahun === 2007) {
        if (s.includes("D-3") || s.includes("D3")) return 29.5;
        return 28.5;
      }
      if (tahun === 2008) {
        if (s.includes("D-3") || s.includes("D3")) return 30;
        return 29;
      }
      if (tahun === 2009 || tahun === 2010) {
        if (s.includes("D-3") || s.includes("D3")) return 30.5;
        return 29.5;
      }
      if (tahun === 2011) {
        if (s.includes("D-3") || s.includes("D3")) return 31.5;
        return 30.5;
      }
      if (tahun === 2012) {
        if (s.includes("D-3") || s.includes("D3")) return 32;
        return 31;
      }
      if (tahun === 2013) {
        if (s.includes("D-3") || s.includes("D3") || s.includes("PSDP")) return 32.5;
        return 31.5;
      }
      if (tahun === 2014) {
        if (s.includes("D-3") || s.includes("D3") || s.includes("PSDP")) return 33;
        return 32;
      }
      if (tahun < 2000) return 25; // Old requirement
      return 32;
    }
    return 32;
  }

  // Kolonel -> Marsma
  if (p === "kolonel") {
    const hasSeskoTni = d.includes("sesko tni") || d.includes("lemhannas") || d.includes("seskotni");
    const hasSeskoau = d.includes("seskoau");
    const hasSpesialis = d.includes("spesialis") || d.includes("kedokteran");

    if (hasSeskoTni) {
      if (tahun >= 2007) return 21;
      if (tahun === 2000) {
        if (s.includes("D-3") || s.includes("D3")) return 26;
        return 25;
      }
      if (tahun === 2001 || tahun === 2002) {
        if (s.includes("D-3") || s.includes("D3")) return 25;
        return 24;
      }
      if (tahun === 2003) {
        if (s.includes("D-3") || s.includes("D3")) return 24;
        return 23;
      }
      if (tahun === 2004 || tahun === 2005) {
        if (s.includes("D-3") || s.includes("D3")) return 23;
        return 22;
      }
      if (tahun === 2006) {
        if (s.includes("D-3") || s.includes("D3")) return 22;
        return 21;
      }
      return 21;
    } else if (hasSeskoau) {
      return 25;
    } else if (hasSpesialis) {
      return 28;
    }
    return 28;
  }

  // Fallback for Bintara & Tamtama (non-officers)
  const isPerwira = ["letda", "lettu", "kapten", "mayor", "letkol", "kolonel", "marsma", "marsda", "marsdya", "marsekal"].some(r => p.includes(r));
  if (!isPerwira) {
    if (p === "peltu") {
      return 5;
    } else if (p === "pelda") {
      return 4;
    } else if (p === "serma") {
      return 5;
    } else if (p === "serka") {
      if (d.includes("itc") || d.includes("d3") || d.includes("d-3")) {
        return 4;
      } else if (d.includes("d2") || d.includes("d-2")) {
        return 5;
      } else if (d.includes("setukba")) {
        return 6;
      } else {
        return 7;
      }
    } else if (p === "sertu") {
      return 5;
    } else if (p === "serda") {
      if (d.includes("isd") || d.includes("sbit")) {
        return 4;
      } else {
        return 5;
      }
    } else if (p === "kopka") {
      return 5;
    } else if (p === "koptu") {
      if (d.includes("d1") || d.includes("d-1")) {
        return 5;
      } else {
        return 6;
      }
    } else if (p === "kopda") {
      if (d.includes("d1") || d.includes("d-1")) {
        return 5;
      } else {
        return 8;
      }
    } else if (p === "praka") {
      if (d.includes("d1") || d.includes("d-1")) {
        return 4;
      } else {
        return 5;
      }
    } else if (p === "pratu") {
      return 4;
    } else if (p === "prada") {
      return 3;
    } else {
      return 4;
    }
  }

  return 99;
}

// 7. General UKP (Usul Kenaikan Pangkat) Checker covering all ranks (Perwira, Bintara, Tamtama)
export function checkGeneralUKPEligibility(person: Personnel): EligibilityReport {
  const mddp = calculateMDDP(person.TMT_PANGKAT);
  const p = person.PANGKAT.trim().toLowerCase();
  const dikbang = String(person.DIKBANG || "").toLowerCase();
  const s = String(person.SUMBER_PA || "").toUpperCase();
  const tahun = person.TAHUN_LULUS || new Date().getFullYear();

  const checklist: EligibilityReport["checklist"] = [];
  let isEligible = true;
  let requiredValue = calculateRequiredMDP(person.PANGKAT, person.SUMBER_PA, person.TAHUN_LULUS, person.DIKBANG || "");
  let targetRank = "";
  
  // Calculate Target Rank
  const isPerwira = ["letda", "lettu", "kapten", "mayor", "letkol", "kolonel", "marsma", "marsda", "marsdya", "marsekal"].some(r => p.includes(r));
  
  if (isPerwira) {
    if (p === "letda") {
      targetRank = "Lettu";
    } else if (p === "lettu") {
      targetRank = "Kapten";
    } else if (p === "kapten") {
      targetRank = "Mayor";
    } else if (p === "mayor") {
      targetRank = "Letkol";
    } else if (p === "letkol") {
      targetRank = "Kolonel";
    } else if (p === "kolonel") {
      targetRank = "Marsma";
    } else if (p === "marsma") {
      targetRank = "Marsda";
    } else if (p === "marsda") {
      targetRank = "Marsdya";
    } else if (p === "marsdya") {
      targetRank = "Marsekal";
    } else {
      targetRank = "Setingkat Lebih Tinggi";
    }
  } else {
    // Non Perwira (Bintara & Tamtama)
    if (p === "peltu") {
      targetRank = "Letda (UKP)";
    } else if (p === "pelda") {
      targetRank = "Peltu";
    } else if (p === "serma") {
      targetRank = "Pelda";
    } else if (p === "serka") {
      targetRank = "Serma";
    } else if (p === "sertu") {
      targetRank = "Serka";
    } else if (p === "serda") {
      targetRank = "Sertu";
    } else if (p === "kopka") {
      targetRank = "Serda (UKP)";
    } else if (p === "koptu") {
      targetRank = "Kopka";
    } else if (p === "kopda") {
      targetRank = "Koptu";
    } else if (p === "praka") {
      targetRank = "Kopda";
    } else if (p === "pratu") {
      targetRank = "Praka";
    } else if (p === "prada") {
      targetRank = "Pratu";
    } else {
      targetRank = "Setingkat Lebih Tinggi";
    }
  }

  if (isPerwira) {
    // For Perwira, eligibility is based on Masa Dinas Perwira (MDP)
    const currentYear = new Date().getFullYear();
    const mdp = currentYear - tahun;
    const isMdpValid = mdp >= requiredValue;
    
    checklist.push({
      label: "Masa Dinas Perwira (MDP)",
      status: isMdpValid ? "pass" : "fail",
      value: `${mdp} Tahun`,
      required: `Minimal ${requiredValue} Tahun`
    });
    if (!isMdpValid) isEligible = false;
  } else {
    // For Bintara & Tamtama, eligibility is based on Masa Dinas Dalam Pangkat (MDDP)
    const isMddpValid = mddp >= requiredValue;
    checklist.push({
      label: "Masa Dinas Dalam Pangkat (MDDP)",
      status: isMddpValid ? "pass" : "fail",
      value: `${mddp} Tahun`,
      required: `Minimal ${requiredValue} Tahun`
    });
    if (!isMddpValid) isEligible = false;
  }

  if (isPerwira) {
    if (p === "kapten") {
      const hasSekkau = dikbang.includes("sekkau") || dikbang.includes("setingkat");
      checklist.push({
        label: "Pendidikan Pengembangan Spesialisasi (Sekkau)",
        status: hasSekkau ? "pass" : "warning",
        value: person.DIKBANG || "Belum Ada",
        required: "Sekkau / Setingkat (Untuk syarat murni UKP 8 Tahun)"
      });
    } else if (p === "mayor") {
      const hasSeskoau = dikbang.includes("seskoau");
      checklist.push({
        label: "Pendidikan Pengembangan Umum (Seskoau)",
        status: hasSeskoau ? "pass" : "warning",
        value: person.DIKBANG || "Belum Ada",
        required: "Seskoau (Untuk syarat murni UKP 14 Tahun)"
      });
    } else if (p === "letkol") {
      const hasSeskoau = dikbang.includes("seskoau");
      checklist.push({
        label: "Pendidikan Seskoau / Setingkat",
        status: hasSeskoau ? "pass" : "warning",
        value: person.DIKBANG || "Belum Ada",
        required: "Seskoau (Untuk syarat murni UKP 17 Tahun)"
      });
    } else if (p === "kolonel") {
      const hasSeskoTni = dikbang.includes("sesko tni") || dikbang.includes("seskotni");
      checklist.push({
        label: "Pendidikan Sesko TNI",
        status: hasSeskoTni ? "pass" : "warning",
        value: person.DIKBANG || "Belum Ada",
        required: "Sesko TNI (Untuk syarat murni UKP 21 Tahun)"
      });
    }
  }

  if (person.TGL_PENSIUN) {
    const pensiunDate = new Date(person.TGL_PENSIUN);
    const now = new Date();
    const remainsActive = pensiunDate > now;
    checklist.push({
      label: "Status Dinas Aktif",
      status: remainsActive ? "pass" : "fail",
      value: person.TGL_PENSIUN,
      required: "Aktif sebelum TMT Pensiun"
    });
    if (!remainsActive) isEligible = false;
  }

  return {
    isEligible,
    criteriaName: `KELAYAKAN UKP: ${person.PANGKAT.toUpperCase()} ➔ ${targetRank.toUpperCase()}`,
    checklist,
    details: isEligible 
      ? `Telah memenuhi persyaratan administratif ${isPerwira ? "Masa Dinas Perwira (MDP)" : "Masa Dinas Dalam Pangkat (MDDP)"} setingkat di atasnya yaitu pangkat ${targetRank}.`
      : `Belum memenuhi persyaratan administratif ${isPerwira ? "Masa Dinas Perwira (MDP)" : "Masa Dinas Dalam Pangkat (MDDP)"} untuk kenaikan pangkat ke ${targetRank}.`
  };
}
