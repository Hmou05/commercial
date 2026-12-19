import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import { amountToWordsFr } from './number-to-words-fr';

interface PrintItem {
    id: number;
    product_name: string;
    qty: number;
    price: number; // P.U. HT
    total: number; // Total HT
    ref?: string;
    tax_rate?: number;
    source_doc?: string;
}

interface PDFDocumentData {
    type: "INVOICE" | "DELIVERY NOTE" | "PURCHASE ORDER" | "QUOTE" | "RETURN";
    number: string;
    date: string;
    dueDate?: string;
    partnerName: string;
    partnerAddress?: string | null;
    partnerPhone?: string | null;
    partnerEmail?: string | null;
    partnerIce?: string | null;
    partnerCode?: string | null;
    items: PrintItem[];
    totalHt: number;
    totalTtc: number;
    taxRate?: number;
    taxName?: string;
    notes?: string | null;
    company?: any;
    /** "full" shows Ref/PU HT/PU TTC/TVA columns, "simple" shows only Name/Qty/PU/Total */
    variant?: "full" | "simple";
}

const typeMap: Record<string, string> = {
    "INVOICE": "FACTURE",
    "DELIVERY NOTE": "BON DE LIVRAISON",
    "PURCHASE ORDER": "BON DE COMMANDE",
    "QUOTE": "DEVIS",
    "RETURN": "BON DE RETOUR",
};

