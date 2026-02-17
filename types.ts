export interface BrickLinkItem {
  no: string;
  name: string;
  type: string;
  category_id: number;
  image_url: string;
  thumbnail_url: string;
  weight: string;
  dim_x: string;
  dim_y: string;
  dim_z: string;
}

export interface InventoryPart {
  item: BrickLinkItem;
  color_id: number;
  color_name: string;
  color_rgb?: string;
  quantity: number;
  extra_quantity: number;
  is_alternate: boolean;
  match_no: number;
  counter_part_id?: number;
}

export interface LocalInventoryState {
  [partKey: string]: number; // key format: "itemId-colorId", value: found quantity
}

export interface LegoSet {
  no: string;
  name: string;
  year: string;
  pieceCount: number;
  imageUrl: string;
}

export enum AppView {
  SEARCH = 'SEARCH',
  INVENTORY = 'INVENTORY',
}

export type ViewMode = 'large' | 'compact' | 'list';