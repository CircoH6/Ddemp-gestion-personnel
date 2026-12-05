import ExcelJS from 'exceljs';

function formatDateFr(value) {
  if (!value) return '';
  const s = String(value).slice(0, 10);
  const parts = s.split('-');
  if (parts.length !== 3) return String(value);
  return `${parts[2]}/${parts[1]}/${parts[0]}`;
}

function formatContacts(agent) {
  const tel = agent.telephone ? String(agent.telephone).trim() : '';
  const email = agent.email ? String(agent.email).trim() : '';
  if (tel && email) return `${tel} / ${email}`;
  return tel || email || '';
}

function formatGenre(genre) {
  if (genre === 'M') return 'M';
  if (genre === 'F') return 'F';
  return genre || '';
}

const BORDER_THIN = {
  top: { style: 'thin', color: { argb: 'FFCBD5E1' } },
  left: { style: 'thin', color: { argb: 'FFCBD5E1' } },
  bottom: { style: 'thin', color: { argb: 'FFCBD5E1' } },
  right: { style: 'thin', color: { argb: 'FFCBD5E1' } },
};

const HEADER_FILL = {
  type: 'pattern',
  pattern: 'solid',
  fgColor: { argb: 'FFF1F4F7' },
};

const SECTION_FILL = {
  type: 'pattern',
  pattern: 'solid',
  fgColor: { argb: 'FFE2E8F0' },
};

/**
 * Exporte la liste filtrée d'agents au format exact du Cahier de contrôle du personnel (26 colonnes A..Z).
 */
