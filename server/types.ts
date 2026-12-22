export type Role = 'particulier' | 'professionnel' | 'entreprise' | 'admin';
export type Kind = 'pro' | 'mat' | 'equip' | 'logi' | 'immo';

export interface User {
  id: string;
  email: string;
  passwordHash: string;
  name: string;
  role: Role;
  city: string;
  phone: string;
  verified?: boolean;
  suspended?: boolean;
  createdAt: string;
}

export type PublicUser = Omit<User, 'passwordHash'>;

export interface Listing {
  id: string;
  kind: Kind;
  title: string;
  category: string;
  city: string;
  district?: string;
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
  experience?: string;
  surface?: string;
  capacity?: string;
  vehicles?: string;
  zones?: string[];
  legalStatus?: string;
  available?: boolean;
  date?: string;
  ownerEmail?: string;
  isCustom?: boolean;
}

export interface Quote {
  id: string;
  name: string;
  phone: string;
  email: string;
  city: string;
  category: string;
  deadline?: string;
  budget?: string;
  message: string;
  referenceListing?: string;
  status: 'pending' | 'done';
  date: string;
}

export interface Review {
  id: string;
  listingKey: string;
  author: string;
  rating: number;
  comment: string;
  date: string;
}

export interface Report {
  id: string;
  target: string;
  targetKey: string;
  reason: string;
  details?: string;
  status: 'pending' | 'resolved';
  date: string;
}

export interface ContactMessage {
  id: string;
  name: string;
  email: string;
  subject?: string;
  message: string;
  status: 'new' | 'read';
  date: string;
}

export interface SessionRecord {
  email: string;
  expires: number;
}
