// pdf.js: lays out the admin's fixes report as a PDF. A separate file so jsPDF is only
// downloaded when the admin asks for a report.
import { jsPDF } from 'jspdf';
import { pdfSafe, type ReportGroup } from './fixReport.ts';

const COLORS = {
  ink: [24, 32, 44], muted: [100, 110, 122], line: [210, 216, 224],
  Was: [150, 60, 60], Text: [70, 80, 92], Proposed: [20, 110, 60], Comment: [40, 80, 150], Outcome: [110, 60, 140], 'Now in the app': [140, 95, 20],
} as const;

export function fixesPdf(title: string, subtitle: string, summary: string, groups: ReportGroup[]): Blob {
  const doc = new jsPDF({ unit: 'pt', format: 'a4', compress: true });
  const W = doc.internal.pageSize.getWidth();
  const H = doc.internal.pageSize.getHeight();
  const M = 48;
  const LABEL = 96; // width of the label column
  let y = M;
  const color = (c: readonly number[]) => doc.setTextColor(c[0], c[1], c[2]);
  const room = (h: number) => { if (y + h > H - M) { doc.addPage(); y = M; } };
  const lines = (text: string, width: number) => doc.splitTextToSize(pdfSafe(text), width) as string[];

  doc.setFont('helvetica', 'bold'); doc.setFontSize(18); color(COLORS.ink);
  doc.text(pdfSafe(title), M, y + 14); y += 30;
  doc.setFont('helvetica', 'normal'); doc.setFontSize(10); color(COLORS.muted);
  doc.text(lines(subtitle, W - 2 * M), M, y); y += 14;
  if (summary) { doc.text(lines(summary, W - 2 * M), M, y); y += 14; }

  for (const g of groups) {
    y += 14; room(60);
    doc.setFont('helvetica', 'bold'); doc.setFontSize(13); color(COLORS.ink);
    doc.text(pdfSafe(`${g.title} (${g.items.length})`), M, y + 10); y += 18;
    doc.setDrawColor(COLORS.line[0], COLORS.line[1], COLORS.line[2]); doc.line(M, y, W - M, y); y += 8;

    g.items.forEach((it, i) => {
      doc.setFontSize(10);
      const blocks = it.parts.map((p) => ({ p, l: lines(p.text, W - 2 * M - LABEL) }));
      const need = 34 + blocks.reduce((a, b) => a + b.l.length * 13 + 4, 0) + (it.status ? 14 : 0);
      room(Math.min(need, 160));
      doc.setFont('helvetica', 'bold'); doc.setFontSize(11); color(COLORS.ink);
      doc.text(pdfSafe(`${i + 1}. ${it.where}`), M, y + 10); y += 15;
      doc.setFont('helvetica', 'normal'); doc.setFontSize(9); color(COLORS.muted);
      doc.text(pdfSafe(it.from), M, y + 8); y += 15;
      doc.setFontSize(10);
      for (const { p, l } of blocks) {
        l.forEach((line, n) => {
          room(13);
          if (n === 0) { doc.setFont('helvetica', 'bold'); color(COLORS[p.label]); doc.text(p.label, M, y + 9); }
          doc.setFont('helvetica', p.label === 'Comment' ? 'italic' : 'normal'); color(p.label === 'Was' ? COLORS.muted : COLORS.ink);
          doc.text(line, M + LABEL, y + 9); y += 13;
        });
        y += 4;
      }
      if (it.status) {
        room(14);
        doc.setFont('helvetica', 'normal'); doc.setFontSize(9); color(COLORS.muted);
        doc.text(pdfSafe(`Status: ${it.status}`), M + LABEL, y + 8); y += 14;
      }
      y += 10;
    });
  }

  const pages = doc.getNumberOfPages();
  for (let p = 1; p <= pages; p++) {
    doc.setPage(p); doc.setFont('helvetica', 'normal'); doc.setFontSize(8); color(COLORS.muted);
    doc.text(`SailLingo.com · ${p} / ${pages}`, W - M, H - 24, { align: 'right' });
  }
  return doc.output('blob');
}

(window as { saillingoFixesPdf?: typeof fixesPdf }).saillingoFixesPdf = fixesPdf;