export async function exporterCahierControle({
  agents = [],
  circonscriptionNom = 'Toutes les circonscriptions',
  departement = 'OUEME',
  anneeScolaire = '2026-2027',
  numeroCahier = '01',
  nombreClassesAutorisees = '',
  nomFichier = 'cahier-controle-personnel.xlsx',
}) {
  const wb = new ExcelJS.Workbook();
  wb.creator = 'DDEMP Ouémé';
  wb.created = new Date();

  const ws = wb.addWorksheet('Cahier de contrôle', {
    pageSetup: {
      paperSize: 9, // A4
      orientation: 'landscape',
      fitToPage: true,
      fitToWidth: 1,
      fitToHeight: 0,
    },
    headerFooter: {
      oddFooter: '&RPage &P',
    },
  });

  // Largeurs des 26 colonnes (A à Z)
  const widths = [
    8,  // A: N° d'ordre
    26, // B: Nom & Prénoms
    14, // C: N°Mle
    20, // D: Nom de l'époux
    8,  // E: Genre
    22, // F: Corps et Grade
    16, // G: Statut Actuel
    16, // H: Statut Ancien
    20, // I: Fonction
    22, // J: Cours tenu/service
    15, // K: Ancienneté Générale
    15, // L: Ancienneté Département
    15, // M: Ancienneté Poste
    7,  // N: Age
    13, // O: Date de naissance
    14, // P: Date première prise de service
    14, // Q: Date arrivée au poste
    14, // R: Date arrivée Département
    13, // S: Date retraite
    20, // T: Départements servis
    12, // U: Année d'obtention du CAP
    12, // V: Note Evaluation 2022
    12, // W: Note Evaluation 2023
    12, // X: Note Evaluation 2024
    24, // Y: Contacts
    22, // Z: Cbservation
  ];
  ws.columns = widths.map((w) => ({ width: w }));

  // Lignes 1-2 : En-tête officiel
  ws.mergeCells('A1:Z1');
  ws.getCell('A1').value = 'MINISTERE DES ENSEIGNEMENTS MATERNEL ET PRIMAIRE — REPUBLIQUE DU BENIN';
  ws.getCell('A1').font = { name: 'Calibri', size: 11, bold: true, color: { argb: 'FF263445' } };
  ws.getCell('A1').alignment = { horizontal: 'center', vertical: 'middle' };

  ws.mergeCells('A2:Z2');
  ws.getCell('A2').value = '01 BP 10 Porto-Novo — Tél. / Fax : +229 20 21 52 22 — E-mail : mempmatprim@gmail.com';
  ws.getCell('A2').font = { name: 'Calibri', size: 9, color: { argb: 'FF64748B' } };
  ws.getCell('A2').alignment = { horizontal: 'center', vertical: 'middle' };

  // Ligne 4 : CS / DDEMP / Cahier N°
  ws.mergeCells('B4:H4');
  ws.getCell('B4').value = `CS : ${circonscriptionNom}`;
  ws.getCell('B4').font = { name: 'Calibri', size: 10, bold: true };

  ws.mergeCells('J4:P4');
  ws.getCell('J4').value = `DDEMP : ${departement}`;
  ws.getCell('J4').font = { name: 'Calibri', size: 10, bold: true };

  ws.mergeCells('S4:Z4');
  ws.getCell('S4').value = `CAHIER DE CONTRÔLE N° ${numeroCahier}`;
  ws.getCell('S4').font = { name: 'Calibri', size: 10, bold: true };

  // Ligne 5 : Nombre de classes autorisées / Année scolaire
  ws.mergeCells('B5:M5');
  ws.getCell('B5').value = `Nombre de classes autorisées : ${nombreClassesAutorisees !== '' ? nombreClassesAutorisees : '—'}`;
  ws.getCell('B5').font = { name: 'Calibri', size: 10, bold: true };

  ws.mergeCells('S5:Z5');
  ws.getCell('S5').value = `Année scolaire : ${anneeScolaire}`;
  ws.getCell('S5').font = { name: 'Calibri', size: 10, bold: true };

  // Ligne 7 : Titre principal
  ws.mergeCells('A7:Z7');
  ws.getCell('A7').value = 'CAHIER DE CONTRÔLE DU PERSONNEL';
  ws.getCell('A7').font = { name: 'Calibri', size: 13, bold: true, color: { argb: 'FF263445' } };
  ws.getCell('A7').alignment = { horizontal: 'center', vertical: 'middle' };

  // Lignes 9 & 10 : En-têtes à deux niveaux des 26 colonnes (A..Z)
  const simpleCols = [
    ['A', "N° d'ordre"],
    ['B', 'Nom & Prénoms'],
    ['C', 'N°Mle'],
    ['D', "Nom de l'époux"],
    ['E', 'Genre'],
    ['F', 'Corps et Grade'],
    ['I', 'Fonction'],
    ['J', 'Cours tenu/service'],
    ['N', 'Age'],
    ['T', 'Départements servis'],
    ['U', "Année d'obtention du CAP"],
    ['V', 'Note Evaluation 2022'],
    ['W', 'Note Evaluation 2023'],
    ['X', 'Note Evaluation 2024'],
    ['Y', 'Contacts'],
    ['Z', 'Cbservation'],
  ];

  for (const [col, title] of simpleCols) {
    ws.mergeCells(`${col}9:${col}10`);
    ws.getCell(`${col}9`).value = title;
  }

  ws.mergeCells('G9:H9');
  ws.getCell('G9').value = 'Statut';
  ws.getCell('G10').value = 'Actuel';
  ws.getCell('H10').value = 'Ancien';

  ws.mergeCells('K9:M9');
  ws.getCell('K9').value = 'Ancienneté';
  ws.getCell('K10').value = 'Générale';
  ws.getCell('L10').value = 'Département';
  ws.getCell('M10').value = 'Poste';

  ws.mergeCells('O9:S9');
  ws.getCell('O9').value = 'Date de';
  ws.getCell('O10').value = 'naissance';
  ws.getCell('P10').value = 'première prise de service';
  ws.getCell('Q10').value = 'arrivée au poste';
  ws.getCell('R10').value = 'arrivée Département';
  ws.getCell('S10').value = 'retraite';

  for (const rowIdx of [9, 10]) {
    const row = ws.getRow(rowIdx);
    row.height = 24;
    for (let c = 1; c <= 26; c++) {
      const cell = row.getCell(c);
      cell.font = { name: 'Calibri', size: 9, bold: true, color: { argb: 'FF263445' } };
      cell.alignment = { horizontal: 'center', vertical: 'middle', wrapText: true };
      cell.fill = HEADER_FILL;
      cell.border = BORDER_THIN;
    }
  }

  // Répartition dans les 3 sections du cahier (intitulés exacts du modèle)
  const sections = [
    {
      cle: 'bureau_cs',
      titre: 'PERSONNEL DU BUREAU DE LA CIRCONSCRIPTION SCOLAIRE',
      lignes: agents.filter((a) => a.categorie === 'bureau_cs'),
    },
    {
      cle: 'ecole_maternelle',
      titre: 'PERSONNEL DES ECOLES MATERNENELLES',
      lignes: agents.filter((a) => a.categorie === 'ecole_maternelle'),
    },
    {
      cle: 'ecole_primaire',
      titre: 'PERSONNEL DES ECOLES PRIMAIRES',
      lignes: agents.filter((a) => a.categorie === 'ecole_primaire'),
    },
  ];

  let currentRow = 11;

  for (const sec of sections) {
    ws.mergeCells(`A${currentRow}:Z${currentRow}`);
    const secCell = ws.getCell(`A${currentRow}`);
    secCell.value = sec.titre;
    secCell.font = { name: 'Calibri', size: 10, bold: true, color: { argb: 'FF263445' } };
    secCell.alignment = { horizontal: 'left', vertical: 'middle' };
    for (let c = 1; c <= 26; c++) {
      const cell = ws.getRow(currentRow).getCell(c);
      cell.fill = SECTION_FILL;
      cell.border = BORDER_THIN;
    }
    ws.getRow(currentRow).height = 22;
    currentRow++;

    if (sec.lignes.length === 0) {
      ws.mergeCells(`A${currentRow}:Z${currentRow}`);
      const emptyCell = ws.getCell(`A${currentRow}`);
      emptyCell.value = 'Aucun agent enregistré dans cette section pour les filtres appliqués.';
      emptyCell.font = { name: 'Calibri', size: 9, italic: true, color: { argb: 'FF64748B' } };
      emptyCell.alignment = { horizontal: 'left', vertical: 'middle' };
      for (let c = 1; c <= 26; c++) {
        ws.getRow(currentRow).getCell(c).border = BORDER_THIN;
      }
      ws.getRow(currentRow).height = 20;
      currentRow++;
      continue;
    }

    sec.lignes.forEach((a, idx) => {
      const notes = a.notes_evaluation || {};
      const values = [
        idx + 1,
        a.nom_prenoms || '',
        a.matricule || '',
        a.nom_epoux || '',
        formatGenre(a.genre),
        a.corps_grade || '',
        a.statut_actuel || '',
        a.statut_ancien || '',
        a.fonction || '',
        a.cours_tenu_service || '',
        a.anciennete_generale || '',
        a.anciennete_departement || '',
        a.anciennete_poste || '',
        a.age ?? '',
        formatDateFr(a.date_naissance),
        formatDateFr(a.date_premiere_prise_service),
        formatDateFr(a.date_arrivee_poste),
        formatDateFr(a.date_arrivee_departement),
        formatDateFr(a.date_retraite),
        a.departements_servis || '',
        a.annee_cap || '',
        notes['2022'] ?? '',
        notes['2023'] ?? '',
        notes['2024'] ?? '',
        formatContacts(a),
        a.observations || '',
      ];

      const row = ws.getRow(currentRow);
      row.values = values;
      row.height = 22;
      for (let c = 1; c <= 26; c++) {
        const cell = row.getCell(c);
        cell.font = { name: 'Calibri', size: 9, color: { argb: 'FF263445' } };
        cell.border = BORDER_THIN;
        cell.alignment = {
          horizontal: [1, 5, 14, 15, 16, 17, 18, 19, 21, 22, 23, 24].includes(c) ? 'center' : 'left',
          vertical: 'middle',
          wrapText: true,
        };
      }
      currentRow++;
    });
  }

  // Pied de signature du modèle officiel
  currentRow += 2;
  ws.mergeCells(`B${currentRow}:J${currentRow}`);
  ws.getCell(`B${currentRow}`).value = 'Fait à …………………………………………, le …………………………';
  ws.getCell(`B${currentRow}`).font = { name: 'Calibri', size: 10 };

  ws.mergeCells(`R${currentRow}:Z${currentRow}`);
  ws.getCell(`R${currentRow}`).value = 'Signature, Nom et prénoms du CCS';
  ws.getCell(`R${currentRow}`).font = { name: 'Calibri', size: 10, bold: true };
  ws.getCell(`R${currentRow}`).alignment = { horizontal: 'right' };

  const buffer = await wb.xlsx.writeBuffer();
  const blob = new Blob([buffer], {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = nomFichier;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
