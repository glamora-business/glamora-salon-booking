/** Indian states and union territories, with their main cities and a position on the tile map (column, row). The 36 tiles are laid out in the shape of the Glamora "G". */
export interface IndiaState {
  code: string;
  name: string;
  slug: string;
  kind: "state" | "ut";
  cities: string[];
  tile: [col: number, row: number];
}

const s = (code: string, name: string, kind: "state" | "ut", tile: [number, number], cities: string[]): IndiaState => ({
  code,
  name,
  slug: name.toLowerCase().replace(/&/g, "and").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, ""),
  kind,
  cities,
  tile,
});

export const INDIA_STATES: IndiaState[] = [
  s("JK", "Jammu and Kashmir", "ut", [1, 0], ["Srinagar", "Jammu", "Anantnag", "Baramulla", "Udhampur"]),
  s("LA", "Ladakh", "ut", [2, 0], ["Leh", "Kargil"]),
  s("PB", "Punjab", "state", [3, 0], ["Ludhiana", "Amritsar", "Jalandhar", "Patiala", "Mohali", "Bathinda"]),
  s("HP", "Himachal Pradesh", "state", [4, 0], ["Shimla", "Manali", "Dharamshala", "Solan", "Mandi", "Kullu"]),
  s("UK", "Uttarakhand", "state", [5, 0], ["Dehradun", "Haridwar", "Rishikesh", "Haldwani", "Roorkee", "Nainital"]),
  s("CH", "Chandigarh", "ut", [0, 1], ["Chandigarh"]),
  s("HR", "Haryana", "state", [1, 1], ["Gurugram", "Faridabad", "Panipat", "Ambala", "Karnal", "Hisar", "Rohtak", "Sonipat"]),
  s("DL", "Delhi", "ut", [2, 1], ["Delhi", "New Delhi"]),
  s("UP", "Uttar Pradesh", "state", [4, 1], ["Lucknow", "Noida", "Ghaziabad", "Kanpur", "Agra", "Varanasi", "Prayagraj", "Meerut", "Greater Noida", "Bareilly", "Aligarh", "Gorakhpur"]),
  s("BR", "Bihar", "state", [5, 1], ["Patna", "Gaya", "Bhagalpur", "Muzaffarpur", "Darbhanga", "Purnia"]),
  s("SK", "Sikkim", "state", [6, 1], ["Gangtok", "Namchi"]),
  s("AR", "Arunachal Pradesh", "state", [0, 2], ["Itanagar", "Naharlagun"]),
  s("GJ", "Gujarat", "state", [1, 2], ["Ahmedabad", "Surat", "Vadodara", "Rajkot", "Gandhinagar", "Bhavnagar", "Jamnagar"]),
  s("RJ", "Rajasthan", "state", [5, 2], ["Jaipur", "Jodhpur", "Udaipur", "Kota", "Ajmer", "Bikaner", "Alwar"]),
  s("MP", "Madhya Pradesh", "state", [6, 2], ["Bhopal", "Indore", "Gwalior", "Jabalpur", "Ujjain", "Sagar"]),
  s("JH", "Jharkhand", "state", [0, 3], ["Ranchi", "Jamshedpur", "Dhanbad", "Bokaro"]),
  s("WB", "West Bengal", "state", [1, 3], ["Kolkata", "Howrah", "Siliguri", "Durgapur", "Asansol"]),
  s("AS", "Assam", "state", [0, 4], ["Guwahati", "Dibrugarh", "Silchar", "Jorhat"]),
  s("NL", "Nagaland", "state", [1, 4], ["Kohima", "Dimapur"]),
  s("DN", "Dadra and Nagar Haveli and Daman and Diu", "ut", [3, 4], ["Daman", "Silvassa", "Diu"]),
  s("MH", "Maharashtra", "state", [4, 4], ["Mumbai", "Pune", "Nagpur", "Thane", "Nashik", "Aurangabad", "Navi Mumbai", "Kolhapur", "Solapur"]),
  s("CG", "Chhattisgarh", "state", [5, 4], ["Raipur", "Bhilai", "Bilaspur", "Korba"]),
  s("OD", "Odisha", "state", [6, 4], ["Bhubaneswar", "Cuttack", "Rourkela", "Puri", "Sambalpur"]),
  s("ML", "Meghalaya", "state", [0, 5], ["Shillong", "Tura"]),
  s("MN", "Manipur", "state", [1, 5], ["Imphal"]),
  s("GA", "Goa", "state", [5, 5], ["Panaji", "Margao", "Vasco da Gama", "Mapusa"]),
  s("TG", "Telangana", "state", [6, 5], ["Hyderabad", "Warangal", "Nizamabad", "Karimnagar", "Secunderabad"]),
  s("AP", "Andhra Pradesh", "state", [0, 6], ["Visakhapatnam", "Vijayawada", "Guntur", "Tirupati", "Nellore", "Amaravati"]),
  s("TR", "Tripura", "state", [1, 6], ["Agartala"]),
  s("MZ", "Mizoram", "state", [5, 6], ["Aizawl"]),
  s("KA", "Karnataka", "state", [6, 6], ["Bengaluru", "Mysuru", "Mangaluru", "Hubballi", "Belagavi", "Ballari", "Davangere"]),
  s("TN", "Tamil Nadu", "state", [1, 7], ["Chennai", "Coimbatore", "Madurai", "Tiruchirappalli", "Salem", "Tirunelveli", "Erode"]),
  s("PY", "Puducherry", "ut", [2, 7], ["Puducherry"]),
  s("LD", "Lakshadweep", "ut", [3, 7], ["Kavaratti"]),
  s("KL", "Kerala", "state", [4, 7], ["Kochi", "Thiruvananthapuram", "Kozhikode", "Thrissur", "Kollam", "Kannur", "Alappuzha"]),
  s("AN", "Andaman and Nicobar Islands", "ut", [5, 7], ["Port Blair"]),
];

