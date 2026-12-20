import { getApp, getApps, initializeApp } from 'firebase/app'
import { getAuth } from 'firebase/auth'
import { getFirestore } from 'firebase/firestore'

// Сайт работает на бесплатном тарифе Firebase (Spark): Authentication + Firestore.
// Storage и Cloud Functions на нём недоступны, поэтому не используются.
const firebaseConfig = {
  apiKey: 'AIzaSyAei2Ux3jMY_3gXFTA9kM95WfWJJFEHUm4',
  authDomain: 'kr-taxi-b87c5.firebaseapp.com',
  projectId: 'kr-taxi-b87c5',
  storageBucket: 'kr-taxi-b87c5.firebasestorage.app',
  messagingSenderId: '478225635890',
  appId: '1:478225635890:web:24cad250042ab8465cba2b',
}

export const app = getApps().length ? getApp() : initializeApp(firebaseConfig)
export const auth = getAuth(app)
export const db = getFirestore(app)
