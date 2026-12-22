export type LangCode = 'fr' | 'en' | 'es' | 'pt' | 'ar';

export type UniverseKey =
  | 'construction'
  | 'materiaux'
  | 'equipements'
  | 'logistique'
  | 'immobilier';

export type ListingKind = 'pro' | 'mat' | 'equip' | 'logi' | 'immo';

export type UserRole = 'particulier' | 'professionnel' | 'entreprise' | 'admin';

export interface Listing {
  id: string;
  kind: ListingKind;
  title: string;
  category: string;
  city: string;
  district: string;
  price: number | null;
  priceLabel: string;
  unit?: string;
  description: string;
  provider: string;
  phone: string;
  whatsapp: string;
  verified: boolean;
  rating: number;
  reviewCount: number;
  image: string;
  images?: string[];
  tags: string[];
  zones?: string[];
  experience?: string;
  surface?: string;
  legalStatus?: string;
  capacity?: string;
  vehicles?: string;
  available?: boolean;
  date?: string;
  ownerEmail?: string;
  isCustom?: boolean;
}

export interface User {
  email: string;
  pass: string;
  name: string;
  role: UserRole;
  city: string;
  phone: string;
  verified?: boolean;
  suspended?: boolean;
  createdAt?: string;
}

export interface QuoteRequest {
  id: string;
  name: string;
  phone: string;
  email: string;
  city: string;
  category: string;
  deadline: string;
  budget?: string;
  message: string;
  status: 'pending' | 'done';
  date: string;
  referenceListing?: string;
}

export interface ReportItem {
  id: string;
  target: string;
  targetKey: string;
  reason: string;
  details: string;
  status: 'pending' | 'resolved';
  date: string;
}

export interface ReviewItem {
  id: string;
  listingKey: string;
  author: string;
  rating: number;
  comment: string;
  date: string;
}

export interface ContactMessageItem {
  id: string;
  name: string;
  email: string;
  subject?: string;
  message: string;
  status: 'new' | 'read';
  date: string;
}

export interface ToastMessage {
  id: number;
  text: string;
  type: 'ok' | 'err' | 'info';
}

export interface QuotePrefill {
  category?: string;
  city?: string;
  message?: string;
  budget?: string;
  referenceListing?: string;
}

export type SiteImageSlot = 'hero' | 'about';
