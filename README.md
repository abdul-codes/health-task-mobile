# MedicTask Mobile

React Native (Expo) mobile client for **MedicTask**, a healthcare task-management system for hospital teams. The app lets clinical staff manage tasks, patients and medical history, and receive notifications — backed by the [MedicTask API](https://github.com/abdul-codes/health-task-backend).

---

## Features

- **Authentication** — login and registration against the MedicTask API; access and refresh tokens persisted with Zustand + MMKV storage, with axios refresh handling.
- **Dashboard** — overview of tasks and recent activity.
- **Tasks** — task list, detail view, creation form (title, description, priority, due date, assignee, patient) validated with Zod; status and assignment controls.
- **Patients** — patient list, registration form, detail view with medical-history timeline and attachments.
- **Users & profile** — staff directory, profile view/update, password change.
- **Notifications** — in-app notification list and Expo push notifications (tap-to-navigate handling).
- **Connectivity aware** — network status hook (`@react-native-community/netinfo`) and persisted query cache for a smoother experience on unreliable connections.

---

## Stack

| Layer | Technology |
| --- | --- |
| Runtime | Expo SDK 54 (React Native 0.81, Hermes) |
| Navigation | Expo Router 6 (file-based routing) |
| Language | TypeScript |
| Styling | NativeWind 4 / Tailwind CSS |
| Data fetching | TanStack Query 5 + AsyncStorage persister |
| Client state | Zustand (auth) |
| Storage | react-native-mmkv, AsyncStorage |
| HTTP / realtime | Axios, Socket.IO client |
| Validation | Zod |
| Notifications | expo-notifications |

---

## Project Structure

```
app/
├── (auth)/            # login, register
├── (tabs)/            # dashboard, tasks, patients, users, profile
│   ├── tasks/         # list, create, detail
│   └── patients/      # list, create, detail
├── notifications/     # notification list
└── _layout.tsx        # providers (query client, auth bootstrap, notifications)
components/            # shared UI (SafeScreen)
hooks/                 # useAuth, useTasks, useNotification, useNetworkStatus
lib/                   # api client, socket client, query client, storage, types, validations
assets/                # app icons and images
```

---

## Getting Started

### Prerequisites

- Node.js 18+
- Expo Go app (or a development build) on a device/emulator
- The [MedicTask API](https://github.com/abdul-codes/health-task-backend) running locally

### Setup

```bash
git clone https://github.com/abdul-codes/health-task-mobile.git
cd health-task-mobile
npm install
npx expo start
```

### API URL

Create a `.env` file in the project root:

```bash
EXPO_PUBLIC_API_URL=http://localhost:8000
```

- In development, if `EXPO_PUBLIC_API_URL` is unset, the app automatically targets the Expo/Metro LAN host on port `8000` (`http://<lan-ip>:8000`), falling back to `10.0.2.2` (Android emulator) or `localhost` (iOS simulator).
- Production/EAS builds require `EXPO_PUBLIC_API_URL` to be set.

### Useful Scripts

| Command | Description |
| --- | --- |
| `npx expo start` | Start the Expo dev server |
| `npm run android` / `npm run ios` | Build and run a native dev build |
| `npm run web` | Start the web target |
| `npm run lint` | Run Expo ESLint |

---

## Related Projects

- [MedicTask API](https://github.com/abdul-codes/health-task-backend) — Express + TypeScript + Prisma backend.