export const STATE_GRID = { cols: 7, rows: 8 };

/** Spellings people use that differ from the official name. Keys are lower case. */
const CITY_ALIASES: Record<string, string> = {
  bangalore: "KA",
  "bengaluru urban": "KA",
  mysore: "KA",
  mangalore: "KA",
  hubli: "KA",
  belgaum: "KA",
  gurgaon: "HR",
  bombay: "MH",
  poona: "MH",
  "navi-mumbai": "MH",
  calcutta: "WB",
  madras: "TN",
  trichy: "TN",
  cochin: "KL",
  trivandrum: "KL",
  calicut: "KL",
  allahabad: "UP",
  benares: "UP",
  banaras: "UP",
  vizag: "AP",
  baroda: "GJ",
  pondicherry: "PY",
  "gautam buddha nagar": "UP",
  "new delhi": "DL",
  ncr: "DL",
  panjim: "GA",
  gauhati: "AS",
  bhubaneshwar: "OD",
  "jammu & kashmir": "JK",
  "j&k": "JK",
};

const norm = (v: string) => v.trim().toLowerCase().replace(/\s+/g, " ");

const CITY_TO_CODE: Map<string, string> = (() => {
  const m = new Map<string, string>();
  for (const st of INDIA_STATES) for (const c of st.cities) m.set(norm(c), st.code);
  for (const [alias, code] of Object.entries(CITY_ALIASES)) m.set(norm(alias), code);
  return m;
})();

export const stateBySlug = (slug: string): IndiaState | null => INDIA_STATES.find((x) => x.slug === slug) ?? null;
export const stateByCode = (code: string): IndiaState | null => INDIA_STATES.find((x) => x.code === code) ?? null;

/** The state or union territory a city belongs to, or null when the city is not known. */
export function stateOfCity(city: string | null | undefined): IndiaState | null {
  if (!city) return null;
  const code = CITY_TO_CODE.get(norm(city));
  return code ? stateByCode(code) : null;
}

/** Number of salons per state code, from the list of their cities. Unknown cities are ignored. */
export function salonCountsByState(cities: (string | null | undefined)[]): Record<string, number> {
  const out: Record<string, number> = {};
  for (const c of cities) {
    const st = stateOfCity(c);
    if (st) out[st.code] = (out[st.code] ?? 0) + 1;
  }
  return out;
}

/** States whose name contains the query (case-insensitive), in the default order. An empty query keeps all. */
export function filterStates(query: string, list: IndiaState[] = INDIA_STATES): IndiaState[] {
  const q = norm(query);
  return q ? list.filter((x) => norm(x.name).includes(q) || x.code.toLowerCase() === q) : list;
}

/** One page of a list, with the clamped page number and the total page count. */
export function paginate<T>(items: T[], page: number, pageSize: number): { items: T[]; page: number; pages: number } {
  const pages = Math.max(1, Math.ceil(items.length / pageSize));
  const p = Math.min(Math.max(1, Math.floor(page) || 1), pages);
  return { items: items.slice((p - 1) * pageSize, p * pageSize), page: p, pages };
}
