'use server';

import * as admin from 'firebase-admin';

let adminAuth: admin.auth.Auth;
let adminFirestore: admin.firestore.Firestore;

if (!admin.apps.length) {
  try {
    // This will succeed in a production App Hosting environment
    // For local development, you MUST configure Application Default Credentials.
    // See: https://cloud.google.com/docs/authentication/provide-credentials-adc#local-dev
    // Run `gcloud auth application-default login`
    admin.initializeApp({
      credential: admin.credential.applicationDefault(),
    });
    console.log('Firebase Admin SDK initialized successfully.');
    adminAuth = admin.auth();
    adminFirestore = admin.firestore();
  } catch (error: any) {
    console.error(
      'Firebase Admin SDK initialization error. This is expected in a local environment without ADC. Did you run `gcloud auth application-default login`?',
      error.message
    );
    // In a non-initialized state, we provide dummy objects to prevent crashes.
    // The app will not have full functionality until credentials are provided.
    adminAuth = {} as admin.auth.Auth;
    adminFirestore = {} as admin.firestore.Firestore;
  }
} else {
  // If the app is already initialized, just get the instances.
  adminAuth = admin.auth();
  adminFirestore = admin.firestore();
}

export { adminAuth, adminFirestore };
