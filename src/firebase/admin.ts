'use server';

import { initializeApp, getApps, getApp, type App } from 'firebase-admin/app';
import { getFirestore, FieldValue, FieldPath } from 'firebase-admin/firestore';
import { getAuth, type Auth } from 'firebase-admin/auth';

/**
 * Implements a singleton pattern to get the Firebase Admin App instance.
 * In serverless environments, this prevents re-initialization on every hot-reload or cold start.
 * @returns {App} The initialized Firebase Admin App.
 */
function getAdminApp(): App {
  // If apps are already initialized, return the existing default app.
  if (getApps().length > 0) {
    return getApp();
  }

  // Otherwise, initialize a new app.
  // In Firebase App Hosting or Cloud Functions, initializeApp() without arguments
  // automatically uses the project's service account credentials.
  return initializeApp();
}

const adminApp: App = getAdminApp();

const adminFirestore = getFirestore(adminApp);
const adminAuth: Auth = getAuth(adminApp);

export { adminFirestore, adminAuth, FieldValue, FieldPath };
