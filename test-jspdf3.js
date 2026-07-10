import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";

const title = 'Bilan';
const columns = ['Catégorie', 'Compte', 'Intitulé', 'Montant (DZD)'];
const data = [
  ['ACTIF', '21', 'Immobilisations Corporelles', 1500.50],
  ['ACTIF', '', 'TOTAL', 1500.50]
];

const doc = new jsPDF();
doc.setFontSize(14);
doc.text(title, 14, 15);

autoTable(doc, {
  startY: 20,
  head: [columns],
  body: data,
  theme: 'grid',
  styles: { fontSize: 8 },
  headStyles: { fillColor: [40, 40, 40] }
});

doc.save("test.pdf");
console.log("Success with numbers in data");
