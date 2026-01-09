// نظام تخزين البيانات - استخدام localStorage فقط
class StorageSystem {
  constructor() {
    this.PRODUCTS_KEY = "warehouse_products"
    this.MOVEMENTS_KEY = "warehouse_movements"
    // Will be set after auth is loaded
    this.initializeData()
    // Auto-save mechanism to ensure data persistence
    this.setupAutoSave()
  }

  setupAutoSave() {
    // Save data before page unload
    window.addEventListener("beforeunload", () => {
      this.saveAllData()
    })
    
    // Periodic save every 30 seconds
    setInterval(() => {
      this.saveAllData()
    }, 30000)
  }

  async saveAllData() {
    // Ensure all data is saved
    const products = await this.getProducts()
    const movements = await this.getMovements()
    localStorage.setItem(this.PRODUCTS_KEY, JSON.stringify(products))
    localStorage.setItem(this.MOVEMENTS_KEY, JSON.stringify(movements))
  }

  initializeData() {
    if (!localStorage.getItem(this.PRODUCTS_KEY)) {
      const sampleProducts = [
        {
          id: 1,
          name: "أقلام حبر أزرق",
          sku: "PEN-001",
          category: "أدوات مكتبية",
          quantity: 150,
          minQuantity: 50,
          unit: "قطعة",
          price: 5,
          warehouse: "المخزن الأول",
          createdAt: "2025-01-01T10:30:00",
          createdBy: "Mohamed Tarek",
        },
        {
          id: 2,
          name: "دفاتر ملونة",
          sku: "NOTE-002",
          category: "مستلزمات مكتبية",
          quantity: 80,
          minQuantity: 30,
          unit: "قطعة",
          price: 15,
          warehouse: "المخزن الأول",
          createdAt: "2025-01-02T14:20:00",
          createdBy: "Employee Two",
        },
        {
          id: 3,
          name: "قماش قطني",
          sku: "FAB-003",
          category: "الأقمشة",
          quantity: 200,
          minQuantity: 100,
          unit: "متر",
          price: 25,
          warehouse: "المخزن الثاني",
          createdAt: "2025-01-03T09:15:00",
          createdBy: "Mohamed Tarek",
        },
        {
          id: 4,
          name: "لعبة منتسوري",
          sku: "MON-004",
          category: "المنتسوري",
          quantity: 45,
          minQuantity: 20,
          unit: "قطعة",
          price: 120,
          warehouse: "المخزن الثالث",
          createdAt: "2025-01-04T11:45:00",
          createdBy: "Employee Two",
        },
        {
          id: 5,
          name: "لوح فوم",
          sku: "FOAM-005",
          category: "الفوم",
          quantity: 60,
          minQuantity: 25,
          unit: "قطعة",
          price: 35,
          warehouse: "المخزن الثاني",
          createdAt: "2025-01-05T16:00:00",
          createdBy: "Mohamed Tarek",
        },
      ]
      localStorage.setItem(this.PRODUCTS_KEY, JSON.stringify(sampleProducts))
    }

    if (!localStorage.getItem(this.MOVEMENTS_KEY)) {
      const sampleMovements = [
        {
          id: 1,
          productId: 1,
          productName: "أقلام حبر أزرق",
          type: "in",
          quantity: 100,
          date: "2025-01-06T10:30:00",
          user: "Mohamed Tarek",
          notes: "استلام من المورد الرئيسي",
          warehouse: "المخزن الأول",
        },
        {
          id: 2,
          productId: 2,
          productName: "دفاتر ملونة",
          type: "out",
          quantity: 20,
          date: "2025-01-06T14:15:00",
          user: "Employee Two",
          notes: "صرف للعملاء",
          warehouse: "المخزن الأول",
        },
      ]
      localStorage.setItem(this.MOVEMENTS_KEY, JSON.stringify(sampleMovements))
    }
  }

  // Products CRUD
  async getProducts() {
    return JSON.parse(localStorage.getItem(this.PRODUCTS_KEY) || "[]")
  }

  async getProduct(id) {
    const products = await this.getProducts()
    return products.find((p) => p.id === id)
  }

