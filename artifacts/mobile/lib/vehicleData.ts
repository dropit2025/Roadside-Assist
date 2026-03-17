export const CAR_BRANDS: Record<string, string[]> = {
  "Renault": ["Clio", "Megane", "Captur", "Kadjar", "Scenic", "Twingo", "Zoe", "Arkana", "Austral", "Kangoo", "Master", "Trafic"],
  "Peugeot": ["208", "308", "508", "2008", "3008", "5008", "108", "Rifter", "Partner", "e-208", "e-2008"],
  "Citroën": ["C1", "C3", "C4", "C5", "C3 Aircross", "C5 Aircross", "Berlingo", "Ami", "ë-C4"],
  "DS": ["DS 3", "DS 4", "DS 7", "DS 9"],
  "Dacia": ["Sandero", "Duster", "Jogger", "Spring", "Logan"],
  "Volkswagen": ["Golf", "Polo", "Passat", "Tiguan", "T-Roc", "T-Cross", "ID.3", "ID.4", "ID.5", "Touareg", "Touran", "Caddy", "Transporter"],
  "BMW": ["Série 1", "Série 2", "Série 3", "Série 4", "Série 5", "X1", "X2", "X3", "X4", "X5", "i3", "i4", "iX"],
  "Mercedes-Benz": ["Classe A", "Classe B", "Classe C", "Classe E", "Classe S", "GLA", "GLB", "GLC", "GLE", "EQA", "EQB", "EQC", "Vito", "Sprinter"],
  "Audi": ["A1", "A3", "A4", "A5", "A6", "A7", "Q2", "Q3", "Q4", "Q5", "Q7", "e-tron"],
  "Toyota": ["Yaris", "Corolla", "Camry", "RAV4", "C-HR", "Aygo", "Prius", "bZ4X", "Proace", "Hilux"],
  "Hyundai": ["i10", "i20", "i30", "Kona", "Tucson", "Santa Fe", "Ioniq 5", "Ioniq 6", "Bayon"],
  "Kia": ["Picanto", "Rio", "Ceed", "Stonic", "Sportage", "Sorento", "Niro", "EV6"],
  "Ford": ["Fiesta", "Focus", "Puma", "Kuga", "Mustang", "Mustang Mach-E", "Ranger", "Transit"],
  "Opel": ["Corsa", "Astra", "Grandland", "Mokka", "Crossland", "Vivaro", "Movano"],
  "Fiat": ["500", "500X", "Panda", "Tipo", "Ducato", "Doblo", "500e"],
  "Nissan": ["Micra", "Juke", "Qashqai", "X-Trail", "Leaf", "Ariya"],
  "Volvo": ["XC40", "XC60", "XC90", "S60", "V60", "C40", "EX30"],
  "Tesla": ["Model 3", "Model S", "Model X", "Model Y"],
  "Škoda": ["Fabia", "Scala", "Octavia", "Superb", "Kamiq", "Karoq", "Kodiaq", "Enyaq"],
  "SEAT": ["Ibiza", "Leon", "Arona", "Ateca", "Tarraco"],
  "Cupra": ["Formentor", "Leon", "Born", "Tavascan"],
  "Mini": ["Mini 3 portes", "Mini Cabrio", "Mini Clubman", "Mini Countryman"],
  "Porsche": ["911", "Cayenne", "Macan", "Panamera", "Taycan"],
  "Mazda": ["Mazda2", "Mazda3", "CX-3", "CX-30", "CX-5", "CX-60", "MX-5"],
  "Honda": ["Civic", "Jazz", "HR-V", "CR-V", "e"],
  "Suzuki": ["Swift", "Ignis", "Vitara", "S-Cross", "Jimny"],
  "Alfa Romeo": ["Giulia", "Stelvio", "Tonale", "Giulietta"],
  "Jeep": ["Renegade", "Compass", "Cherokee", "Grand Cherokee", "Wrangler", "Avenger"],
  "Land Rover": ["Defender", "Discovery", "Discovery Sport", "Range Rover", "Range Rover Sport"],
  "BYD": ["Atto 3", "Dolphin", "Seal", "Han", "Tang"],
  "MG": ["ZS", "HS", "MG4", "Marvel R"],
  "Autre": ["Autre modèle"],
};

export function getCarBrands(): string[] {
  return Object.keys(CAR_BRANDS).sort((a, b) => {
    if (a === "Autre") return 1;
    if (b === "Autre") return -1;
    return a.localeCompare(b, "fr");
  });
}

export function getModelsForBrand(brand: string): string[] {
  return CAR_BRANDS[brand] || [];
}

export function validateFrenchPlate(plate: string): { valid: boolean; message?: string } {
  const cleaned = plate.replace(/[-\s]/g, "").toUpperCase();
  const newFormat = /^[A-Z]{2}\d{3}[A-Z]{2}$/.test(cleaned);
  const oldFormat = /^\d{1,4}[A-Z]{1,3}\d{2}$/.test(cleaned);
  if (newFormat || oldFormat) return { valid: true };
  return { valid: false, message: "Format invalide (ex: AB-123-CD)" };
}

export function formatPlate(value: string): string {
  const cleaned = value.replace(/[-\s]/g, "").toUpperCase().slice(0, 9);
  if (cleaned.length <= 2) return cleaned;
  if (cleaned.length <= 5) return `${cleaned.slice(0, 2)}-${cleaned.slice(2)}`;
  return `${cleaned.slice(0, 2)}-${cleaned.slice(2, 5)}-${cleaned.slice(5)}`;
}
