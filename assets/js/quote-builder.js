(function () {
    const builder = document.querySelector('[data-quote-builder]');
    if (!builder) return;

    const fields = builder.querySelector('[data-quote-fields]');
    const service = fields.querySelector('#quote-service');
    const objective = fields.querySelector('#quote-objective');
    const deadline = fields.querySelector('#quote-deadline');
    const preview = builder.querySelector('[data-quote-message]');
    const whatsappLink = builder.querySelector('[data-quote-whatsapp]');
    const whatsappUrl = new URL(whatsappLink.href);
    const greeting = preview.textContent.trim();

    function updateMessage() {
        const details = [];
        if (service.value) details.push('Serviço: ' + service.selectedOptions[0].textContent.trim());
        if (objective.value.trim()) details.push('Objetivo: ' + objective.value.trim());
        if (deadline.value) details.push('Prazo desejado: ' + deadline.selectedOptions[0].textContent.trim());

        const message = details.length ? greeting + '\n\n' + details.join('\n') : greeting;
        preview.textContent = message;
        whatsappUrl.searchParams.set('text', message);
        whatsappLink.href = whatsappUrl.href;
    }

    const requestedService = new URLSearchParams(window.location.search).get('servico');
    if (Array.from(service.options).some(option => option.value === requestedService)) {
        service.value = requestedService;
    }

    fields.addEventListener('input', updateMessage);
    window.addEventListener('pageshow', updateMessage);
    updateMessage();
    builder.hidden = false;
    document.querySelector('[data-quote-fallback]').hidden = true;
})();
