# IntelliGuard SAM - Mobile Client

Cross-platform mobile application for the **IntelliGuard Smart Asset Manager (SAM)** system, developed with **React Native**, **Expo Router**, and **React Native Paper**.

The app connects to the .NET 10 Web API to provide real-time hardware asset tracking, lifecycle status updates, QR/barcode scanning, and audit record visibility.

---

## Features

- **JWT Authentication & RBAC:** Secure bearer-token authentication supporting Admin and Staff roles with targeted operation permissions.
- **Live Inventory Dashboard:** Paginated/filterable asset list with client-side text filtering and status toggles (`Active`, `Stolen`, `Maintenance`).
- **Asset Registration:** Form validation and creation flow with camera-based receipt/invoice capture, assignment pickers, and purchase/warranty date parsing.
- **Barcode & QR Scanning:** Integrated camera scanner powered by `expo-camera` to search and verify serial tags instantly.
- **Status Lifecycle & Remote Enforcement:** Instant status updates, including reporting assets as `Stolen` to trigger remote lock commands on client agents.
- **Full CRUD Support:** Update asset assignments and locations, or permanently remove decommissioned hardware (Admin privileges required).

---

## Tech Stack

- **Framework:** React Native / Expo (SDK 52+)
- **Navigation:** Expo Router (File-based routing)
- **UI Components:** React Native Paper (Material Design 3)
- **Icons & Visuals:** `@expo/vector-icons`
- **Device Features:** `expo-camera`, `expo-image-picker`
- **Language:** TypeScript

---

## Project Structure


mobile/
├── app/                        # Expo Router screen definitions
│   ├── (auth)/                 # Authentication routes (Login)
│   ├── (tabs)/                 # Main application tabs (Inventory, Add Asset)
│   ├── asset/                  # Dynamic asset detail & edit routes ([id].tsx, edit.tsx)
│   └── _layout.tsx             # Root layout provider & navigation wrapper
├── assets/                     # App icons, logos, and static graphics
├── components/                 # Modular UI components
│   ├── asset-detail/           # Cards, QR display, and confirmation dialogs
│   ├── asset-list/             # Search bar, tables, and scanning modal
│   │   └── form-sections/      # Modular form sections (Info, Assignment, Warranty)
│   └── ui/                     # Reusable styled primitives
├── constants/                  # Configuration, theme presets, and fallback types
├── hooks/                      # Custom hooks (e.g., useAssetForm)
└── services/                   # Backend HTTP client & API service endpoints (api.ts)

## Getting Started

### 1. Prerequisites

- Node.js (v18.x or later)
- npm or yarn
- Expo Go app on your physical device (iOS/Android), or an active iOS Simulator / Android Emulator
- The IntelliGuard .NET API running locally (default: http://localhost:5236)

### 2. Installation

Navigate to the mobile directory and install dependencies:

cd mobile
npm install

### 3. Configure API Connection

Open mobile/services/api.ts and ensure the target endpoint matches your local setup:

- iOS Simulator: http://localhost:5236/api
- Android Emulator: http://10.0.2.2:5236/api
- Physical Device (Expo Go): Set LOCAL_IP to your machine's LAN IP (e.g., 192.168.x.x):

const LOCAL_IP = "192.168.1.50"; // Replace with your machine's LAN IP

Note: If testing on a physical phone, ensure your phone and computer are on the same Wi-Fi network.

### 4. Running the Development Server

Start the Expo bundler:

npx expo start

- Press 'a' to open on an Android Emulator.
- Press 'i' to open on the iOS Simulator.
- Scan the printed QR code using Expo Go (Android) or the Camera app (iOS).
