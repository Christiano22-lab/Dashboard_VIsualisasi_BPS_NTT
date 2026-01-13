/**
 * Component Loader for BPS NTT Dashboard
 * Loads header and footer components into pages
 */

async function loadComponent(elementId, componentPath) {
    try {
        const response = await fetch(componentPath);
        if (!response.ok) throw new Error(`Failed to load ${componentPath}`);
        
        const html = await response.text();
        const element = document.getElementById(elementId);
        
        if (element) {
            element.innerHTML = html;
            
            // Execute scripts in the loaded component
            // Script dieksekusi ulang untuk memastikan fungsionalitasnya berjalan di DOM yang baru
            const scripts = element.querySelectorAll('script');
            scripts.forEach(script => {
                const newScript = document.createElement('script');
                // Menggunakan innerHTML lebih andal untuk memindahkan atribut script seperti 'src'
                newScript.innerHTML = script.innerHTML; 
                
                // Salin semua atribut (misalnya 'src')
                for (let i = 0; i < script.attributes.length; i++) {
                    const attr = script.attributes[i];
                    newScript.setAttribute(attr.name, attr.value);
                }

                // Append ke body atau head (body lebih umum untuk script fungsional)
                document.body.appendChild(newScript);
                script.remove(); // Hapus script lama
            });
        }
    } catch (error) {
        console.error(`Error loading component ${componentPath}:`, error);
    }
}

// Load all components when DOM is ready
document.addEventListener('DOMContentLoaded', async function() {
    // Load header
    await loadComponent('header-placeholder', 'components/header.html');
    
    // Load footer
    await loadComponent('footer-placeholder', 'components/footer.html');
});

// Catatan: Bagian 'Export for use in other files' (module.exports) dihapus 
// karena ini adalah script frontend yang dieksekusi secara global.