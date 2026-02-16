# Video Call Mobile App (React Native)

A cross-platform video calling application built with React Native for Android and iOS.

## Features

- User authentication (Login/Register)
- Real-time video calls using Agora SDK
- Socket.io for real-time signaling
- Call history
- User contacts

## Prerequisites

- Node.js >= 18
- React Native CLI
- Android Studio (for Android development)
- Xcode (for iOS development, macOS only)
- Agora Account (https://console.agora.io)

## Setup

### 1. Install Dependencies

```bash
npm install
# or
yarn install
```

### 2. Configure Environment

Copy `.env.example` to `.env` and fill in your values:

```bash
cp .env.example .env
```

Required values:
- `API_URL` - Your backend API URL
- `AGORA_APP_ID` - Your Agora App ID from console.agora.io

### 3. iOS Setup (macOS only)

```bash
cd ios
pod install
cd ..
```

### 4. Android Setup

Make sure you have:
- Android SDK installed
- An emulator running or a physical device connected
- USB debugging enabled on physical device

### 5. Run the App

**Android:**
```bash
npm run android
```

**iOS:**
```bash
npm run ios
```

## Project Structure

```
mobile/
├── src/
│   ├── api/              # API service functions
│   ├── components/       # Reusable UI components
│   ├── constants/        # App constants and theme
│   ├── hooks/            # Custom React hooks
│   ├── navigation/       # Navigation configuration
│   ├── screens/          # Screen components
│   ├── services/         # Agora, Socket services
│   ├── store/            # State management
│   └── utils/            # Utility functions
├── android/              # Android native code
├── ios/                  # iOS native code
└── index.js              # App entry point
```

## Permissions

### Android (android/app/src/main/AndroidManifest.xml)
- Camera
- Microphone
- Internet
- Access Network State

### iOS (ios/Podfile & Info.plist)
- Camera Usage
- Microphone Usage

## Agora Setup

1. Create an account at https://console.agora.io
2. Create a new project
3. Copy the App ID to your `.env` file
4. (Optional) Enable App Certificate for token-based authentication

## Troubleshooting

### Common Issues

1. **Metro bundler issues:**
   ```bash
   npx react-native start --reset-cache
   ```

2. **iOS pod issues:**
   ```bash
   cd ios && pod install --repo-update
   ```

3. **Android build issues:**
   ```bash
   cd android && ./gradlew clean
   ```

## License

MIT
