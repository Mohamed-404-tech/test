// Export and Import Functions

// Export to Excel (CSV format)
function exportToExcel(data, filename = "data") {
  if (!data || data.length === 0) {
    alert("لا توجد بيانات للتصدير")
    return
  }

  // Get headers
  const headers = Object.keys(data[0])
  
  // Create CSV content
  let csv = "\uFEFF" // BOM for UTF-8
  csv += headers.join(",") + "\n"
  
  data.forEach(row => {
    const values = headers.map(header => {
      const value = row[header] || ""
      // Escape commas and quotes
      if (typeof value === "string" && (value.includes(",") || value.includes('"'))) {
        return `"${value.replace(/"/g, '""')}"`
      }
      return value
    })
    csv += values.join(",") + "\n"
  })

  // Create blob and download
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" })
  const link = document.createElement("a")
  const url = URL.createObjectURL(blob)
  link.setAttribute("href", url)
  link.setAttribute("download", `${filename}_${new Date().toISOString().split("T")[0]}.csv`)
  link.style.visibility = "hidden"
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
}

// Export to PDF (using browser print)
function exportToPDF(elementId, filename = "report") {
  const element = document.getElementById(elementId) || document.body
  const originalContent = document.body.innerHTML
  
  // Create print window
  const printWindow = window.open("", "_blank")
  printWindow.document.write(`
    <!DOCTYPE html>
    <html dir="rtl" lang="ar">
    <head>
      <meta charset="UTF-8">
      <title>${filename}</title>
      <style>
        @import url("https://fonts.googleapis.com/css2?family=Tajawal:wght@400;600;700&display=swap");
        body {
          font-family: "Tajawal", sans-serif;
          direction: rtl;
          padding: 20px;
          background: white;
          color: #000;
        }
        table {
          width: 100%;
          border-collapse: collapse;
          margin: 20px 0;
        }
        th, td {
          border: 1px solid #ddd;
          padding: 8px;
          text-align: right;
        }
        th {
          background-color: #4a5568;
          color: white;
          font-weight: bold;
        }
        @media print {
          @page {
            margin: 1cm;
          }
        }
      </style>
    </head>
    <body>
      ${element.innerHTML}
    </body>
    </html>
  `)
  
  printWindow.document.close()
  setTimeout(() => {
    printWindow.print()
  }, 250)
}

// Import from Excel (CSV)
function importFromExcel(file, callback) {
  if (!file) {
    alert("الرجاء اختيار ملف")
    return
  }

  const reader = new FileReader()
  reader.onload = function(e) {
    try {
      const text = e.target.result
      // Remove BOM if present
      const cleanText = text.replace(/^\uFEFF/, "")
      const lines = cleanText.split("\n").filter(line => line.trim())
      
      if (lines.length < 2) {
        alert("الملف فارغ أو غير صحيح")
        return
      }

      // Parse headers
      const headers = lines[0].split(",").map(h => h.trim().replace(/^"|"$/g, ""))
      
      // Parse data rows
      const data = []
      for (let i = 1; i < lines.length; i++) {
        const values = parseCSVLine(lines[i])
        if (values.length === headers.length) {
          const row = {}
          headers.forEach((header, index) => {
            row[header] = values[index] || ""
          })
          data.push(row)
        }
      }

      if (callback) {
        callback(data)
      }
    } catch (error) {
      alert("حدث خطأ أثناء قراءة الملف: " + error.message)
    }
  }
  
  reader.readAsText(file, "UTF-8")
}

// Parse CSV line (handles quoted values)
function parseCSVLine(line) {
  const values = []
  let current = ""
  let inQuotes = false
  
  for (let i = 0; i < line.length; i++) {
    const char = line[i]
    
    if (char === '"') {
      if (inQuotes && line[i + 1] === '"') {
        current += '"'
        i++ // Skip next quote
      } else {
        inQuotes = !inQuotes
      }
    } else if (char === "," && !inQuotes) {
      values.push(current.trim())
      current = ""
    } else {
      current += char
    }
  }
  values.push(current.trim())
  
  return values
}

// Export products to Excel
function exportProducts() {
  const products = storage.getProducts()
  if (products.length === 0) {
    alert("لا توجد أصناف للتصدير")
    return
  }

  const exportData = products.map(p => ({
    "اسم الصنف": p.name,
    "رمز الصنف (SKU)": p.sku,
    "التصنيف": p.category,
    "المخزن": p.warehouse || "غير محدد",
    "الكمية": p.quantity,
    "الحد الأدنى": p.minQuantity,
    "وحدة القياس": p.unit,
    "السعر": p.price,
    "تاريخ الإضافة": new Date(p.createdAt).toLocaleDateString("ar-EG"),
    "تم الإنشاء بواسطة": p.createdBy
  }))

  exportToExcel(exportData, "الأصناف")
  showNotification("تم تصدير الأصناف بنجاح", "success")
}

// Import products from Excel
function importProducts(file) {
  importFromExcel(file, (data) => {
    if (!confirm(`تم العثور على ${data.length} صنف. هل تريد استيرادها؟`)) {
      return
    }

    let imported = 0
    let errors = 0

    data.forEach(row => {
      try {
        const product = {
          name: row["اسم الصنف"] || row["الاسم"] || "",
          sku: row["رمز الصنف (SKU)"] || row["SKU"] || row["الرمز"] || "",
          category: row["التصنيف"] || row["الفئة"] || "أخرى",
          warehouse: row["المخزن"] || "المخزن الأول",
          quantity: parseInt(row["الكمية"] || row["العدد"] || "0") || 0,
          minQuantity: parseInt(row["الحد الأدنى"] || row["الحد_الأدنى"] || "0") || 0,
          unit: row["وحدة القياس"] || row["الوحدة"] || "قطعة",
          price: parseFloat(row["السعر"] || row["الثمن"] || "0") || 0,
          image: null
        }

        if (product.name && product.sku) {
          storage.addProduct(product)
          imported++
        } else {
          errors++
        }
      } catch (error) {
        errors++
      }
    })

    showNotification(`تم استيراد ${imported} صنف بنجاح${errors > 0 ? `، ${errors} خطأ` : ""}`, imported > 0 ? "success" : "danger")
    
    // Reload if on products page
    if (typeof loadProducts === "function") {
      loadProducts()
    }
  })
}

// Export movements to Excel
function exportMovements() {
  const movements = storage.getMovements()
  if (movements.length === 0) {
    alert("لا توجد حركات للتصدير")
    return
  }

  const exportData = movements.map(m => ({
    "التاريخ": new Date(m.date).toLocaleDateString("ar-EG"),
    "الصنف": m.productName,
    "المخزن": m.warehouse || "غير محدد",
    "النوع": m.type === "in" ? "استلام" : m.type === "out" ? "صرف" : "جرد",
    "الكمية": m.quantity,
    "من أخذ (للمصروف)": m.takenFrom || "-",
    "من أدخل (للاستلام)": m.receivedFrom || "-",
    "المستخدم": m.user,
    "الملاحظات": m.notes || ""
  }))

  exportToExcel(exportData, "الحركات")
  showNotification("تم تصدير الحركات بنجاح", "success")
}

// Show notification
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
