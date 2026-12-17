export type Profile = {
  id: string;
  full_name: string | null;
  avatar_url: string | null;
  created_at?: string;
};

export type ProfilePrivate = {
  user_id: string;
  phone: string | null;
  address: string | null;
};

export type FoodCondition = "baru_dimasak" | "masih_baik" | "kulkas" | "kemasan";
export type PostStatus = "available" | "reserved" | "completed" | "cancelled";
export type ClaimStatus = "pending" | "accepted" | "rejected" | "cancelled" | "completed";
export type MessageType = "text" | "image" | "location";

export type FoodPost = {
  id: string;
  giver_id: string;
  name: string;
  photo_url: string | null;
  quantity: number;
  remaining: number;
  unit: string;
  condition: FoodCondition;
  prepared_at: string;
  pickup_until: string;
  description: string | null;
  allergens: string | null;
  halal_claim: boolean | null;
  area_label: string | null;
  approx_lat: number;
  approx_lng: number;
  status: PostStatus;
  created_at: string;
  profiles?: Profile | null;
};

export type PostLocation = {
  post_id: string;
  exact_lat: number;
  exact_lng: number;
  address: string;
};

export type Claim = {
  id: string;
  post_id: string;
  receiver_id: string;
  quantity: number;
  note: string | null;
  status: ClaimStatus;
  created_at: string;
  food_posts?: FoodPost | null;
  profiles?: Profile | null;
};

export type Message = {
  id: string;
  claim_id: string;
  sender_id: string;
  type: MessageType;
  body: string | null;
  image_path: string | null;
  lat: number | null;
  lng: number | null;
  created_at: string;
};

export type ChatClaim = Claim & {
  food_posts: FoodPost & { profiles?: Profile | null };
  receiver: Profile | null;
};
