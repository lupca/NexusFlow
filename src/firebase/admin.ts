import * as admin from 'firebase-admin';

if (!admin.apps.length) {
  try {
    admin.initializeApp({
      credential: admin.credential.applicationDefault(),
    });
    console.log('Firebase Admin SDK initialized successfully.');
  } catch (error: any) {
    console.error('Firebase Admin SDK initialization error:', error.stack);
    // If you are running locally, you might need to set up Application Default Credentials
    // gcloud auth application-default login
  }
}

export const adminAuth = admin.auth();
export const adminFirestore = admin.firestore();
