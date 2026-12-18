(function () {
    const estimate = document.querySelector('[data-task-estimate]');
    if (!estimate) return;

    const daysPerWeek = 5;
    const weeksInPeriod = 4;
    const repeats = estimate.querySelector('#task-repeats');
    const duration = estimate.querySelector('#task-minutes');
    const repeatLabel = estimate.querySelector('[data-repeat-label]');
    const durationLabel = estimate.querySelector('[data-duration-label]');
    const weekly = estimate.querySelector('[data-weekly-time]');
    const monthly = estimate.querySelector('[data-monthly-time]');
    const status = estimate.querySelector('[data-estimate-status]');
    const formatNumber = new Intl.NumberFormat('pt-BR');

    function formatTime(totalMinutes) {
        const hours = Math.floor(totalMinutes / 60);
        const minutes = totalMinutes % 60;
        if (hours === 0) return formatNumber.format(minutes) + ' min';
        const hourText = formatNumber.format(hours) + ' h';
        return minutes === 0 ? hourText : hourText + ' ' + formatNumber.format(minutes) + ' min';
    }

    function updateEstimate() {
        const times = repeats.valueAsNumber;
        const minutes = duration.valueAsNumber;
        const weeklyMinutes = times * minutes * daysPerWeek;
        const repetitions = times === 1 ? '1 vez' : formatNumber.format(times) + ' vezes';

        repeatLabel.textContent = repetitions;
        durationLabel.textContent = formatNumber.format(minutes) + ' min';
        repeats.setAttribute('aria-valuetext', repetitions + ' por dia');
        duration.setAttribute('aria-valuetext', minutes === 1 ? '1 minuto por vez' : minutes + ' minutos por vez');
        weekly.textContent = formatTime(weeklyMinutes);
        monthly.textContent = formatTime(weeklyMinutes * weeksInPeriod);
    }

    estimate.addEventListener('input', updateEstimate);
    estimate.addEventListener('change', () => {
        updateEstimate();
        status.textContent = weekly.textContent + ' por semana; ' + monthly.textContent + ' em quatro semanas.';
    });
    window.addEventListener('pageshow', updateEstimate);

    updateEstimate();
    estimate.hidden = false;
    document.querySelector('[data-estimate-fallback]').hidden = true;
})();
