// نظام مزامنة البيانات مع Firebase Firestore
// يعمل مع localStorage كـ fallback إذا لم يكن Firebase متاحاً

class FirebaseSync {
  constructor() {
    this.db = null
    this.initialized = false
    this.useFirebase = false
    this.syncEnabled = true
  }

  async init() {
    if (this.initialized) return
    
    try {
      // محاولة تهيئة Firebase من firebase-config.js
      if (typeof initFirebase !== 'undefined') {
        await initFirebase()
      }
      
      // التحقق من وجود Firebase
      if (typeof firebase !== 'undefined' && firebase.apps.length > 0) {
        this.db = firebase.firestore()
        this.useFirebase = true
        console.log('Firebase Sync: Connected to Firestore')
      } else {
        console.log('Firebase Sync: Using localStorage fallback')
        this.useFirebase = false
      }
    } catch (error) {
      console.warn('Firebase Sync: Error initializing', error)
      this.useFirebase = false
    }
    
    this.initialized = true
  }

  // مزامنة المستخدمين
  async syncUsers() {
    if (!this.useFirebase) {
      return JSON.parse(localStorage.getItem("warehouse_users") || "[]")
    }

    try {
      const snapshot = await this.db.collection('users').get()
      const users = []
      snapshot.forEach(doc => {
        users.push({ id: parseInt(doc.id) || doc.id, ...doc.data() })
      })
      
      // حفظ في localStorage كـ cache
      if (users.length > 0) {
        localStorage.setItem("warehouse_users", JSON.stringify(users))
      }
      
      return users
    } catch (error) {
      console.error('Error syncing users:', error)
      return JSON.parse(localStorage.getItem("warehouse_users") || "[]")
    }
  }

  async saveUsers(users) {
    // حفظ في localStorage أولاً
    localStorage.setItem("warehouse_users", JSON.stringify(users))
    
    if (!this.useFirebase) return

    try {
      const batch = this.db.batch()
      users.forEach(user => {
        const userId = user.id ? user.id.toString() : Date.now().toString()
        const userRef = this.db.collection('users').doc(userId)
        batch.set(userRef, {
          code: user.code,
          password: user.password,
          name: user.name,
          role: user.role,
          email: user.email || '',
          permissions: user.permissions || []
        }, { merge: true })
      })
      await batch.commit()
      console.log('Users synced to Firebase')
    } catch (error) {
      console.error('Error saving users to Firebase:', error)
    }
  }

  // مزامنة المنتجات
  async syncProducts() {
    if (!this.useFirebase) {
      return JSON.parse(localStorage.getItem("warehouse_products") || "[]")
    }

    try {
      const snapshot = await this.db.collection('products').get()
      const products = []
      snapshot.forEach(doc => {
        products.push({ id: parseInt(doc.id) || doc.id, ...doc.data() })
      })
      
      if (products.length > 0) {
        localStorage.setItem("warehouse_products", JSON.stringify(products))
      }
      
      return products
    } catch (error) {
      console.error('Error syncing products:', error)
      return JSON.parse(localStorage.getItem("warehouse_products") || "[]")
    }
  }

  async saveProducts(products) {
    localStorage.setItem("warehouse_products", JSON.stringify(products))
    
    if (!this.useFirebase) return

    try {
      const batch = this.db.batch()
      products.forEach(product => {
        const productId = product.id ? product.id.toString() : Date.now().toString()
        const productRef = this.db.collection('products').doc(productId)
        batch.set(productRef, product, { merge: true })
      })
      await batch.commit()
      console.log('Products synced to Firebase')
    } catch (error) {
      console.error('Error saving products to Firebase:', error)
    }
  }

  // مزامنة الحركات
  async syncMovements() {
    if (!this.useFirebase) {
      return JSON.parse(localStorage.getItem("warehouse_movements") || "[]")
    }

    try {
      const snapshot = await this.db.collection('movements').orderBy('date', 'desc').get()
      const movements = []
      snapshot.forEach(doc => {
        movements.push({ id: parseInt(doc.id) || doc.id, ...doc.data() })
      })
      
      if (movements.length > 0) {
        localStorage.setItem("warehouse_movements", JSON.stringify(movements))
      }
      
      return movements
    } catch (error) {
      console.error('Error syncing movements:', error)
      return JSON.parse(localStorage.getItem("warehouse_movements") || "[]")
    }
  }

  async saveMovements(movements) {
    localStorage.setItem("warehouse_movements", JSON.stringify(movements))
    
    if (!this.useFirebase) return

    try {
      const batch = this.db.batch()
      movements.forEach(movement => {
        const movementId = movement.id ? movement.id.toString() : Date.now().toString()
        const movementRef = this.db.collection('movements').doc(movementId)
        batch.set(movementRef, movement, { merge: true })
      })
      await batch.commit()
      console.log('Movements synced to Firebase')
    } catch (error) {
      console.error('Error saving movements to Firebase:', error)
    }
  }

  // الاستماع للتحديثات في الوقت الفعلي
  subscribeToUsers(callback) {
    if (!this.useFirebase) return () => {}

    return this.db.collection('users').onSnapshot(snapshot => {
      const users = []
      snapshot.forEach(doc => {
        users.push({ id: parseInt(doc.id) || doc.id, ...doc.data() })
      })
      localStorage.setItem("warehouse_users", JSON.stringify(users))
      if (callback) callback(users)
    })
  }

  subscribeToProducts(callback) {
    if (!this.useFirebase) return () => {}

    return this.db.collection('products').onSnapshot(snapshot => {
      const products = []
      snapshot.forEach(doc => {
        products.push({ id: parseInt(doc.id) || doc.id, ...doc.data() })
      })
      localStorage.setItem("warehouse_products", JSON.stringify(products))
      if (callback) callback(products)
    })
  }

  subscribeToMovements(callback) {
    if (!this.useFirebase) return () => {}

    return this.db.collection('movements').orderBy('date', 'desc').onSnapshot(snapshot => {
      const movements = []
      snapshot.forEach(doc => {
        movements.push({ id: parseInt(doc.id) || doc.id, ...doc.data() })
      })
      localStorage.setItem("warehouse_movements", JSON.stringify(movements))
      if (callback) callback(movements)
    })
  }
}

const firebaseSync = new FirebaseSync()
