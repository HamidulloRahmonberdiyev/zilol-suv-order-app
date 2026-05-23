export type User = {
  firstName: string;
  lastName: string;
  phone: string;
  homeAddress: string;
};

export function formatUserName(user: User): string {
  return `${user.firstName} ${user.lastName}`.trim();
}

export type Product = {
  id: string;
  product_id?: number;
  name: string;
  volume: string;
  price: number;
  badge?: string;
  gradient: string;
  image?: string;
};

export type AddressMode = "home" | "manual" | "location";

export type SiteContent = {
  companyName: string;
  phoneNumber: string;
  heroBadge: string;
  heroTitle: string;
  heroDescription: string;
  heroPoints: string[];
  todayOfferLabel: string;
  todayOfferTitle: string;
  todayOfferDescription: string;
  todayOfferItems: string[];
  productsSectionTitle: string;
  aboutTitle: string;
  aboutDescription: string;
  aboutHighlights: string[];
  aboutImage: string;
};
