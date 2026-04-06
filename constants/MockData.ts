export interface Asset {
  serialNumber: string;
  model: string;
  assignedTo: string;
  department: string;
  location: string;
  status: 'Active' | 'Stolen';
  manufacturer?: string;
  purchaseDate?: string;
  warrantyDate?: string;
}

export const MOCK_ASSETS: Asset[] = [
  { 
    serialNumber: "SN-2024-889", 
    model: "MacBook Pro 14-inch", 
    manufacturer: "Apple",
    assignedTo: "Jane Doe", 
    department: "Marketing", 
    location: "New York Office", 
    status: "Active",
    purchaseDate: "2024-01-31",
    warrantyDate: "2027-01-31"
  },
  { 
    serialNumber: "SN-1564-432", 
    model: "TUF DASH F15", 
    manufacturer: "ASUS",
    assignedTo: "Ricky Urrutia", 
    department: "SDNE", 
    location: "Sheridan Trafalgar", 
    status: "Active",
    purchaseDate: "2023-05-15",
    warrantyDate: "2025-05-15"
  },
  { 
    serialNumber: "SN-8821-004", 
    model: "iPad Pro 12.9", 
    manufacturer: "Apple",
    assignedTo: "Unassigned", 
    department: "IT Storage", 
    location: "Burlington Campus", 
    status: "Stolen",
    purchaseDate: "2023-11-10",
    warrantyDate: "2024-11-10"
  },
];