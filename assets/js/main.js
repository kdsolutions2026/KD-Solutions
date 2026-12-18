(function() {
            const isCoarsePointer = window.matchMedia('(pointer: coarse)').matches;
            const isSmallScreen = window.matchMedia('(max-width: 768px)').matches;
            const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
            const isMobileExperience = isCoarsePointer || isSmallScreen || reduceMotion;

            document.body.classList.toggle('mobile-stable', isMobileExperience);
            document.body.classList.add('loaded');
            document.body.classList.remove('loading');

            document.documentElement.style.scrollBehavior = 'smooth';

            // ============ MOUSE GLOW ============
            const mouseGlow = document.getElementById('mouse-glow'); 

            let mouseX = window.innerWidth / 2; 

            let mouseY = window.innerHeight / 2; 

            let currentX = mouseX; 

            let currentY = mouseY; 

 

            document.addEventListener('mousemove', function(e) { 

                mouseX = e.clientX; 

                mouseY = e.clientY; 

            }); 

 

            function animateGlow() { 

                currentX += (mouseX - currentX) * 0.08; 

                currentY += (mouseY - currentY) * 0.08; 

                if (mouseGlow) { 

                    mouseGlow.style.left = currentX + 'px'; 

                    mouseGlow.style.top = currentY + 'px'; 

                } 

                requestAnimationFrame(animateGlow); 

            } 

            animateGlow(); 

 

            // ============ PARTICLES (tsParticles) ============ 

            if (!isMobileExperience && typeof tsParticles !== 'undefined') { 

                tsParticles.load('particleCanvas', { 

                    fpsLimit: 40, 

                    fullScreen: false, 

                    particles: { 

                        number: { value: 50, density: { enable: true } }, 

                        color: { value: ['#DE1600', '#B01200', '#ffffff'] }, 

                        opacity: { value: { min: 0.05, max: 0.35 }, animation: { enable: true, 

                                speed: 0.3 } }, 

                        size: { value: { min: 0.5, max: 2.2 } }, 

                        links: { enable: true, color: 'rgba(222,22,0,0.08)', distance: 150, 

                            opacity: 0.15 }, 

                        move: { enable: true, speed: 0.4, direction: 'none', outModes: 'bounce' }, 

                    }, 

                    interactivity: { 

                        events: { onHover: { enable: true, mode: 'grab' } }, 

                        modes: { grab: { distance: 200, links: { opacity: 0.3, color: '#DE1600' } } }, 

                    }, 

                    detectRetina: true, 

                }); 

            } 

 

            // Content is visible immediately; interactions never hide information on scroll.
            document.querySelectorAll('.reveal, .reveal--left, .reveal--right, .reveal--scale')
                .forEach(function(el) { el.classList.add('visible'); });

 

            // ============ IMAGE FALLBACKS ============
            document.querySelectorAll('.founder-card__photo').forEach(function(img) {
                img.addEventListener('error', function() {
                    const fallback = document.createElement('div');
                    fallback.className = 'founder-card__fallback is-visible';
                    fallback.textContent = (img.alt || '').includes('Kaleo') ? 'K' : 'A';
                    img.classList.add('is-hidden');
                    img.insertAdjacentElement('afterend', fallback);
                }, { once: true });
            });

            // ============ TYPING EFFECT ============
            const typingElement = document.getElementById('typingText');
            const typingWords = ['crescer online.', 'ter resultados.', 'se destacar.', 'vender mais.'];

            if (typingElement) {
                if (reduceMotion) {
                    typingElement.textContent = typingWords[0];
                    typingElement.classList.add('hero__typing--static');
                } else {
                    let wordIndex = 0;
                    let charIndex = 0;
                    let isDeleting = false;

                    function typeEffect() {
                        const currentWord = typingWords[wordIndex];
                        const nextIndex = isDeleting ? charIndex - 1 : charIndex + 1;
                        charIndex = Math.max(0, nextIndex);
                        typingElement.textContent = currentWord.substring(0, charIndex);

                        let delay = isDeleting ? 40 : 100;
                        if (!isDeleting && charIndex === currentWord.length) {
                            isDeleting = true;
                            delay = 2000;
                        } else if (isDeleting && charIndex === 0) {
                            isDeleting = false;
                            wordIndex = (wordIndex + 1) % typingWords.length;
                            delay = 300;
                        }

                        window.setTimeout(typeEffect, delay);
                    }

                    window.setTimeout(typeEffect, 600);
                }
            }

            // ============ FORMULÁRIO ============
            const contactForm = document.getElementById('contactForm');
            if (contactForm) {
                const submitButton = contactForm.querySelector('button[type="submit"]');
                const serviceSelect = document.getElementById('servico');

                const requestedService = new URLSearchParams(window.location.search).get('servico');
                if (serviceSelect && Array.from(serviceSelect.options).some(function(option) {
                    return option.value === requestedService;
                })) {
                    serviceSelect.value = requestedService;
                }

                contactForm.addEventListener('submit', async function(e) {
                    e.preventDefault();
                    const fb = document.getElementById('formFeedback');
                    const nome = document.getElementById('nome').value.trim();
                    const email = document.getElementById('email').value.trim();
                    const msg = document.getElementById('mensagem').value.trim();

                    if (!nome || !email || !msg || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
                        fb.textContent = 'Preencha nome, e-mail válido e mensagem para enviar.';
                        fb.style.color = '#ef4444';
                        return;
                    }

                    if (window.location.protocol === 'file:') {
                        fb.textContent = 'Prévia local. Nenhum e-mail foi enviado neste teste.';
                        fb.style.color = '#4ade80';
                        return;
                    }

                    if (submitButton) {
                        submitButton.disabled = true;
                        submitButton.textContent = 'Enviando...';
                    }
                    fb.textContent = 'Enviando sua solicitação...';
                    fb.style.color = '#4ade80';

                    try {
                        const formData = new FormData(contactForm);
                        const payload = {
                            nome: nome,
                            email: email,
                            telefone: String(formData.get('telefone') || '').trim(),
                            servico: String(formData.get('servico') || '').trim(),
                            mensagem: msg,
                            botcheck: formData.get('botcheck') ? 'on' : '',
                        };

                        const response = await fetch('/api/contact', {
                            method: 'POST',
                            headers: {
                                'Content-Type': 'application/json',
                                'Accept': 'application/json',
                            },
                            body: JSON.stringify(payload),
                        });
                        const result = await response.json();

                        if (!response.ok || !result.success) {
                            throw new Error(result.message || 'Falha no envio');
                        }

                        fb.textContent = 'Solicitação enviada com sucesso!';
                        fb.style.color = '#4ade80';
                        window.dispatchEvent(new CustomEvent('kd:track', {
                            detail: {
                                name: 'ContactFormSubmitted',
                                data: { service: payload.servico || 'nao_informado' }
                            }
                        }));
                        contactForm.reset();
                    } catch (error) {
                        fb.textContent = 'Não foi possível enviar agora. Tente novamente ou fale com a gente pelo WhatsApp.';
                        fb.style.color = '#ef4444';
                    } finally {
                        if (submitButton) {
                            submitButton.disabled = false;
                            submitButton.textContent = 'Enviar orçamento por e-mail';
                        }
                    }
                });
            }

            // ============ SMOOTH SCROLL PARA LINKS ============ 

            document.querySelectorAll('a[href^="#"]').forEach(function(a) { 

                a.addEventListener('click', function(e) { 

                    const id = this.getAttribute('href'); 

                    if (id === '#') return; 

                    const target = document.querySelector(id); 

                    if (target) { 

                        e.preventDefault(); 

                        window.scrollTo({
                            top: Math.max(0, target.getBoundingClientRect().top + window.pageYOffset - 72),
                            behavior: isMobileExperience ? 'auto' : 'smooth'
                        }); 

                    } 

                }); 

            }); 

 

        })();














