import { initializeApp, getApps, getApp, FirebaseApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';
import { firebaseConfig } from './config';

// This file is for server-side Firebase initialization.
// It's used by Genkit flows and other server-side code.

let firebaseApp: FirebaseApp;

function initializeFirebaseServer() {
  if (!getApps().length) {
    try {
      // Try to initialize using App Hosting environment variables
      firebaseApp = initializeApp();
    } catch (e) {
      // Fallback to config object for local development
      firebaseApp = initializeApp(firebaseConfig);
    }
  } else {
    firebaseApp = getApp();
  }
  return firebaseApp;
}

export function getFirebase() {
  const app = initializeFirebaseServer();
  return {
    firebaseApp: app,
    auth: getAuth(app),
    firestore: getFirestore(app),
  };
}
