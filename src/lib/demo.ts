import { BASE_LOCATION } from "./constants";
import { supabase } from "./supabase";
import { shiftCoords } from "./utils";
import type { FoodCondition } from "./types";

export const DEMO_ACCOUNTS = {
  sari: {
    email: "sari@bantupangan.demo",
    password: "demo12345",
    full_name: "Bu Sari",
    phone: "0812-3456-7801",
    address: "Jl. Darmo Kali No. 24, Wonokromo, Surabaya",
    avatar:
      "https://images.unsplash.com/photo-1544005313-94ddf0286df2?w=200&auto=format&fit=crop&q=80",
  },
  andi: {
    email: "andi@bantupangan.demo",
    password: "demo12345",
    full_name: "Andi Pratama",
    phone: "0812-3456-7802",
    address: "Jl. Manyar Jaya No. 8, Sukolilo, Surabaya",
    avatar:
      "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=200&auto=format&fit=crop&q=80",
  },
} as const;

type DemoKey = keyof typeof DEMO_ACCOUNTS;

export async function signInDemo(key: DemoKey) {
  const account = DEMO_ACCOUNTS[key];
  const client = supabase();

  const signIn = await client.auth.signInWithPassword({
    email: account.email,
    password: account.password,
  });
  if (signIn.error) {
    const signUp = await client.auth.signUp({
      email: account.email,
      password: account.password,
      options: { data: { full_name: account.full_name } },
    });
    if (signUp.error) throw signUp.error;
    if (!signUp.data.session) {
      throw new Error(
        "Konfirmasi email masih aktif. Matikan di Supabase > Authentication > Email > Confirm email.",
      );
    }
  }

  const {
    data: { user },
  } = await client.auth.getUser();
  if (!user) throw new Error("Gagal masuk ke akun demo.");

  await client
    .from("profiles")
    .upsert(
      { id: user.id, full_name: account.full_name, avatar_url: account.avatar },
      { onConflict: "id" },
    );
  await client
    .from("profile_private")
    .upsert(
      { user_id: user.id, phone: account.phone, address: account.address },
      { onConflict: "user_id" },
    );

  if (key === "sari") await seedPosts(user.id);
  return user;
}

export async function ensureSariSeed() {
  const account = DEMO_ACCOUNTS.sari;
  const client = supabase();
  const signIn = await client.auth.signInWithPassword({
    email: account.email,
    password: account.password,
  });
  if (signIn.data.user) {
    await seedPosts(signIn.data.user.id);
  }
}

