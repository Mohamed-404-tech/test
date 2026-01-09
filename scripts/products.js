// Check authentication
auth.requireAuth()

// Update user info in sidebar
const user = auth.getUser()
if (user) {
  document.getElementById("userName").textContent = user.name || "مستخدم"
  const userRoleElement = document.getElementById("userRole")
  userRoleElement.textContent = user.role || "مستخدم"
  
  // إضافة class حسب الدور للتمييز البصري
  userRoleElement.className = "user-role"
  const userRole = user.role || ""
  if (userRole === "مودير" || userRole.toLowerCase() === "moderator") {
    userRoleElement.classList.add("role-moderator")
  } else if (userRole === "مدير" || userRole === "Manager" || userRole.toLowerCase() === "manager") {
    userRoleElement.classList.add("role-admin")
  }
  
  // إظهار رابط الصلاحيات والمستخدمين للمدير فقط
  if (auth.hasPermission("all")) {
    const permissionsLink = document.getElementById("permissionsLink")
    const usersLink = document.getElementById("usersLink")
    if (permissionsLink) {
      permissionsLink.style.display = "flex"
    }
    if (usersLink) {
      usersLink.style.display = "flex"
    }
  }
}

// Check permissions
const canAdd = auth.canAddProduct()
const canEdit = auth.canEditProduct()
const canDelete = auth.canDeleteProduct()

// Hide/show buttons based on permissions
if (!canAdd) {
  const addBtn = document.getElementById("addProductBtn")
  if (addBtn) addBtn.style.display = "none"
}

// Logout
document.getElementById("logoutBtn").addEventListener("click", () => {
  auth.logout()
})

// Modal management
const modal = document.getElementById("productModal")
const addProductBtn = document.getElementById("addProductBtn")
const closeModal = document.getElementById("closeModal")
const cancelBtn = document.getElementById("cancelBtn")
const productForm = document.getElementById("productForm")
const modalTitle = document.getElementById("modalTitle")
const imageInput = document.getElementById("productImage")
const imagePreview = document.getElementById("imagePreview")
const previewImg = document.getElementById("previewImg")
const removeImageBtn = document.getElementById("removeImage")
const imageDataInput = document.getElementById("productImageData")
let editingProductId = null

// Image upload handler
imageInput.addEventListener("change", (e) => {
  const file = e.target.files[0]
  if (file) {
    const reader = new FileReader()
    reader.onload = (event) => {
      const imageData = event.target.result
      imageDataInput.value = imageData
      previewImg.src = imageData
      imagePreview.style.display = "block"
    }
    reader.readAsDataURL(file)
  }
})

// Remove image
removeImageBtn.addEventListener("click", () => {
  imageInput.value = ""
  imageDataInput.value = ""
  imagePreview.style.display = "none"
  previewImg.src = ""
})

// Open modal for adding product
if (addProductBtn) {
  addProductBtn.addEventListener("click", () => {
    if (!canAdd) {
      alert("ليس لديك صلاحية لإضافة أصناف")
      return
    }
    modalTitle.textContent = "إضافة صنف جديد"
    productForm.reset()
    imagePreview.style.display = "none"
    imageDataInput.value = ""
    editingProductId = null
    modal.classList.add("active")
  })
}

// Close modal
function closeProductModal() {
  modal.classList.remove("active")
  productForm.reset()
  imagePreview.style.display = "none"
  imageDataInput.value = ""
  editingProductId = null
}

closeModal.addEventListener("click", closeProductModal)
cancelBtn.addEventListener("click", closeProductModal)

// Close modal when clicking outside
modal.addEventListener("click", (e) => {
  if (e.target === modal) {
    closeProductModal()
  }
})

// Form submission
productForm.addEventListener("submit", (e) => {
  e.preventDefault()

  if (editingProductId && !canEdit) {
    alert("ليس لديك صلاحية لتعديل الأصناف")
    return
  }

  if (!editingProductId && !canAdd) {
    alert("ليس لديك صلاحية لإضافة أصناف")
    return
  }

  const productData = {
    name: document.getElementById("productName").value,
    sku: document.getElementById("productSKU").value,
    category: document.getElementById("productCategory").value,
    quantity: Number.parseInt(document.getElementById("productQuantity").value),
    minQuantity: Number.parseInt(document.getElementById("productMinQuantity").value),
    unit: document.getElementById("productUnit").value,
    price: Number.parseFloat(document.getElementById("productPrice").value),
    warehouse: document.getElementById("productWarehouse").value,
    image: imageDataInput.value || null,
  }

  if (editingProductId) {
    storage.updateProduct(editingProductId, productData)
    showNotification("تم تحديث الصنف بنجاح", "success")
  } else {
    storage.addProduct(productData)
    showNotification("تم إضافة الصنف بنجاح", "success")
  }

  closeProductModal()
  loadProducts()
})

// Show notification function
function showNotification(message, type = "info") {
  const notification = document.createElement("div")
  notification.className = `notification notification-${type}`
  notification.textContent = message
  document.body.appendChild(notification)
  
  setTimeout(() => {
    notification.classList.add("show")
  }, 100)
  
  setTimeout(() => {
    notification.classList.remove("show")
    setTimeout(() => notification.remove(), 300)
  }, 3000)
}

