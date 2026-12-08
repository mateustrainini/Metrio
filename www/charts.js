const expenseChartCategories = [
    { key: 'alimentacao', label: 'Alimentação', color: '#dc3545' },
    { key: 'transporte', label: 'Transporte', color: '#fde400' },
    { key: 'lazer', label: 'Lazer', color: '#198754' },
    { key: 'outros', label: 'Outros', color: '#0069cc' },
];

const monthLabels = [
    'Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun',
    'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez',
];

let pieChart = null;
let barChart = null;

function renderPieChart() {
    const monthExpenses = getFilteredExpenses();
    const values = expenseChartCategories.map(category =>
        monthExpenses
            .filter(expense => expense.category === category.key)
            .reduce((total, expense) => total + Number(expense.amount || 0), 0)
    );

    if (pieChart) {
        pieChart.data.datasets[0].data = values;
        pieChart.update();
        return;
    }

    pieChart = new Chart(document.getElementById('pieChart'), {
        type: 'pie',
        data: {
            labels: expenseChartCategories.map(category => category.label),
            datasets: [{
                data: values,
                backgroundColor: expenseChartCategories.map(category => category.color),
            }],
        },
        options: {
            plugins: {
                legend: { position: 'bottom' },
                tooltip: {
                    callbacks: {
                        label(context) {
                            const total = context.dataset.data.reduce((sum, value) => sum + value, 0);
                            const percentage = total ? ((context.raw / total) * 100).toFixed(1) : '0.0';
                            return `${context.label}: ${context.raw} (${percentage}%)`;
                        },
                    },
                },
            },
        },
    });
}

function renderBarChart() {
    const totalsByMonth = data.expenses.reduce((totals, expense) => {
        const monthKey = expense.month
            || (expense.dateISO ? expense.dateISO.slice(0, 7) : getMonthKey(expense.date));

        if (monthKey) {
            totals[monthKey] = (totals[monthKey] || 0) + Number(expense.amount || 0);
        }

        return totals;
    }, {});

    const year = selectedMonth.slice(0, 4) || String(new Date().getFullYear());
    const labels = monthLabels;
    const values = monthLabels.map((_, index) => {
        const month = String(index + 1).padStart(2, '0');
        return totalsByMonth[`${year}-${month}`] || 0;
    });

    if (barChart) {
        barChart.data.labels = labels;
        barChart.data.datasets[0].data = values;
        barChart.data.datasets[0].label = `Despesas por mês (${year})`;
        barChart.update();
        return;
    }

    barChart = new Chart(document.getElementById('barChart'), {
        type: 'bar',
        data: {
            labels,
            datasets: [{
                label: `Despesas por mês (${year})`,
                data: values,
                backgroundColor: '#dc3545',
                borderRadius: 6,
                borderWidth: 1,
                borderColor: '#791f28',
            }],
        },
        options: {
            responsive: true,
            scales: {
                y: {
                    beginAtZero: true,
                },
            },
        },
    });

}

function renderCharts() {
    renderPieChart();
    renderBarChart();
}

renderCharts();
