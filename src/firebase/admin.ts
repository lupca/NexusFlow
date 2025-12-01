
import * as admin from 'firebase-admin';

let adminAuth: admin.auth.Auth;
let adminFirestore: admin.firestore.Firestore;

// Function to initialize a fallback app to prevent crashes
function initializeFallbackAdminApp() {
  // Use a unique app name to avoid conflicts if a default app is somehow initialized later
  const fallbackAppName = 'fallback-admin-app';
  if (admin.apps.some(app => app?.name === fallbackAppName)) {
    const app = admin.app(fallbackAppName);
    adminAuth = app.auth();
    adminFirestore = app.firestore();
    return;
  }
  
  // Initialize a minimal app. Operations will fail without credentials,
  // but the app won't crash from calling methods on `undefined`.
  const app = admin.initializeApp({
    // No credentials provided, this is for type safety and structure
  }, fallbackAppName);

  adminAuth = app.auth();
  adminFirestore = app.firestore();
}

if (!admin.apps.length) {
  try {
    // This will succeed in a production App Hosting environment or with ADC
    admin.initializeApp({
       credential: admin.credential.applicationDefault(),
    });
    console.log('Firebase Admin SDK initialized successfully via Application Default Credentials.');
    adminAuth = admin.auth();
    adminFirestore = admin.firestore();
  } catch (error: any) {
    console.warn(
      'Firebase Admin SDK auto-initialization failed. This is expected in a local environment without ADC. Did you run `gcloud auth application-default login`? Initializing a fallback app to prevent crashes.'
    );
    // Initialize a fallback app with no credentials.
    // This prevents the app from crashing but Firestore operations will fail
    // until proper authentication is configured for the local environment.
    initializeFallbackAdminApp();
  }
} else {
  // If the app is already initialized, just get the instances.
  const mainApp = admin.app();
  adminAuth = mainApp.auth();
  adminFirestore = mainApp.firestore();
}

export { adminAuth, adminFirestore };
