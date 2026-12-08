(function () {
    const colors = {
        ink: PDFLib.rgb(0.08, 0.13, 0.22),
        muted: PDFLib.rgb(0.35, 0.42, 0.53),
        border: PDFLib.rgb(0.82, 0.86, 0.91),
        blue: PDFLib.rgb(0.89, 0.94, 1),
        red: PDFLib.rgb(1, 0.91, 0.93),
        green: PDFLib.rgb(0.89, 0.96, 0.91),
        white: PDFLib.rgb(1, 1, 1),
    };

    function safePdfText(value) {
        return String(value == null ? '' : value).replace(/[^\x20-\x7E\xA0-\xFF]/g, '?');
    }

    function drawFittedText(page, text, x, y, maxWidth, font, size, color) {
        const safeText = safePdfText(text);
        let fittedSize = size;
        while (fittedSize > 7 && font.widthOfTextAtSize(safeText, fittedSize) > maxWidth) {
            fittedSize -= 0.5;
        }
        page.drawText(safeText, { x, y, size: fittedSize, font, color });
    }

    function splitLongWord(word, font, size, maxWidth) {
        const chunks = [];
        let chunk = '';
        Array.from(word).forEach(character => {
            if (chunk && font.widthOfTextAtSize(chunk + character, size) > maxWidth) {
                chunks.push(chunk);
                chunk = character;
            } else {
                chunk += character;
            }
        });
        if (chunk) chunks.push(chunk);
        return chunks;
    }

    function wrapText(text, font, size, maxWidth) {
        const words = safePdfText(text).trim().split(/\s+/).filter(Boolean);
        const tokens = words.reduce((result, word) => {
            if (font.widthOfTextAtSize(word, size) <= maxWidth) {
                result.push(word);
            } else {
                result.push(...splitLongWord(word, font, size, maxWidth));
            }
            return result;
        }, []);
        const lines = [];
        let line = '';
        let truncated = false;

        for (const token of tokens) {
            const candidate = line ? `${line} ${token}` : token;
            if (font.widthOfTextAtSize(candidate, size) <= maxWidth) {
                line = candidate;
                continue;
            }

            if (line) lines.push(line);
            if (lines.length === 2) {
                truncated = true;
                break;
            }
            line = token;
        }

        if (line && lines.length < 2) lines.push(line);
        if (truncated && lines.length) {
            let lastLine = lines[lines.length - 1];
            while (lastLine && font.widthOfTextAtSize(`${lastLine}...`, size) > maxWidth) {
                lastLine = lastLine.slice(0, -1);
            }
            lines[lines.length - 1] = `${lastLine.trimEnd()}...`;
        }

        return lines.length ? lines : ['Sem descrição'];
    }

    function recordDate(item, isExpense) {
        if (isExpense) {
            return item.date || (item.dateISO ? formatDateOnly(item.dateISO) : '');
        }
        return item.createdAt ? formatDateOnly(item.createdAt.slice(0, 10)) : '';
    }

    function recordSortDate(item, isExpense) {
        const value = isExpense ? item.dateISO || item.date : item.createdAt;
        if (!value) return '';
        if (/^\d{2}\/\d{2}\/\d{4}$/.test(value)) {
            return value.split('/').reverse().join('-');
        }
        return String(value).slice(0, 10);
    }

    function drawDashboardCard(page, card, x, y, width, font, boldFont) {
        page.drawRectangle({
            x,
            y,
            width,
            height: 62,
            color: card.background,
            borderColor: colors.border,
            borderWidth: 0.8,
        });
        page.drawText(card.label, {
            x: x + 12,
            y: y + 42,
            size: 9,
            font,
            color: colors.muted,
        });
        drawFittedText(page, card.value, x + 12, y + 16, width - 24, boldFont, 14, colors.ink);
    }

    function drawListHeaders(page, y, margin, columnWidth, gap, font, boldFont) {
        const rightColumnX = margin + columnWidth + gap;
        page.drawText('Ganhos', {
            x: margin,
            y,
            size: 11,
            font: boldFont,
            color: colors.ink,
        });
        page.drawText('Despesas', {
            x: rightColumnX,
            y,
            size: 11,
            font: boldFont,
            color: colors.ink,
        });
        page.drawLine({
            start: { x: margin, y: y - 7 },
            end: { x: rightColumnX + columnWidth, y: y - 7 },
            thickness: 0.8,
            color: colors.border,
        });
        return rightColumnX;
    }

    function drawRecord(page, item, x, y, width, isExpense, lines, font, boldFont) {
        if (!item) {
            page.drawText(isExpense ? 'Nenhuma despesa neste mês.' : 'Nenhum ganho neste mês.', {
                x,
                y: y - 10,
                size: 9,
                font,
                color: colors.muted,
            });
            return;
        }

        const amountWidth = 72;
        const textWidth = width - amountWidth - 8;
        lines.forEach((line, index) => {
            page.drawText(line, {
                x,
                y: y - 10 - (index * 10),
                size: 9,
                font,
                color: colors.ink,
            });
        });

        const amount = formatCurrency(item.amount);
        drawFittedText(page, amount, x + width - amountWidth, y - 10, amountWidth, boldFont, 9, colors.ink);

        const labels = isExpense ? categoryExpenseLabels : categoryEarningLabels;
        const category = labels[item.category] || item.category || 'Sem categoria';
        const date = recordDate(item, isExpense) || 'Sem data';
        drawFittedText(page, `${category} | ${date}`, x, y - 13 - (lines.length * 10), textWidth, font, 8, colors.muted);
    }

    async function createMonthlyPdf() {
        const reportMonth = selectedMonth;
        const earnings = data.earnings
            .filter(item => (item.month || getMonthKey(item.createdAt)) === reportMonth)
            .slice()
            .sort((a, b) => recordSortDate(a, false).localeCompare(recordSortDate(b, false)));
        const expenses = data.expenses
            .filter(item => (item.month || getMonthKey(item.date)) === reportMonth)
            .slice()
            .sort((a, b) => recordSortDate(a, true).localeCompare(recordSortDate(b, true)));
        const totalIncome = earnings.reduce((total, item) => total + Number(item.amount), 0);
        const totalExpenses = expenses.reduce((total, item) => total + Number(item.amount), 0);
        const balance = totalIncome - totalExpenses;
        const chartCanvas = document.getElementById('pieChart');
        const chartData = chartCanvas.toDataURL('image/png').split(',')[1];
        const chartBytes = Uint8Array.from(atob(chartData), character => character.charCodeAt(0));
        const pdfDoc = await PDFLib.PDFDocument.create();
        const font = await pdfDoc.embedFont(PDFLib.StandardFonts.Helvetica);
        const boldFont = await pdfDoc.embedFont(PDFLib.StandardFonts.HelveticaBold);
        const margin = 40;
        const pageWidth = 595.28;
        const pageHeight = 841.89;
        const gap = 18;
        const columnWidth = (pageWidth - (margin * 2) - gap) / 2;
        const chartImage = await pdfDoc.embedPng(chartBytes);
        let page = pdfDoc.addPage([pageWidth, pageHeight]);
        const monthTitle = monthLabel(reportMonth);

        page.drawText(`Resumo financeiro - ${safePdfText(monthTitle)}`, {
            x: margin,
            y: pageHeight - 48,
            size: 20,
            font: boldFont,
            color: colors.ink,
        });
        page.drawText(`Gerado em ${new Date().toLocaleDateString('pt-BR')}`, {
            x: margin,
            y: pageHeight - 68,
            size: 9,
            font,
            color: colors.muted,
        });
        page.drawLine({
            start: { x: margin, y: pageHeight - 80 },
            end: { x: pageWidth - margin, y: pageHeight - 80 },
            thickness: 1,
            color: colors.border,
        });

        const cardGap = 12;
        const cardWidth = (pageWidth - (margin * 2) - (cardGap * 2)) / 3;
        const cards = [
            { label: 'Ganhos no mês', value: formatCurrency(totalIncome), background: colors.green },
            { label: 'Gastos no mês', value: formatCurrency(totalExpenses), background: colors.red },
            { label: 'Saldo (ganhos - gastos)', value: formatCurrency(balance), background: colors.blue },
        ];
        cards.forEach((card, index) => {
            drawDashboardCard(
                page,
                card,
                margin + (index * (cardWidth + cardGap)),
                pageHeight - 158,
                cardWidth,
                font,
                boldFont
            );
        });

        page.drawText('Despesas por categoria', {
            x: margin,
            y: pageHeight - 195,
            size: 12,
            font: boldFont,
            color: colors.ink,
        });
        const chartScale = Math.min(230 / chartImage.width, 138 / chartImage.height);
        const chartWidth = chartImage.width * chartScale;
        const chartHeight = chartImage.height * chartScale;
        page.drawImage(chartImage, {
            x: (pageWidth - chartWidth) / 2,
            y: pageHeight - 346,
            width: chartWidth,
            height: chartHeight,
        });

        page.drawText('Movimentações do mês', {
            x: margin,
            y: pageHeight - 382,
            size: 12,
            font: boldFont,
            color: colors.ink,
        });
        let headerY = pageHeight - 405;
        let listRightColumnX = drawListHeaders(page, headerY, margin, columnWidth, gap, font, boldFont);
        let y = pageHeight - 427;
        const rows = Math.max(earnings.length, expenses.length, 1);

        for (let index = 0; index < rows; index += 1) {
            const earning = earnings[index];
            const expense = expenses[index];
            const earningLines = earning
                ? wrapText(earning.description, font, 9, columnWidth - 80)
                : ['Nenhum ganho neste mês.'];
            const expenseLines = expense
                ? wrapText(expense.description, font, 9, columnWidth - 80)
                : ['Nenhuma despesa neste mês.'];
            const rowHeight = Math.max(34, 24 + (Math.max(earningLines.length, expenseLines.length) * 10));

            if (y - rowHeight < margin) {
                page = pdfDoc.addPage([pageWidth, pageHeight]);
                page.drawText(`Resumo financeiro - ${safePdfText(monthTitle)} (continuação)`, {
                    x: margin,
                    y: pageHeight - 48,
                    size: 14,
                    font: boldFont,
                    color: colors.ink,
                });
                headerY = pageHeight - 82;
                listRightColumnX = drawListHeaders(page, headerY, margin, columnWidth, gap, font, boldFont);
                y = pageHeight - 104;
            }

            drawRecord(page, earning, margin, y, columnWidth, false, earningLines, font, boldFont);
            drawRecord(page, expense, listRightColumnX, y, columnWidth, true, expenseLines, font, boldFont);
            page.drawLine({
                start: { x: margin, y: y - rowHeight },
                end: { x: listRightColumnX + columnWidth, y: y - rowHeight },
                thickness: 0.5,
                color: colors.border,
            });
            y -= rowHeight;
        }

        const pdfBytes = await pdfDoc.save();
        const fileName = `resumo-financeiro-${reportMonth}.pdf`;
        const fileUrl = URL.createObjectURL(new Blob([pdfBytes], { type: 'application/pdf' }));
        const downloadLink = document.createElement('a');
        downloadLink.href = fileUrl;
        downloadLink.download = fileName;
        document.body.appendChild(downloadLink);
        downloadLink.click();
        downloadLink.remove();
        setTimeout(() => URL.revokeObjectURL(fileUrl), 1000);
    }

    document.addEventListener('click', event => {
        if (!(event.target instanceof Element)) return;
        const button = event.target.closest('#btnGeneratePdf');
        if (!button) return;

        button.disabled = true;
        button.textContent = 'Gerando PDF...';
        createMonthlyPdf()
            .catch(error => {
                console.error('Erro ao gerar PDF do mês:', error);
                alert('Não foi possível gerar o PDF. Tente novamente.');
            })
            .finally(() => {
                button.disabled = false;
                button.textContent = 'Gerar PDF';
            });
    });
})();