// Load and display products
function loadProducts(searchTerm = "") {
  let products = storage.getProducts()

  // Filter by search term
  if (searchTerm) {
    const term = searchTerm.toLowerCase()
    products = products.filter(
      (p) =>
        p.name.toLowerCase().includes(term) ||
        p.sku.toLowerCase().includes(term) ||
        p.category.toLowerCase().includes(term),
    )
  }

  const tbody = document.getElementById("productsTableBody")

  if (products.length === 0) {
    tbody.innerHTML = `
      <tr>
        <td colspan="9" class="empty-state">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <circle cx="11" cy="11" r="8"></circle>
            <path d="M21 21l-4.35-4.35"></path>
          </svg>
          <p>لا توجد أصناف ${searchTerm ? "مطابقة للبحث" : "حالياً"}</p>
        </td>
      </tr>
    `
    return
  }

  tbody.innerHTML = products
    .map((product) => {
      const date = new Date(product.createdAt)
      const formattedDate = date.toLocaleDateString("ar-EG", {
        year: "numeric",
        month: "short",
        day: "numeric",
      })
      const formattedTime = date.toLocaleTimeString("ar-EG", {
        hour: "2-digit",
        minute: "2-digit",
      })

      let statusBadge
      if (product.quantity === 0) {
        statusBadge = '<span class="badge badge-danger">منتهي</span>'
      } else if (product.quantity <= product.minQuantity) {
        statusBadge = '<span class="badge badge-warning">ناقص</span>'
      } else {
        statusBadge = '<span class="badge badge-success">متوفر</span>'
      }

      const imageDisplay = product.image
        ? `<img src="${product.image}" alt="${product.name}" style="width: 60px; height: 60px; object-fit: cover; border-radius: 8px; border: 1px solid var(--color-border);">`
        : `<div style="width: 60px; height: 60px; background: var(--color-bg); border-radius: 8px; display: flex; align-items: center; justify-content: center; color: var(--color-text-secondary); font-size: 24px;">📦</div>`

      const actionButtons = `
        ${canEdit ? `<button class="btn btn-sm btn-secondary" onclick="editProduct(${product.id})">تعديل</button>` : ""}
        ${canDelete ? `<button class="btn btn-sm btn-danger" onclick="deleteProduct(${product.id}, '${product.name}')">حذف</button>` : ""}
      `

      return `
      <tr>
        <td>${imageDisplay}</td>
        <td>
          <strong>${product.name}</strong><br>
          <small style="color: var(--color-text-secondary);">${product.sku}</small>
        </td>
        <td>${product.category}</td>
        <td>${product.quantity} ${product.unit}</td>
        <td><strong>${product.price.toLocaleString("ar-EG")} ج.م</strong></td>
        <td><span class="badge badge-success">${product.warehouse || "غير محدد"}</span></td>
        <td>${statusBadge}</td>
        <td>
          <div>${formattedDate}</div>
          <small style="color: var(--color-text-secondary);">${formattedTime}</small>
          <br>
          <small style="color: var(--color-text-secondary);">بواسطة: ${product.createdBy}</small>
        </td>
        <td>
          ${actionButtons}
        </td>
      </tr>
    `
    })
    .join("")
}

// Edit product
window.editProduct = (id) => {
  if (!canEdit) {
    alert("ليس لديك صلاحية لتعديل الأصناف")
    return
  }

  const product = storage.getProduct(id)
  if (!product) return

  modalTitle.textContent = "تعديل الصنف"
  document.getElementById("productName").value = product.name
  document.getElementById("productSKU").value = product.sku
  document.getElementById("productCategory").value = product.category
  document.getElementById("productQuantity").value = product.quantity
  document.getElementById("productMinQuantity").value = product.minQuantity
  document.getElementById("productUnit").value = product.unit
  document.getElementById("productPrice").value = product.price
  document.getElementById("productWarehouse").value = product.warehouse || ""

  if (product.image) {
    imageDataInput.value = product.image
    previewImg.src = product.image
    imagePreview.style.display = "block"
  } else {
    imagePreview.style.display = "none"
    imageDataInput.value = ""
  }

  editingProductId = id
  modal.classList.add("active")
}

// Delete product
window.deleteProduct = (id, name) => {
  if (!canDelete) {
    alert("ليس لديك صلاحية لحذف الأصناف")
    return
  }

  if (confirm(`هل أنت متأكد من حذف الصنف "${name}"؟\n\nلن تتمكن من التراجع عن هذا الإجراء.`)) {
    storage.deleteProduct(id)
    loadProducts()
  }
}

// Search functionality
const searchInput = document.getElementById("searchInput")
searchInput.addEventListener("input", (e) => {
  loadProducts(e.target.value)
})

// Listen for storage changes
window.addEventListener('storage', () => {
  loadProducts()
})

// Periodic refresh
setInterval(() => {
  loadProducts()
}, 10000)

// Smooth page transitions
document.addEventListener("DOMContentLoaded", () => {
  document.body.style.opacity = "0"
  setTimeout(() => {
    document.body.style.transition = "opacity 0.3s ease"
    document.body.style.opacity = "1"
  }, 10)
})

// Initial load
loadProducts()