const DEMO_POSTS: Array<{
  name: string;
  quantity: number;
  unit: string;
  condition: FoodCondition;
  description: string;
  allergens: string | null;
  halal: boolean;
  area: string;
  address: string;
  photo: string;
  lat: number;
  lng: number;
  hours: number;
}> = [
  {
    name: "Nasi kotak sisa acara",
    quantity: 10,
    unit: "kotak",
    condition: "baru_dimasak",
    description: "Nasi putih, ayam kecap, tempe orek, dan sayur. Baru selesai dimasak pukul 11.",
    allergens: "Kacang, kedelai",
    halal: true,
    area: "Darmo, Wonokromo",
    address: "Jl. Darmo Kali No. 24, Wonokromo, Surabaya",
    photo:
      "https://images.unsplash.com/photo-1603133872878-684f208fb84b?w=900&auto=format&fit=crop&q=80",
    lat: -7.291,
    lng: 112.739,
    hours: 5,
  },
  {
    name: "Roti sobek aneka isi",
    quantity: 6,
    unit: "bungkus",
    condition: "kemasan",
    description: "Roti manis isi cokelat dan keju, masih dalam kemasan toko.",
    allergens: "Gluten, susu",
    halal: true,
    area: "Manyar, Sukolilo",
    address: "Jl. Manyar Jaya No. 8, Sukolilo, Surabaya",
    photo:
      "https://images.unsplash.com/photo-1509440159596-0249088772ff?w=900&auto=format&fit=crop&q=80",
    lat: -7.279,
    lng: 112.771,
    hours: 8,
  },
  {
    name: "Buah potong segar",
    quantity: 8,
    unit: "kotak",
    condition: "kulkas",
    description: "Melon, semangka, dan nanas. Disimpan dingin sejak pagi.",
    allergens: null,
    halal: true,
    area: "Gubeng, Surabaya",
    address: "Jl. Raya Gubeng No. 51, Gubeng, Surabaya",
    photo:
      "https://images.unsplash.com/photo-1610832958506-aa56368176cf?w=900&auto=format&fit=crop&q=80",
    lat: -7.265,
    lng: 112.752,
    hours: 6,
  },
  {
    name: "Sup ayam bening",
    quantity: 5,
    unit: "porsi",
    condition: "baru_dimasak",
    description: "Sup ayam dengan wortel dan kentang. Bawa wadah sendiri ya.",
    allergens: "Seledri",
    halal: true,
    area: "Tegalsari, Surabaya",
    address: "Jl. Kedungdoro No. 112, Tegalsari, Surabaya",
    photo:
      "https://images.unsplash.com/photo-1547592180-85f173990554?w=900&auto=format&fit=crop&q=80",
    lat: -7.272,
    lng: 112.731,
    hours: 3,
  },
  {
    name: "Pasta aglio olio",
    quantity: 4,
    unit: "porsi",
    condition: "baru_dimasak",
    description: "Pasta dengan bawang putih, cabai, dan sedikit keju. Tidak pedas.",
    allergens: "Gluten, susu",
    halal: true,
    area: "Kertajaya, Gubeng",
    address: "Jl. Kertajaya No. 77, Gubeng, Surabaya",
    photo:
      "https://images.unsplash.com/photo-1551183053-bf91a1d81141?w=900&auto=format&fit=crop&q=80",
    lat: -7.272,
    lng: 112.765,
    hours: 4,
  },
  {
    name: "Salad sayur dan telur",
    quantity: 3,
    unit: "kotak",
    condition: "kulkas",
    description: "Selada, tomat, timun, telur rebus. Saus dipisah.",
    allergens: "Telur",
    halal: true,
    area: "Wonokromo, Surabaya",
    address: "Jl. Jagir Wonokromo No. 19, Wonokromo, Surabaya",
    photo:
      "https://images.unsplash.com/photo-1512621776951-a57141f2eefd?w=900&auto=format&fit=crop&q=80",
    lat: -7.301,
    lng: 112.737,
    hours: 7,
  },
  {
    name: "Kue lapis sisa hajatan",
    quantity: 12,
    unit: "potong",
    condition: "masih_baik",
    description: "Kue lapis legit dan bolu kukus, dibuat pagi ini.",
    allergens: "Gluten, telur, susu",
    halal: true,
    area: "Rungkut, Surabaya",
    address: "Jl. Rungkut Asri No. 4, Rungkut, Surabaya",
    photo:
      "https://images.unsplash.com/photo-1578985545062-69928b1d9587?w=900&auto=format&fit=crop&q=80",
    lat: -7.323,
    lng: 112.782,
    hours: 9,
  },
  {
    name: "Sate ayam dan lontong",
    quantity: 8,
    unit: "porsi",
    condition: "baru_dimasak",
    description: "Sate ayam bumbu kacang, lontong, dan acar. Tanpa sambal.",
    allergens: "Kacang",
    halal: true,
    area: "Benowo, Surabaya",
    address: "Jl. Benowo No. 3, Benowo, Surabaya",
    photo:
      "https://images.unsplash.com/photo-1529042410759-befb1204b468?w=900&auto=format&fit=crop&q=80",
    lat: -7.235,
    lng: 112.673,
    hours: 5,
  },
];

export async function seedPosts(giverId: string) {
  const client = supabase();
  const { count } = await client
    .from("food_posts")
    .select("id", { count: "exact", head: true })
    .eq("giver_id", giverId);
  if ((count ?? 0) > 0) return;

  for (const post of DEMO_POSTS) {
    const approx = shiftCoords(
      BASE_LOCATION.lat + (post.lat - BASE_LOCATION.lat) * 0.85,
      BASE_LOCATION.lng + (post.lng - BASE_LOCATION.lng) * 0.85,
      120 + Math.random() * 160,
      Math.random() * 360,
    );
    const prepared = new Date(Date.now() - (1 + Math.random() * 2) * 3600_000);
    const until = new Date(Date.now() + post.hours * 3600_000);
    const { data, error } = await client
      .from("food_posts")
      .insert({
        giver_id: giverId,
        name: post.name,
        photo_url: post.photo,
        quantity: post.quantity,
        remaining: post.quantity,
        unit: post.unit,
        condition: post.condition,
        prepared_at: prepared.toISOString(),
        pickup_until: until.toISOString(),
        description: post.description,
        allergens: post.allergens,
        halal_claim: post.halal,
        area_label: post.area,
        approx_lat: approx.lat,
        approx_lng: approx.lng,
        status: "available",
      })
      .select("id")
      .single();
    if (error) throw error;

    await client.from("post_locations").insert({
      post_id: data.id,
      exact_lat: post.lat,
      exact_lng: post.lng,
      address: post.address,
    });
  }
}
