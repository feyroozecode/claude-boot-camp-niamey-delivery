/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export interface User {
  id: string;
  phone: string;
  name: string;
  role: 'client' | 'livreur' | 'admin';
  district?: string;
  vehicleType?: string;
  rating?: number;
  totalDeliveries?: number;
  isAvailable?: boolean;
  status?: 'pending' | 'active' | 'rejected';
}

export interface Order {
  id: string;
  clientId: string;
  description: string;
  fromDistrict: string;
  toDistrict: string;
  fromAddress?: string;
  toAddress?: string;
  recipientPhone: string;
  timeSlot: string;
  price: number;
  distance: number;
  status: 'pending' | 'assigned' | 'picked' | 'delivered' | 'cancelled' | 'no_driver';
  driverId?: string;
  driverInfo?: { name: string; phone: string; rating: number; totalDeliveries: number; vehicleType: string };
  confirmationCode?: string;
  statusTimeline?: { status: string; at: string }[];
  createdAt: string;
}

// Districts are fetched from API — this list is the fallback for the seed data
export const NIAMEY_DISTRICTS = [
  'Plateau', 'Terminus', 'Kouara Kano', 'Kalley', 'Gamkallé',
  'Talladjé', 'Yantala', 'Lazaret', 'Saga', 'Dar Es Salam',
  'Kirkissoye', 'Aéroport', 'Pays Bas', 'Boukoki', 'Banizoumbou', 'Bassora',
];

export const TIME_SLOTS = ['8h-10h', '10h-12h', '14h-16h', '16h-18h'];
