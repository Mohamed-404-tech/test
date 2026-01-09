// إعدادات Firebase - قم بتحديث هذه القيم بمعلومات مشروعك من Firebase Console
// للحصول على هذه المعلومات: Firebase Console > Project Settings > General > Your apps > Web app

// ملاحظة: نستخدم الاسم FIREBASE_CONFIG لأن بعض الملفات تعتمد عليه
const FIREBASE_CONFIG = {
  apiKey: process.env.REACT_APP_FIREBASE_API_KEY || "",
  authDomain: process.env.REACT_APP_FIREBASE_AUTH_DOMAIN || "warehouse-system-dd3a1.firebaseapp.com",
  projectId: process.env.REACT_APP_FIREBASE_PROJECT_ID || "warehouse-system-dd3a1",
  storageBucket: process.env.REACT_APP_FIREBASE_STORAGE_BUCKET || "warehouse-system-dd3a1.firebasestorage.app",
  messagingSenderId: process.env.REACT_APP_FIREBASE_MESSAGING_SENDER_ID || "818187151180",
  appId: process.env.REACT_APP_FIREBASE_APP_ID || "1:818187151180:web:86ceaf1fb84128e27511e9",
  measurementId: process.env.REACT_APP_FIREBASE_MEASUREMENT_ID || "G-QTZG01JSNY"
};

// تهيئة Firebase
let db = null
let firebaseInitialized = false

// دالة تهيئة Firebase
function initFirebase() {
  if (firebaseInitialized) return Promise.resolve()
  
  return new Promise((resolve, reject) => {
    // تحقق من وجود Firebase SDK
    if (typeof firebase === 'undefined') {
      console.warn('Firebase SDK not loaded. Falling back to localStorage.')
      firebaseInitialized = true
      resolve()
      return
    }
    
    try {
      if (!firebase.apps.length) {
        firebase.initializeApp(FIREBASE_CONFIG)
      }
      db = firebase.firestore()
      firebaseInitialized = true
      console.log('Firebase initialized successfully')
      resolve()
    } catch (error) {
      console.error('Firebase initialization error:', error)
      firebaseInitialized = true
      resolve() // نستمر حتى لو فشل Firebase
    }
  })
}

// دالة للتحقق من الاتصال بـ Firebase
function isFirebaseAvailable() {
  return firebaseInitialized && db !== null && typeof firebase !== 'undefined'
}

// دالة للحصول على مرجع قاعدة البيانات
function getFirestore() {
  return db
}
