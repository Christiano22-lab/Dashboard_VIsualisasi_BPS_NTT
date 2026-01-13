// Main JavaScript for BPS NTT Dashboard
// Configuration
const CONFIG = {
  API_BASE_URL: 'http://localhost:8000/api',
  STORAGE_PREFIX: 'bps_ntt_',
};

// Utility Functions
const Utils = {
  // Format number with thousand separator
  formatNumber(num) {
    return num.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ".");
  },

  // Format date
  formatDate(date) {
    const options = { year: 'numeric', month: 'long', day: 'numeric' };
    return new Date(date).toLocaleDateString('id-ID', options);
  },

  // Show notification
  showNotification(message, type = 'info') {
    // Create notification element
    const notification = document.createElement('div');
    notification.className = `fixed top-5 right-5 z-50 px-6 py-4 rounded-lg shadow-lg transform transition-all duration-300 ${
      type === 'success' ? 'bg-green-500' :
      type === 'error' ? 'bg-red-500' :
      type === 'warning' ? 'bg-orange-500' :
      'bg-blue-500'
    } text-white`;
    notification.textContent = message;
    
    document.body.appendChild(notification);
    
    // Animate in
    setTimeout(() => {
      notification.style.transform = 'translateX(0)';
    }, 100);
    
    // Remove after 3 seconds
    setTimeout(() => {
      notification.style.opacity = '0';
      setTimeout(() => notification.remove(), 300);
    }, 3000);
  },

  // Local Storage helpers
  storage: {
    set(key, value) {
      localStorage.setItem(CONFIG.STORAGE_PREFIX + key, JSON.stringify(value));
    },
    get(key) {
      const item = localStorage.getItem(CONFIG.STORAGE_PREFIX + key);
      return item ? JSON.parse(item) : null;
    },
    remove(key) {
      localStorage.removeItem(CONFIG.STORAGE_PREFIX + key);
    },
  },
};

// API Service
const API = {
  async request(endpoint, options = {}) {
    try {
      const response = await fetch(`${CONFIG.API_BASE_URL}${endpoint}`, {
        headers: {
          'Content-Type': 'application/json',
          ...options.headers,
        },
        ...options,
      });
      
      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }
      
      return await response.json();
    } catch (error) {
      console.error('API Error:', error);
      Utils.showNotification('Terjadi kesalahan saat mengambil data', 'error');
      throw error;
    }
  },

  // Get KPI data
  async getKPIData() {
    return this.request('/kpi');
  },

  // Get visualization data
  async getVisualizationData(type, filters = {}) {
    const queryString = new URLSearchParams(filters).toString();
    return this.request(`/visualizations/${type}?${queryString}`);
  },

  // Submit feedback
  async submitFeedback(data) {
    return this.request('/feedback', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  },

  // Login
  async login(credentials) {
    return this.request('/auth/login', {
      method: 'POST',
      body: JSON.stringify(credentials),
    });
  },
};

// Carousel Component
class Carousel {
  constructor(element) {
    this.element = element;
    this.currentSlide = 0;
    this.dots = element.querySelectorAll('.carousel-dot');
    this.prevBtn = element.querySelector('.carousel-prev');
    this.nextBtn = element.querySelector('.carousel-next');
    
    this.init();
  }

  init() {
    if (this.prevBtn) {
      this.prevBtn.addEventListener('click', () => this.prev());
    }
    
    if (this.nextBtn) {
      this.nextBtn.addEventListener('click', () => this.next());
    }
    
    this.dots.forEach((dot, index) => {
      dot.addEventListener('click', () => this.goToSlide(index));
    });
    
    // Auto slide every 5 seconds
    this.autoSlide = setInterval(() => this.next(), 5000);
  }

  prev() {
    this.currentSlide = (this.currentSlide - 1 + this.dots.length) % this.dots.length;
    this.updateDots();
  }

  next() {
    this.currentSlide = (this.currentSlide + 1) % this.dots.length;
    this.updateDots();
  }

  goToSlide(index) {
    this.currentSlide = index;
    this.updateDots();
    clearInterval(this.autoSlide);
    this.autoSlide = setInterval(() => this.next(), 5000);
  }

  updateDots() {
    this.dots.forEach((dot, index) => {
      if (index === this.currentSlide) {
        dot.classList.add('w-6', 'rounded-sm', 'bg-bps-primary');
        dot.classList.remove('w-2', 'rounded-full', 'bg-gray-300');
      } else {
        dot.classList.remove('w-6', 'rounded-sm', 'bg-bps-primary');
        dot.classList.add('w-2', 'rounded-full', 'bg-gray-300');
      }
    });
  }
}

// Form Handler
class FormHandler {
  constructor(formId) {
    this.form = document.getElementById(formId);
    if (this.form) {
      this.init();
    }
  }

  init() {
    this.form.addEventListener('submit', (e) => this.handleSubmit(e));
  }

  async handleSubmit(e) {
    e.preventDefault();
    
    const formData = new FormData(this.form);
    const data = Object.fromEntries(formData.entries());
    
    try {
      // Show loading state
      const submitBtn = this.form.querySelector('button[type="submit"]');
      const originalText = submitBtn.textContent;
      submitBtn.disabled = true;
      submitBtn.textContent = 'Mengirim...';
      
      // Submit data (implement based on form type)
      await this.processForm(data);
      
      // Reset form
      this.form.reset();
      submitBtn.disabled = false;
      submitBtn.textContent = originalText;
      
      Utils.showNotification('Data berhasil dikirim!', 'success');
    } catch (error) {
      console.error('Form submission error:', error);
      Utils.showNotification('Gagal mengirim data', 'error');
    }
  }

  async processForm(data) {
    // Override this method in specific implementations
    console.log('Form data:', data);
  }
}

// Mobile Menu Toggle
class MobileMenu {
  constructor() {
    this.menuBtn = document.querySelector('.mobile-menu-btn');
    this.menu = document.querySelector('.mobile-menu');
    
    if (this.menuBtn && this.menu) {
      this.init();
    }
  }

  init() {
    this.menuBtn.addEventListener('click', () => this.toggle());
  }

  toggle() {
    this.menu.classList.toggle('hidden');
  }
}

// Initialize on DOM ready
document.addEventListener('DOMContentLoaded', () => {
  // Initialize carousel if exists
  const carouselElement = document.querySelector('[data-carousel]');
  if (carouselElement) {
    new Carousel(carouselElement);
  }

  // Initialize mobile menu
  new MobileMenu();

  // Add smooth scroll to all anchor links
  document.querySelectorAll('a[href^="#"]').forEach(anchor => {
    anchor.addEventListener('click', function (e) {
      e.preventDefault();
      const target = document.querySelector(this.getAttribute('href'));
      if (target) {
        target.scrollIntoView({ behavior: 'smooth' });
      }
    });
  });
});

// Export for use in other files
window.BPS = {
  Utils,
  API,
  Carousel,
  FormHandler,
  MobileMenu,
};