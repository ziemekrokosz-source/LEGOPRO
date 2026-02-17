import { InventoryPart, LegoSet } from '../types';

// SWITCHED TO REBRICKABLE API
// Docs: https://rebrickable.com/api/v3/docs/
const BASE_URL = 'https://rebrickable.com/api/v3/lego';

const getApiKey = () => {
  return localStorage.getItem('REBRICKABLE_API_KEY') || process.env.REBRICKABLE_API_KEY || '';
};

// Rebrickable types for internal mapping
interface RbPart {
  part_num: string;
  name: string;
  part_img_url: string;
  external_ids?: any;
}

interface RbColor {
  id: number;
  name: string;
  rgb: string;
}

interface RbInventoryItem {
  id: number;
  inv_part_id: number;
  part: RbPart;
  color: RbColor;
  set_num: string;
  quantity: number;
  is_spare: boolean;
  element_id: string;
  num_sets: number;
}

const fetchRebrickable = async (endpoint: string) => {
  const apiKey = getApiKey();
  if (!apiKey) {
    throw new Error("Brak klucza API Rebrickable.");
  }

  const response = await fetch(`${BASE_URL}${endpoint}`, {
    method: 'GET',
    headers: {
      'Accept': 'application/json',
      'Authorization': `key ${apiKey}`
    }
  });

  if (!response.ok) {
    if (response.status === 401 || response.status === 403) {
      throw new Error("Nieprawidłowy klucz API Rebrickable.");
    }
    if (response.status === 404) {
      throw new Error("Nie znaleziono danych (404).");
    }
    throw new Error(`Błąd API Rebrickable: ${response.status}`);
  }

  return await response.json();
};

export const getSetDetails = async (setNo: string): Promise<LegoSet> => {
  if (!getApiKey()) {
    console.warn("Missing Rebrickable API Key. Using Mock.");
    return getMockSetDetails(setNo);
  }

  // Ensure set number format (e.g., 10265 -> 10265-1)
  const formattedSetNo = setNo.includes('-') ? setNo : `${setNo}-1`;

  try {
    const data = await fetchRebrickable(`/sets/${formattedSetNo}/`);
    
    return {
      no: data.set_num,
      name: data.name,
      year: data.year.toString(),
      pieceCount: data.num_parts,
      imageUrl: data.set_img_url || 'https://via.placeholder.com/300?text=No+Image'
    };
  } catch (error) {
    console.error("Error fetching set details:", error);
    // If it's a 404/Auth error, we might still want to show mock if explicitly testing, 
    // but usually we want to throw to UI. 
    // For specific mock fallback on error:
    if (setNo === '10265' || setNo === '10265-1') return getMockSetDetails(setNo);
    throw error;
  }
};

export const getSetInventory = async (setNo: string): Promise<InventoryPart[]> => {
  if (!getApiKey()) {
    return getMockInventory(setNo);
  }

  const formattedSetNo = setNo.includes('-') ? setNo : `${setNo}-1`;

  try {
    // Page size 1000 should cover most sets in one go. 
    // For very large sets (Titanic, Eiffel Tower), we would need pagination loop.
    const data = await fetchRebrickable(`/sets/${formattedSetNo}/parts/?page_size=1000`);
    const results: RbInventoryItem[] = data.results;

    return results.map(item => ({
      item: {
        no: item.part.part_num,
        name: item.part.name,
        type: 'PART', // Rebrickable mostly returns parts here
        category_id: 0, // Not critical for UI
        image_url: item.part.part_img_url,
        thumbnail_url: item.part.part_img_url, // Rebrickable usually gives one main URL
        weight: "0",
        dim_x: "0", dim_y: "0", dim_z: "0"
      },
      color_id: item.color.id,
      color_name: item.color.name,
      color_rgb: item.color.rgb,
      quantity: item.quantity,
      extra_quantity: item.is_spare ? item.quantity : 0, // Simplified logic
      is_alternate: false,
      match_no: 0
    }));

  } catch (error) {
    console.error("Error fetching inventory:", error);
     if (setNo.includes('10265')) return getMockInventory(setNo);
    throw error;
  }
};

// --- MOCK DATA FALLBACK ---

const getMockSetDetails = (setNo: string): LegoSet => {
  return {
    no: "10265-1",
    name: "Ford Mustang (MOCK - BRAK KLUCZY)",
    year: "2019",
    pieceCount: 1471,
    imageUrl: "https://cdn.rebrickable.com/media/sets/10265-1/12865.jpg"
  };
};

const getMockInventory = (setNo: string): InventoryPart[] => {
  // Simple mock data resembling real Rebrickable structure
  return [
    {
      item: { no: "3001", name: "Brick 2 x 4", type: "PART", category_id: 11, image_url: "https://cdn.rebrickable.com/media/parts/elements/300126.jpg", thumbnail_url: "", weight: "0", dim_x: "0", dim_y: "0", dim_z: "0" },
      color_id: 0, color_name: "Black", color_rgb: "05131D", quantity: 12, extra_quantity: 0, is_alternate: false, match_no: 0
    },
    {
      item: { no: "3020", name: "Plate 2 x 4", type: "PART", category_id: 25, image_url: "https://cdn.rebrickable.com/media/parts/elements/302026.jpg", thumbnail_url: "", weight: "0", dim_x: "0", dim_y: "0", dim_z: "0" },
      color_id: 0, color_name: "Black", color_rgb: "05131D", quantity: 8, extra_quantity: 0, is_alternate: false, match_no: 0
    },
    {
      item: { no: "3001", name: "Brick 2 x 4", type: "PART", category_id: 11, image_url: "https://cdn.rebrickable.com/media/parts/elements/300123.jpg", thumbnail_url: "", weight: "0", dim_x: "0", dim_y: "0", dim_z: "0" },
      color_id: 1, color_name: "Blue", color_rgb: "0055BF", quantity: 6, extra_quantity: 0, is_alternate: false, match_no: 0
    }
  ];
};