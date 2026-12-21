import { PageQuery } from './common';

// Module 2 contracts. FROZEN — see docs/API_CONTRACTS.md sections 6-7.

export interface CustomerDto {
  id: number;
  name: string;
  contactName: string | null;
  email: string | null;
  phone: string | null;
  notes: string | null;
  siteCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface CustomerRequest {
  name: string;
  contactName: string | null;
  email: string | null;
  phone: string | null;
  notes: string | null;
}

export interface CustomerListQuery extends PageQuery {
  search?: string;
  sort?: 'name' | '-name' | 'createdAt' | '-createdAt';
}

export interface CustomerLookup {
  id: number;
  name: string;
}

export interface SiteDto {
  id: number;
  customerId: number;
  customerName: string;
  name: string;
  addressLine: string;
  city: string;
  postalCode: string | null;
  latitude: number;
  longitude: number;
  contactName: string | null;
  contactPhone: string | null;
  accessNotes: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface SiteRequest {
  customerId: number;
  name: string;
  addressLine: string;
  city: string;
  postalCode: string | null;
  latitude: number;
  longitude: number;
  contactName: string | null;
  contactPhone: string | null;
  accessNotes: string | null;
}

export interface SiteListQuery extends PageQuery {
  customerId?: number;
  search?: string;
  city?: string;
  sort?: 'name' | '-name' | 'city' | '-city';
}

/** Light-weight list for job-form drop-downs. */
export interface SiteLookup {
  id: number;
  name: string;
  customerId: number;
  customerName: string;
  address: string;     // "addressLine, city"
  latitude: number;
  longitude: number;
}