  async addProduct(product) {
    const products = await this.getProducts()
    const user = typeof auth !== 'undefined' && auth.getUser ? auth.getUser() : null
    const newProduct = {
      ...product,
      id: Date.now(),
      createdAt: new Date().toISOString(),
      createdBy: user?.name || "User",
      warehouse: product.warehouse || "المخزن الأول",
      image: product.image || null, // إضافة الصورة
    }
    products.push(newProduct)
    localStorage.setItem(this.PRODUCTS_KEY, JSON.stringify(products))
    // Save immediately
    await this.saveAllData()
    return newProduct
  }

  async updateProduct(id, updates) {
    const products = await this.getProducts()
    const index = products.findIndex((p) => p.id === id)
    if (index !== -1) {
      const user = typeof auth !== 'undefined' && auth.getUser ? auth.getUser() : null
      products[index] = {
        ...products[index],
        ...updates,
        updatedAt: new Date().toISOString(),
        updatedBy: user?.name || "مستخدم",
      }
      localStorage.setItem(this.PRODUCTS_KEY, JSON.stringify(products))
      // Save immediately
      await this.saveAllData()
      return products[index]
    }
    return null
  }

  async deleteProduct(id) {
    const products = await this.getProducts()
    const filtered = products.filter((p) => p.id !== id)
    localStorage.setItem(this.PRODUCTS_KEY, JSON.stringify(filtered))
    // Save immediately
    await this.saveAllData()
  }

  // Stock Movements
  async getMovements() {
    return JSON.parse(localStorage.getItem(this.MOVEMENTS_KEY) || "[]")
  }

  async addMovement(movement) {
    const movements = await this.getMovements()
    const user = typeof auth !== 'undefined' && auth.getUser ? auth.getUser() : null
    const newMovement = {
      ...movement,
      id: Date.now(),
      date: new Date().toISOString(),
      user: user?.name || "User",
      warehouse: movement.warehouse || "المخزن الأول",
    }
    movements.unshift(newMovement)
    localStorage.setItem(this.MOVEMENTS_KEY, JSON.stringify(movements))

    // Update product quantity based on warehouse
    if (movement.type === "in" && movement.quantity) {
      await this.updateProductQuantity(movement.productId, movement.quantity, movement.warehouse)
    } else if (movement.type === "out" && movement.quantity) {
      await this.updateProductQuantity(movement.productId, -movement.quantity, movement.warehouse)
    } else if (movement.type === "adjust" && movement.newQuantity !== undefined) {
      const product = await this.getProduct(movement.productId)
      if (product) {
        await this.updateProduct(movement.productId, { 
          quantity: movement.newQuantity,
          warehouse: movement.warehouse || product.warehouse
        })
      }
    }

    // Save all data immediately to ensure persistence
    await this.saveAllData()
    
    // Also trigger storage event to notify other tabs
    window.dispatchEvent(new Event('storage'))

    return newMovement
  }

  async updateMovement(movementId, updates) {
    const movements = await this.getMovements()
    const index = movements.findIndex((m) => m.id === movementId)
    if (index !== -1) {
      const oldMovement = movements[index]
      
      // إلغاء التأثير القديم على المخزون
      if (oldMovement.type === "in" && oldMovement.quantity) {
        await this.updateProductQuantity(oldMovement.productId, -oldMovement.quantity, oldMovement.warehouse)
      } else if (oldMovement.type === "out" && oldMovement.quantity) {
        await this.updateProductQuantity(oldMovement.productId, oldMovement.quantity, oldMovement.warehouse)
      } else if (oldMovement.type === "adjust" && oldMovement.newQuantity !== undefined) {
        const product = await this.getProduct(oldMovement.productId)
        if (product) {
          // إرجاع الكمية للقيمة القديمة قبل الجرد
          const quantityBeforeAdjust = product.quantity - (oldMovement.newQuantity - (product.quantity - oldMovement.quantity))
          await this.updateProduct(oldMovement.productId, { 
            quantity: product.quantity,
            warehouse: oldMovement.warehouse || product.warehouse
          })
        }
      }
      
      // تحديث الحركة
      movements[index] = {
        ...movements[index],
        ...updates,
        date: updates.date || movements[index].date,
      }
      localStorage.setItem(this.MOVEMENTS_KEY, JSON.stringify(movements))
      
      // تطبيق التأثير الجديد على المخزون
      const newMovement = movements[index]
      if (newMovement.type === "in" && newMovement.quantity) {
        await this.updateProductQuantity(newMovement.productId, newMovement.quantity, newMovement.warehouse)
      } else if (newMovement.type === "out" && newMovement.quantity) {
        await this.updateProductQuantity(newMovement.productId, -newMovement.quantity, newMovement.warehouse)
      } else if (newMovement.type === "adjust" && newMovement.newQuantity !== undefined) {
        const product = await this.getProduct(newMovement.productId)
        if (product) {
          await this.updateProduct(newMovement.productId, { 
            quantity: newMovement.newQuantity,
            warehouse: newMovement.warehouse || product.warehouse
          })
        }
      }
      
      await this.saveAllData()
      window.dispatchEvent(new Event('storage'))
      return movements[index]
    }
    return null
  }

