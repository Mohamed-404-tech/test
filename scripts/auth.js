// نظام المصادقة
const AUTH_STORAGE_KEY = "warehouse_auth"

// المستخدمون التجريبيون (يتم استخدامهم فقط إذا لم تكن هناك بيانات محفوظة)
const DEFAULT_USERS = [
  { 
    id: 1, 
    code: "1", 
    password: "24112006", 
    name: "Mohamed Tarek", 
    role: "مدير",
    permissions: ["all"], // جميع الصلاحيات
    email: "hfzbt2006@gmail.com"
  },
  { 
    id: 2, 
    code: "2", 
    password: "234", 
    name: "Employee Two", 
    role: "موظف",
    permissions: ["view", "add_movement", "view_reports"], // صلاحيات محدودة
    email: "2@gmail.com"
  },
]

class AuthSystem {
  constructor() {
    this.currentUser = this.loadUser()
    this.initUsers()
  }

  async initUsers() {
    // تحميل المستخدمين من localStorage
    const storedUsers = localStorage.getItem("warehouse_users")
    if (!storedUsers) {
      localStorage.setItem("warehouse_users", JSON.stringify(DEFAULT_USERS))
    }
  }

  async login(code, password) {
    const normalizedCode = (code || "").trim().replace(/^0+/, "") || code
    
    // تحميل المستخدمين من localStorage
    const storedUsers = localStorage.getItem("warehouse_users")
    const usersList = storedUsers ? JSON.parse(storedUsers) : DEFAULT_USERS
    
    const user = usersList.find((u) => {
      const userCode = (u.code || "").toString()
      const normalizedUserCode = userCode.replace(/^0+/, "") || userCode
      return (userCode === code || normalizedUserCode === normalizedCode) && u.password === password
    })
    if (user) {
      const userData = {
        id: user.id,
        code: user.code,
        name: user.name || "مستخدم",
        role: user.role || "موظف",
        permissions: user.permissions || [],
        email: user.email || ""
      }
      sessionStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(userData))
      this.currentUser = userData
      return { success: true, user: userData }
    }
    return { success: false, message: "كود العامل أو كلمة المرور غير صحيحة" }
  }

  hasPermission(permission) {
    if (!this.currentUser) return false
    if (this.currentUser.permissions.includes("all")) return true
    return this.currentUser.permissions.includes(permission)
  }

  canAddProduct() {
    return this.hasPermission("all") || this.hasPermission("add_product")
  }

  canEditProduct() {
    return this.hasPermission("all") || this.hasPermission("edit_product")
  }

  canDeleteProduct() {
    return this.hasPermission("all") || this.hasPermission("delete_product")
  }

  canViewReports() {
    return this.hasPermission("all") || this.hasPermission("view_reports")
  }

  logout() {
    sessionStorage.removeItem(AUTH_STORAGE_KEY)
    this.currentUser = null
    window.location.href = "index.html"
  }

  loadUser() {
    const userData = sessionStorage.getItem(AUTH_STORAGE_KEY)
    return userData ? JSON.parse(userData) : null
  }

  isAuthenticated() {
    return this.currentUser !== null
  }

  getUser() {
    return this.currentUser
  }

  requireAuth() {
    if (!this.isAuthenticated()) {
      window.location.href = "index.html"
    }
  }
}

const auth = new AuthSystem()
