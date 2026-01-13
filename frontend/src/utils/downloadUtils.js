import * as XLSX from 'xlsx'
import html2canvas from 'html2canvas'

/**
 * Download data as Excel file (.xlsx)
 */
export function downloadExcel(data, filename) {
  try {
    const { labels, datasets, title, subtitle } = data

    // Create workbook
    const wb = XLSX.utils.book_new()

    // Prepare data for Excel
    const excelData = []

    // Add title and subtitle
    if (title) {
      excelData.push([title])
      excelData.push([]) // Empty row
    }
    if (subtitle) {
      excelData.push([subtitle])
      excelData.push([]) // Empty row
    }

    // Add header row
    const headerRow = ['Periode', ...datasets.map(ds => ds.label)]
    excelData.push(headerRow)

    // Add data rows
    labels.forEach((label, idx) => {
      const row = [label]
      datasets.forEach(dataset => {
        const value = dataset.data[idx]
        row.push(typeof value === 'number' ? value : (value || ''))
      })
      excelData.push(row)
    })

    // Create worksheet from data
    const ws = XLSX.utils.aoa_to_sheet(excelData)

    // Set column widths
    const colWidths = [{ wch: 20 }] // First column (Periode)
    datasets.forEach(() => {
      colWidths.push({ wch: 15 })
    })
    ws['!cols'] = colWidths

    // Add worksheet to workbook
    XLSX.utils.book_append_sheet(wb, ws, 'Data')

    // Generate filename with timestamp
    const timestamp = new Date().toISOString().slice(0, 10)
    const finalFilename = `${filename}_${timestamp}.xlsx`

    // Write and download file
    XLSX.writeFile(wb, finalFilename)

    return { success: true, filename: finalFilename }
  } catch (error) {
    console.error('Error downloading Excel:', error)
    return { success: false, error: error.message }
  }
}

/**
 * Download data as CSV file
 */
export function downloadCSV(data, filename) {
  try {
    const { labels, datasets, title, subtitle } = data

    // Prepare CSV content
    let csvContent = ''

    // Add title and subtitle
    if (title) {
      csvContent += `"${title}"\n\n`
    }
    if (subtitle) {
      csvContent += `"${subtitle}"\n\n`
    }

    // Add header row
    const headerRow = ['Periode', ...datasets.map(ds => ds.label)]
    csvContent += headerRow.map(h => `"${h}"`).join(',') + '\n'

    // Add data rows
    labels.forEach((label, idx) => {
      const row = [label]
      datasets.forEach(dataset => {
        const value = dataset.data[idx]
        row.push(typeof value === 'number' ? value : (value || ''))
      })
      csvContent += row.map(v => `"${v}"`).join(',') + '\n'
    })

    // Create blob and download
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' })
    const link = document.createElement('a')

    // Generate filename with timestamp
    const timestamp = new Date().toISOString().slice(0, 10)
    const finalFilename = `${filename}_${timestamp}.csv`

    if (navigator.msSaveBlob) {
      // IE 10+
      navigator.msSaveBlob(blob, finalFilename)
    } else {
      link.href = URL.createObjectURL(blob)
      link.download = finalFilename
      link.style.display = 'none'
      document.body.appendChild(link)
      link.click()
      document.body.removeChild(link)
      URL.revokeObjectURL(link.href)
    }

    return { success: true, filename: finalFilename }
  } catch (error) {
    console.error('Error downloading CSV:', error)
    return { success: false, error: error.message }
  }
}

/**
 * Download chart as PNG image
 */
export async function downloadChartAsPNG(chartElementSelector, filename, options = {}) {
  try {
    const { chartType, enableLabels } = options
    
    // Find the chart element
    const chartElement = document.querySelector(chartElementSelector)

    if (!chartElement) {
      throw new Error('Chart element not found')
    }

    // For choropleth or pie with labels, toggle labels on before capture
    let chartContainer
    if ((chartType === 'choropleth' || chartType === 'pie') && enableLabels) {
      chartContainer = chartElement.querySelector('.w-full.h-full.relative')
      if (chartContainer && typeof chartContainer._toggleLabels === 'function') {
        chartContainer._toggleLabels(true)
        // Wait for labels to render
        await new Promise(resolve => setTimeout(resolve, 500))
      }
    }

    // Use html2canvas to capture the chart
    const canvas = await html2canvas(chartElement, {
      backgroundColor: '#ffffff',
      scale: 2, // Higher quality
      logging: false,
      useCORS: true,
    })

    // Toggle labels off after capture
    if (chartContainer && typeof chartContainer._toggleLabels === 'function') {
      chartContainer._toggleLabels(false)
    }

    // Convert canvas to blob
    const blob = await new Promise((resolve) => {
      canvas.toBlob(resolve, 'image/png')
    })

    // Create download link
    const link = document.createElement('a')

    // Generate filename with timestamp
    const timestamp = new Date().toISOString().slice(0, 10)
    const finalFilename = `${filename}_${timestamp}.png`

    link.href = URL.createObjectURL(blob)
    link.download = finalFilename
    link.style.display = 'none'
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
    URL.revokeObjectURL(link.href)

    return { success: true, filename: finalFilename }
  } catch (error) {
    console.error('Error downloading chart:', error)
    return { success: false, error: error.message }
  }
}

/**
 * Sanitize filename by removing special characters
 */
export function sanitizeFilename(filename) {
  return filename
    .replace(/[^a-z0-9_\-]/gi, '_')
    .replace(/_{2,}/g, '_')
    .replace(/^_|_$/g, '')
}
