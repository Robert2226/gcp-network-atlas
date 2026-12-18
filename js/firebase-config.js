/**
 * Firebase configuration for Yosemite Winter Escape.
 *
 * Replace the empty strings below with your Firebase Web App config
 * from Firebase Console -> Project Settings -> Your apps -> Web app.
 *
 * Until filled in, the app runs seamlessly in Local Preview mode
 * (persisting changes in this browser's localStorage).
 */
export const TRIP_ID = 'yosemite-2026';

export const FIREBASE_CONFIG = {
  apiKey: 'AIzaSyCiazeBBZ2bE4b-LFf0K8JpHptUBmyv2AY',
  authDomain: 'yosemite-winter-escape.firebaseapp.com',
  projectId: 'yosemite-winter-escape',
  storageBucket: 'yosemite-winter-escape.firebasestorage.app',
  messagingSenderId: '266749543139',
  appId: '1:266749543139:web:2d7c277b05ded2ba6abbd6'
};

export function isFirebaseConfigured() {
  return Boolean(
    FIREBASE_CONFIG &&
    FIREBASE_CONFIG.apiKey &&
    FIREBASE_CONFIG.projectId &&
    FIREBASE_CONFIG.appId
  );
}
