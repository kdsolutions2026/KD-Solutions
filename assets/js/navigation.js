(function () {
    const header = document.getElementById('header');
    const navToggle = document.getElementById('navToggle');
    const navLinks = document.getElementById('navLinks');

    if (header && navToggle && navLinks) {
        const mobileNav = window.matchMedia('(max-width: 768px)');
        const shouldReduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        const icon = navToggle.querySelector('i');

        function syncScroll() {
            header.classList.toggle('header--scrolled', window.scrollY > 32);
        }

        function setMenu(open) {
            navLinks.classList.toggle('active', open);
            navToggle.setAttribute('aria-expanded', String(open));
            navToggle.setAttribute('aria-label', open ? 'Fechar menu' : 'Abrir menu');
            icon.classList.toggle('fa-bars', !open);
            icon.classList.toggle('fa-times', open);
            header.classList.toggle('header--menu-open', open);
            document.body.classList.toggle('nav-open', open);
        }

        if (mobileNav.matches || window.matchMedia('(pointer: coarse)').matches || shouldReduceMotion) {
            document.body.classList.add('mobile-stable');
        }
        window.addEventListener('scroll', syncScroll, { passive: true });
        mobileNav.addEventListener('change', () => setMenu(false));
        navToggle.addEventListener('click', () => setMenu(!navLinks.classList.contains('active')));
        navLinks.addEventListener('click', (event) => {
            if (event.target.closest('a')) setMenu(false);
        });
        document.addEventListener('keydown', (event) => {
            if (event.key === 'Escape' && navLinks.classList.contains('active')) {
                setMenu(false);
                navToggle.focus();
            }
        });
        syncScroll();
    }

    const filters = document.querySelector('[data-project-filters]');
    if (filters) {
        const buttons = [...filters.querySelectorAll('[data-filter]')];
        const projects = [...document.querySelectorAll('[data-project]')];
        const count = document.querySelector('[data-project-count]');

        filters.hidden = false;
        filters.addEventListener('click', (event) => {
            const button = event.target.closest('[data-filter]');
            if (!button) return;

            const selected = button.dataset.filter;
            for (const item of buttons) {
                item.classList.toggle('active', item === button);
                item.setAttribute('aria-pressed', String(item === button));
            }
            for (const project of projects) {
                project.hidden = selected !== 'todos' && project.dataset.project !== selected;
            }
            const visible = projects.filter((project) => !project.hidden).length;
            count.textContent = visible === 1 ? '1 projeto exibido.' : visible + ' projetos exibidos.';
        });
    }
})();
