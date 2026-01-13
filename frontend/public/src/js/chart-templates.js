// ===============================================
// Helper untuk parsing JSON dari data-attribute
// ===============================================
function parseDataAttr(el, name, fallback) {
    const v = el.getAttribute(name);
    try { return v ? JSON.parse(v) : fallback; } catch (e) { return fallback; }
}

// ===============================================
// Chart.js creators (Line, Bar, Pie)
// ===============================================

function createLineChart(ctx, labels, values) {
    return new Chart(ctx, {
        type: 'line',
        data: {
            labels,
            datasets: [{
                label: 'Nilai',
                data: values,
                borderColor: '#003D7A', // Warna BPS Primary
                backgroundColor: 'rgba(0, 61, 122, 0.15)',
                fill: true,
                tension: 0.4
            }]
        },
        options: { responsive: true, maintainAspectRatio: false }
    });
}

function createBarChart(ctx, labels, values) {
    return new Chart(ctx, {
        type: 'bar',
        data: {
            labels,
            datasets: [{
                label: 'Jumlah',
                data: values,
                backgroundColor: '#003D7A' // Warna BPS Primary
            }]
        },
        options: { responsive: true, maintainAspectRatio: false }
    });
}

function createPieChart(ctx, labels, values) {
    const pieColors = ['#003D7A', '#4CAF50', '#FF9800', '#9C27B0', '#A8A8A8'];
    return new Chart(ctx, {
        type: 'pie',
        data: {
            labels,
            datasets: [{
                data: values,
                backgroundColor: values.map((_, i) => pieColors[i % pieColors.length])
            }]
        },
        options: { responsive: true, maintainAspectRatio: false }
    });
}

// ===============================================
// Leaflet Choropleth Helpers
// ===============================================

// Fungsi color scale (misal: Hijau/Rendah → Merah/Tinggi)
function colorScale(t) {
    // t = 0 (min) to 1 (max)
    const r = Math.round(255 * t); // Red component increases
    const g = Math.round(200 * (1 - t)); // Green component decreases
    const b = 0;
    return `rgb(${r},${g},${b})`;
}

// ===============================================
// Leaflet Choropleth (polygon fill style)
// ===============================================
async function createChoroplethPolygons(el, geoUrl, valueProp) {
    if (!window.L) return console.warn('Leaflet belum dimuat');

    // Set view ke sekitar NTT (Contoh koordinat: -9.5, 122.5)
    const map = L.map(el, { minZoom: 7 }).setView([-9.5, 122.5], 7);
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '© OpenStreetMap contributors'
    }).addTo(map);

    try {
        const res = await fetch(geoUrl);
        if (!res.ok) throw new Error("GeoJSON tidak ditemukan atau gagal dimuat.");

        const geo = await res.json();

        // 1. Ambil nilai dan tentukan min/max
        const values = geo.features.map(f => (f.properties ? .[valueProp]) || 0);
        const min = Math.min(...values);
        const max = Math.max(...values);

        const getColor = v => {
            if (max === min) return '#ccc';
            const t = (v - min) / (max - min);
            return colorScale(t);
        };

        // 2. Gaya Polygon dan Popup
        const layer = L.geoJSON(geo, {
            style: feature => {
                const v = feature.properties ? .[valueProp] || 0;
                return {
                    fillColor: getColor(v),
                    weight: 1,
                    opacity: 1,
                    color: 'white',
                    fillOpacity: 0.8
                };
            },
            onEachFeature: (feature, layer) => {
                const name = feature.properties ? .name || feature.properties ? .NAMOBJ || 'N/A';
                const v = feature.properties ? .[valueProp] || 0;
                layer.bindPopup(`<strong>${name}</strong><br>${valueProp}: ${v}`);
            }
        }).addTo(map);

        // 3. Zoom ke batas data GeoJSON (jika valid)
        if (layer.getBounds().isValid()) map.fitBounds(layer.getBounds());
    } catch (err) {
        console.error('Gagal memuat GeoJSON atau merender peta:', err);
        el.innerHTML = '<div class="text-red-500 p-5">Gagal menampilkan peta. Cek jalur GeoJSON dan data.</div>';
    }
}


// ===============================================
// Auto initializer
// ===============================================
document.addEventListener('DOMContentLoaded', () => {

    // Clear chart instances lama sebelum merender yang baru
    Chart.instances.forEach(instance => instance.destroy());

    // Line charts
    document.querySelectorAll('canvas.chart-line').forEach(c => {
        createLineChart(
            c.getContext('2d'),
            parseDataAttr(c, 'data-labels', []),
            parseDataAttr(c, 'data-values', [])
        );
    });

    // Bar charts
    document.querySelectorAll('canvas.chart-bar').forEach(c => {
        createBarChart(
            c.getContext('2d'),
            parseDataAttr(c, 'data-labels', []),
            parseDataAttr(c, 'data-values', [])
        );
    });

    // Pie charts
    document.querySelectorAll('canvas.chart-pie').forEach(c => {
        createPieChart(
            c.getContext('2d'),
            parseDataAttr(c, 'data-labels', []),
            parseDataAttr(c, 'data-values', [])
        );
    });

    // Choropleth Map (Polygon Style)
    document.querySelectorAll('.choropleth-map').forEach(el => {
        const url = el.getAttribute('data-geo-url');
        const prop = el.getAttribute('data-value-prop') || 'value';
        const mode = el.getAttribute('data-mode') || 'polygon'; // Hanya menggunakan polygon untuk contoh ini

        if (!url) return console.warn("Elemen Choropleth tidak memiliki 'data-geo-url'.");

        if (mode === 'polygon') {
            createChoroplethPolygons(el, url, prop);
        }
        // Anda dapat menambahkan mode 'circle' di sini jika diinginkan
    });
});