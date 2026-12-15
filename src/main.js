document.addEventListener('DOMContentLoaded', () => {
    const mobileMenuBtn = document.querySelector('.mobile-menu-btn');
    const navLinks = document.querySelector('.nav-links');
    const links = document.querySelectorAll('.nav-links a');

    const closeMobileMenu = () => {
        if (!navLinks || !mobileMenuBtn) return;
        navLinks.classList.remove('active');
        mobileMenuBtn.setAttribute('aria-expanded', 'false');
        const spans = mobileMenuBtn.querySelectorAll('span');
        if (spans.length === 3) {
            spans[0].style.transform = 'none';
            spans[1].style.opacity = '1';
            spans[2].style.transform = 'none';
        }
    };

    if (mobileMenuBtn && navLinks) {
        mobileMenuBtn.setAttribute('aria-expanded', 'false');
        mobileMenuBtn.addEventListener('click', () => {
            const isOpen = navLinks.classList.toggle('active');
            mobileMenuBtn.setAttribute('aria-expanded', String(isOpen));
            const spans = mobileMenuBtn.querySelectorAll('span');
            if (spans.length === 3) {
                spans[0].style.transform = isOpen ? 'rotate(45deg) translate(5px, 5px)' : 'none';
                spans[1].style.opacity = isOpen ? '0' : '1';
                spans[2].style.transform = isOpen ? 'rotate(-45deg) translate(7px, -6px)' : 'none';
            }
        });
    }

    links.forEach(link => link.addEventListener('click', closeMobileMenu));

    // Ensure all sections remain visible immediately (zero scroll-reveal hiding)
    document.querySelectorAll('.fade-in').forEach(el => el.classList.add('visible'));

    // Theme Toggle synced with flash-free <head> initializer
    const themeToggle = document.querySelector('.theme-toggle');
    if (themeToggle) {
        const syncLabel = () => {
            const isDark = document.documentElement.classList.contains('dark-theme');
            themeToggle.textContent = isDark ? 'Light' : 'Dark';
            themeToggle.setAttribute('aria-pressed', String(isDark));
        };
        syncLabel();
        themeToggle.addEventListener('click', () => {
            const isDark = document.documentElement.classList.toggle('dark-theme');
            document.body.classList.toggle('dark-theme', isDark);
            localStorage.setItem('theme', isDark ? 'dark' : 'light');
            syncLabel();
        });
    }
});
