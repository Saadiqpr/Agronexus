document.addEventListener('DOMContentLoaded', function () {
    setupSmoothScrolling();
    setupNavState();
    setupScrollReveal();
    animateCounters();
    setupMobileNavClose();
});

function setupSmoothScrolling() {
    const links = document.querySelectorAll('a[href^="#"]');

    links.forEach(function (link) {
        link.addEventListener('click', function (event) {
            const targetId = this.getAttribute('href');
            const targetElement = document.querySelector(targetId);

            if (!targetElement) {
                return;
            }

            event.preventDefault();
            targetElement.scrollIntoView({ behavior: 'smooth', block: 'start' });
        });
    });
}

function setupNavState() {
    const currentPath = window.location.pathname.split('/').pop() || 'index.html';
    const navLinks = document.querySelectorAll('.navbar .nav-link, .navbar .dropdown-item');

    navLinks.forEach(function (link) {
        const linkPath = link.getAttribute('href');
        if (!linkPath) {
            return;
        }

        if (linkPath === currentPath || (currentPath === '' && linkPath === 'index.html')) {
            link.classList.add('active');
        }
    });
}

function setupScrollReveal() {
    const revealElements = document.querySelectorAll('.fade-in-up, .fade-in-down, .fade-in-left, .fade-in-right, .zoom-in, .reveal-on-scroll');

    if (!('IntersectionObserver' in window)) {
        revealElements.forEach(function (element) {
            element.classList.add('is-visible');
        });
        return;
    }

    const observer = new IntersectionObserver(function (entries, observerInstance) {
        entries.forEach(function (entry) {
            if (entry.isIntersecting) {
                entry.target.classList.add('is-visible');
                observerInstance.unobserve(entry.target);
            }
        });
    }, {
        threshold: 0.15
    });

    revealElements.forEach(function (element) {
        element.classList.add('reveal-ready');
        observer.observe(element);
    });
}

function animateCounters() {
    const counters = document.querySelectorAll('.num[data-target]');

    counters.forEach(function (element) {
        const target = Number(element.getAttribute('data-target'));
        let currentValue = 0;
        const increment = Math.max(1, Math.floor(target / 60));

        const timer = setInterval(function () {
            currentValue += increment;

            if (currentValue >= target) {
                element.textContent = target;
                clearInterval(timer);
                return;
            }

            element.textContent = currentValue;
        }, 16);
    });
}

function setupMobileNavClose() {
    const navLinks = document.querySelectorAll('.navbar .nav-link, .navbar .dropdown-item');
    const navbarCollapse = document.querySelector('.navbar-collapse');

    if (!navbarCollapse || !window.bootstrap || !bootstrap.Collapse) {
        return;
    }

    navLinks.forEach(function (link) {
        link.addEventListener('click', function () {
            if (window.getComputedStyle(document.querySelector('.navbar-toggler')).display !== 'none') {
                const collapseInstance = bootstrap.Collapse.getInstance(navbarCollapse) || new bootstrap.Collapse(navbarCollapse, { toggle: false });
                collapseInstance.hide();
            }
        });
    });
}