export const generateDocumentPDF = async (data: PDFDocumentData) => {
    const {
        type,
        number,
        date,
        partnerName,
        partnerAddress,
        partnerPhone,
        partnerCode,
        items,
        totalHt,
        totalTtc,
        company,
        variant = "full"
    } = data;
    const simple = variant === "simple";

    const doc = new jsPDF();
    const frenchType = typeMap[type] || type;
    const formattedDate = new Date(date).toLocaleDateString("fr-FR");
    const formattedTime = new Date(date).toLocaleTimeString("fr-FR", { hour: '2-digit', minute: '2-digit' });

    // Helper to get image as Base64 if it's a URL
    const getBase64Image = async (imgUrl: string): Promise<string | null> => {
        try {
            const response = await fetch(imgUrl);
            const blob = await response.blob();
            return new Promise((resolve) => {
                const reader = new FileReader();
                reader.onloadend = () => resolve(reader.result as string);
                reader.readAsDataURL(blob);
            });
        } catch (e) {
            console.error("Error fetching logo:", e);
            return null;
        }
    };

    // Header - Company Info
    if (company?.logo_url) {
        const logoData = await getBase64Image(company.logo_url);
        if (logoData) {
            doc.addImage(logoData, 'PNG', 15, 10, 30, 15);
        }
    } else {
        doc.setFillColor(0, 138, 69);
        doc.rect(15, 10, 10, 10, 'F');
        doc.setTextColor(255, 255, 255);
        doc.setFontSize(14);
        doc.text("H", 18, 17);
        doc.setTextColor(0, 138, 69);
        doc.setFontSize(12);
        doc.text("HAMMOU GREEN", 28, 17);
    }

    doc.setTextColor(0, 0, 0);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(18);
    const title = "STE HAMMOU GREEN IRRIGATION";
    const titleWidth = doc.getTextWidth(title);
    doc.text(title, (210 - titleWidth) / 2 + 10, 20);

    doc.setLineWidth(0.5);
    doc.line(15, 28, 195, 28);

    doc.setFont("helvetica", "italic");
    doc.setFontSize(11);
    const subTitle = "Vente et Installation des Equipements d'Irrigation";
    const subTitleWidth = doc.getTextWidth(subTitle);
    doc.text(subTitle, (210 - subTitleWidth) / 2, 35);

    // Document & Partner Boxes
    // Left Box: Document Info
    doc.setDrawColor(0);
    doc.setLineWidth(0.3);
    doc.roundedRect(15, 45, 85, 40, 5, 5);
    doc.setFillColor(240, 240, 240);
    doc.roundedRect(15, 45, 85, 10, 5, 5, 'FD');
    doc.rect(15, 50, 85, 5, 'F'); // Fill the bottom rounding of the header rect
    doc.line(15, 55, 100, 55);

    doc.setFont("helvetica", "bold");
    doc.setFontSize(12);
    doc.text(frenchType, 15 + (85 - doc.getTextWidth(frenchType)) / 2, 52);

    doc.setFontSize(10);
    doc.text("Num :", 20, 65);
    doc.setFont("helvetica", "normal");
    doc.text(String(number), 45, 65);

    doc.setFont("helvetica", "bold");
    doc.text("Date :", 20, 72);
    doc.setFont("helvetica", "normal");
    doc.text(`${formattedDate} A ${formattedTime}`, 45, 72);

    doc.setFont("helvetica", "bold");
    doc.text("Etabli par :", 20, 79);
    doc.setFont("helvetica", "normal");
    doc.text("MOHAMED", 45, 79);

    // Right Box: Client Info
    doc.roundedRect(110, 45, 85, 40, 5, 5);
    doc.setFont("helvetica", "bold");
    doc.text("Client :", 115, 55);
    doc.text(String(partnerName || "CLIENT INCONNU").toUpperCase(), 140, 55);

    doc.setFont("helvetica", "italic");
    doc.text("Code :", 115, 62);
    doc.text(String(partnerCode || "34210001"), 140, 62);

    doc.setFont("helvetica", "bold");
    doc.text("Adresse :", 115, 69);
    doc.setFont("helvetica", "normal");
    doc.text((partnerAddress || "BIOUGRA").toUpperCase(), 140, 69);

    doc.setFont("helvetica", "bold");
    doc.text("Tél :", 115, 76);
    doc.setFont("helvetica", "normal");
    doc.text(String(partnerPhone || "06.76.00.37.18"), 140, 76);

    // Table
    const tableData = items.map(item => {
        const rate = item.tax_rate || 20;
        const prHT = Number(item.price);
        const prTTC = prHT * (1 + rate / 100);
        const ptTTC = item.qty * prTTC;

        if (simple) {
            return [
                item.product_name.toUpperCase(),
                item.qty.toString(),
                prTTC.toLocaleString('fr-FR', { minimumFractionDigits: 2 }),
                ptTTC.toLocaleString('fr-FR', { minimumFractionDigits: 2 })
            ];
        }

        return [
            item.ref || "",
            item.product_name.toUpperCase(),
            item.qty.toString(),
            prHT.toLocaleString('fr-FR', { minimumFractionDigits: 2 }),
            prTTC.toLocaleString('fr-FR', { minimumFractionDigits: 2 }),
            ptTTC.toLocaleString('fr-FR', { minimumFractionDigits: 2 }),
            rate.toString()
        ];
    });

    autoTable(doc, {
        startY: 95,
        head: [simple
            ? [['Libelle', 'Qut', 'PU', 'Total']]
            : [['Réf', 'Libelle', 'Qut', 'PU HT', 'PU TTC', 'Total TTC', 'TVA']]
        ],
        body: tableData,
        theme: 'plain',
        styles: {
            fontSize: 8,
            cellPadding: 2,
            lineColor: [0, 0, 0],
            lineWidth: 0.1,
            textColor: [0, 0, 0],
        },
        headStyles: {
            fillColor: [255, 255, 255],
            textColor: [0, 0, 0],
            fontStyle: 'bold',
            halign: 'center',
        },
        columnStyles: simple ? {
            0: { fontStyle: 'bold' },
            1: { halign: 'center', fontStyle: 'bold' },
            2: { halign: 'right' },
            3: { halign: 'right', fontStyle: 'bold' },
        } : {
            0: { halign: 'center' },
            1: { fontStyle: 'bold' },
            2: { halign: 'center', fontStyle: 'bold' },
            3: { halign: 'right' },
            4: { halign: 'right' },
            5: { halign: 'right', fontStyle: 'bold' },
            6: { halign: 'center' },
        }
    });

    const finalY = (doc as any).lastAutoTable.finalY + 10;

    // Totals
    doc.setLineWidth(0.5);
    doc.line(15, finalY, 195, finalY);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(10);

    if (simple) {
        doc.text("Total", 140, finalY + 7);
        doc.text(totalTtc.toLocaleString('fr-FR', { minimumFractionDigits: 2 }), 175, finalY + 7);
    } else {
        doc.text("Total HT", 15, finalY + 7);
        doc.text(totalHt.toLocaleString('fr-FR', { minimumFractionDigits: 2 }), 45, finalY + 7);

        doc.text("TVA 20%", 80, finalY + 7);
        doc.text((totalTtc - totalHt).toLocaleString('fr-FR', { minimumFractionDigits: 2 }), 105, finalY + 7);

        doc.text("Net à Payer TTC", 140, finalY + 7);
        doc.text(totalTtc.toLocaleString('fr-FR', { minimumFractionDigits: 2 }), 175, finalY + 7);
    }

    // Words Summary
    doc.setFont("helvetica", "normal");
    doc.setFontSize(9);
    const words = `Arrêté le présent ${frenchType} à la somme de : `;
    const amountWords = `${amountToWordsFr(totalTtc)}`;
    doc.text(words, 15, finalY + 17);
    doc.setFont("helvetica", "bold");
    doc.text(amountWords, 15 + doc.getTextWidth(words), finalY + 17);

    // Signature Boxes
    const sigY = finalY + 25;
    doc.setFont("helvetica", "bolditalic");
    doc.text("Remarque", 30, sigY);
    doc.roundedRect(15, sigY + 2, 55, 25, 5, 5);

    doc.text("Signature Magasinier", 85, sigY);
    doc.roundedRect(75, sigY + 2, 55, 25, 5, 5);

    doc.text("Signature Client", 150, sigY);
    doc.roundedRect(140, sigY + 2, 55, 25, 5, 5);

    // Footer
    const pageHeight = doc.internal.pageSize.height;
    doc.setFillColor(240, 240, 240);
    doc.rect(0, pageHeight - 20, 210, 20, 'F');
    doc.setFont("helvetica", "bold");
    doc.setFontSize(8);
    doc.setTextColor(50, 50, 50);

    const addr = `ADRESS: ${company?.address || "DR OURTI ESSAFA BIOUGRA OUAD ESSAFA"}`;
    const info = `TEL: ${company?.phone || "0661249963"} - ICE: ${company?.ice || "003666796000043"} - IF: 66216063 - PATENTE: 48846826 - RC: ${company?.rc || "000255"}`;

    doc.text(addr, (210 - doc.getTextWidth(addr)) / 2, pageHeight - 12);
    doc.text(info, (210 - doc.getTextWidth(info)) / 2, pageHeight - 7);

    doc.save(`${frenchType}_${String(number)}.pdf`);
};