  async deleteMovement(movementId) {
    const movements = await this.getMovements()
    const movement = movements.find((m) => m.id === movementId)
    if (!movement) return false
    
    // إلغاء التأثير على المخزون
    if (movement.type === "in" && movement.quantity) {
      await this.updateProductQuantity(movement.productId, -movement.quantity, movement.warehouse)
    } else if (movement.type === "out" && movement.quantity) {
      await this.updateProductQuantity(movement.productId, movement.quantity, movement.warehouse)
    } else if (movement.type === "adjust") {
      // في حالة الجرد، نحتاج إلى إعادة الكمية للقيمة قبل الجرد
      // لكن هذا معقد، لذلك سنتركه بسيطاً - يمكن تحسينه لاحقاً
    }
    
    const filtered = movements.filter((m) => m.id !== movementId)
    localStorage.setItem(this.MOVEMENTS_KEY, JSON.stringify(filtered))
    await this.saveAllData()
    window.dispatchEvent(new Event('storage'))
    return true
  }

  async getMovement(id) {
    const movements = await this.getMovements()
    return movements.find((m) => m.id === id)
  }

  async updateProductQuantity(productId, quantityChange, warehouse = null) {
    const product = await this.getProduct(productId)
    if (product) {
      // Update quantity - warehouse matching is handled in the UI
      const newQuantity = Math.max(0, product.quantity + quantityChange)
      const updateData = { quantity: newQuantity }
      if (warehouse && (!product.warehouse || product.warehouse === warehouse)) {
        updateData.warehouse = warehouse
      }
      await this.updateProduct(productId, updateData)
    }
  }

  // Statistics
  async getStats() {
    const products = await this.getProducts()
    const totalProducts = products.length
    const totalValue = products.reduce((sum, p) => sum + p.quantity * p.price, 0)
    const lowStockCount = products.filter((p) => p.quantity > 0 && p.quantity <= p.minQuantity).length
    const outOfStockCount = products.filter((p) => p.quantity === 0).length

    return {
      totalProducts,
      totalValue,
      lowStockCount,
      outOfStockCount,
    }
  }

  async getLowStockProducts() {
    const products = await this.getProducts()
    return products.filter((p) => p.quantity <= p.minQuantity).sort((a, b) => a.quantity - b.quantity)
  }

  async getOutOfStockProducts() {
    const products = await this.getProducts()
    return products.filter((p) => p.quantity === 0)
  }

  async getRecentMovements(limit = 10) {
    const movements = await this.getMovements()
    return movements.slice(0, limit)
  }

  // Analytics
  async getMostMovedProducts(limit = 5) {
    const movements = await this.getMovements()
    const productMovements = {}

    movements.forEach((m) => {
      if (!productMovements[m.productId]) {
        productMovements[m.productId] = {
          productId: m.productId,
          productName: m.productName,
          totalQuantity: 0,
          outQuantity: 0,
        }
      }
      if (m.type === "out") {
        productMovements[m.productId].totalQuantity += m.quantity
        productMovements[m.productId].outQuantity += m.quantity
      }
    })

    return Object.values(productMovements)
      .sort((a, b) => b.outQuantity - a.outQuantity)
      .slice(0, limit)
  }
}

const storage = new StorageSystem()
