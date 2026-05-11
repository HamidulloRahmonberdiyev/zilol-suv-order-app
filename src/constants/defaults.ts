import type { Product, SiteContent } from "../types/domain";

export const DEFAULT_PRODUCTS: Product[] = [
  {
    id: "5l",
    product_id: 1,
    name: "Toza Suv 5L",
    volume: "PET • 5 litr",
    price: 12000,
    gradient: "from-sky-100 to-cyan-50",
  },
  {
    id: "10l",
    product_id: 2,
    name: "Toza Suv 10L",
    volume: "PET • 10 litr",
    price: 20000,
    badge: "Ommabop",
    gradient: "from-blue-100 to-sky-50",
  },
  {
    id: "18l",
    product_id: 3,
    name: "Toza Suv 18.9L",
    volume: "PET • 18.9 litr",
    price: 30000,
    gradient: "from-cyan-100 to-blue-50",
  },
  {
    id: "19l",
    product_id: 4,
    name: "Toza Suv 19L",
    volume: "Polycarbonate • 19 litr",
    price: 35000,
    badge: "Premium",
    gradient: "from-indigo-100 to-sky-50",
  },
];

export const DEFAULT_SITE_CONTENT: SiteContent = {
  companyName: "Toza Suv",
  phoneNumber: "+998652208888",
  heroBadge: "Artezian ichimlik suvi",
  heroTitle: "Toza suv — eshigingiz oldida",
  heroDescription:
    "150 metr chuqurlikdagi xususiy quduqdan olingan tabiiy suv. 12 bosqichli filtratsiya va bepul yetkazib berish bilan.",
  heroPoints: ["Bepul yetkazib berish", "Sifat kafolati", "Kunlik buyurtma qabul qilinadi"],
  todayOfferLabel: "Bugungi taklif",
  todayOfferTitle: "10 + 1 aksiya",
  todayOfferDescription: "10 ta 19L suv buyurtma qilsangiz — 1 tasi sovg'a.",
  todayOfferItems: [
    "Har kuni 08:00 dan 19:00 gacha",
    "Bepul yetkazib berish",
    "Doimiy mijozlar uchun chegirma",
  ],
  productsSectionTitle: "Har bir holat uchun qulay format",
  aboutTitle: "15 yildan beri O'zbekistonda sifatli ichimlik suvi",
  aboutDescription:
    "Toza Suv kompaniyasi xususiy artezian quduqdan olingan tabiiy suvni ko'p bosqichli filtrlashdan o'tkazib, mijozlarga yetkazib beradi. Biz uchun asosiy qadriyat — sifat, tezlik va ishonchli xizmat.",
  aboutHighlights: [
    "Artezian quduqdan olingan tabiiy ichimlik suvi",
    "12 bosqichli filtrlash va laboratoriya nazorati",
    "Buyurtmalarni tez yetkazib berish xizmati",
    "Mijozlarga qulay va sodda buyurtma jarayoni",
  ],
  aboutImage: "/images/delivery.svg",
};
