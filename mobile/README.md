# NestVibe Mobile App

Dit is de mobiele versie van NestVibe, gebouwd met Expo en React Native.

## Vereisten

- Node.js 20.19.4 of hoger
- npm of yarn
- Expo CLI (`npm install -g expo-cli`)
- Voor iOS: macOS met Xcode
- Voor Android: Android Studio met een emulator

## Installatie

1. Navigeer naar de mobile folder:
```bash
cd mobile
```

2. Installeer dependencies:
```bash
npm install
```

3. Installeer extra benodigde packages:
```bash
npm install @react-navigation/native @react-navigation/bottom-tabs react-native-screens react-native-safe-area-context @tanstack/react-query expo-secure-store expo-auth-session expo-web-browser @expo/vector-icons
```

## Ontwikkeling

Start de development server:
```bash
npm start
```

Dit opent de Expo development tools. Je kunt de app testen op:
- **iOS Simulator**: Druk op `i` in de terminal
- **Android Emulator**: Druk op `a` in de terminal
- **Fysiek apparaat**: Scan de QR-code met de Expo Go app

## Environment Variables

Maak een `.env` bestand aan met:
```
EXPO_PUBLIC_API_URL=https://your-nestvibe-backend.replit.app
```

## App Store Builds

### Setup EAS (Expo Application Services)

1. Installeer EAS CLI:
```bash
npm install -g eas-cli
```

2. Login bij Expo:
```bash
eas login
```

3. Configureer het project:
```bash
eas build:configure
```

### iOS Build

```bash
eas build --platform ios
```

Je hebt nodig:
- Apple Developer account ($99/jaar)
- App Store Connect account
- Provisioning profiles en certificaten (EAS regelt dit automatisch)

### Android Build

```bash
eas build --platform android
```

Je hebt nodig:
- Google Play Developer account ($25 eenmalig)
- Keystore (EAS maakt deze automatisch aan)

## Projectstructuur

```
mobile/
├── App.tsx                 # Hoofdcomponent
├── app.json               # Expo configuratie
├── src/
│   ├── api/
│   │   └── client.ts      # API communicatie
│   ├── navigation/
│   │   └── TabNavigator.tsx # Tab navigatie
│   ├── screens/
│   │   ├── HomeScreen.tsx
│   │   ├── GroupsScreen.tsx
│   │   ├── EventsScreen.tsx
│   │   ├── MessagesScreen.tsx
│   │   └── ProfileScreen.tsx
│   └── types/
│       └── index.ts       # TypeScript types
└── assets/                # App iconen en afbeeldingen
```

## Volgende Stappen

1. **Authenticatie**: Vervang Replit Auth met een mobiel-compatibele oplossing (bijv. Clerk, Auth0)
2. **Schermen uitbouwen**: Voeg volledige functionaliteit toe aan elke screen
3. **Push notificaties**: Implementeer met Expo Notifications
4. **App Store assets**: Maak app iconen, screenshots, en store beschrijvingen
5. **Testing**: Test op echte apparaten voordat je indient

## Support

Heb je hulp nodig? Bekijk de [Expo documentatie](https://docs.expo.dev/) of [React Navigation docs](https://reactnavigation.org/).
