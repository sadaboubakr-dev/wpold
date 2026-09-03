import re

with open("src/components/G50.tsx", "r") as f:
    content = f.read()

# Replace case 1
case_1_new = """      case 1:
        return (
          <div className="space-y-6 print:space-y-0.5">
            <div className="text-center space-y-1.5 pb-4 border-b border-zinc-800 print:border-[#164e8c] relative">
              <div className="absolute -top-3 right-2 bg-zinc-950 px-2 font-bold text-xs print:bg-white">Série G n°50 (2025)</div>
              <div className="text-[8px] text-right mt-2 font-bold font-sans">هام : هذا التصريح يجب أن يوضع في قباضة<br/>الضرائب خلال العشرين يوم الأولى من الشهر.</div>
              <div className="text-[8px] text-left font-bold font-sans">Important : La déclaration doit être<br/>déposée à la recette des impôts avant<br/>les vingt premiers jours du mois.</div>
              <div className="text-center font-bold text-[9px] mt-2">رمز النشاط CODE ACTIVITE</div>
              <div className="flex justify-center mt-1">
                 {renderCharBoxes((enterprise.codesActivite || '').replace(/[^0-9a-zA-Z]/g, ''), 6)}
              </div>
            </div>
            <div className="bg-zinc-950/40 p-2 rounded-2xl border border-zinc-850/60 space-y-2 print:space-y-0.5 print:bg-transparent print:border-[#164e8c] print:border-2 text-left print:mb-1">
              <div className="grid grid-cols-2 gap-2 print:gap-0.5">
                <div className="space-y-1.5">
                  <label className="block text-[9px] font-black text-[#686A6C] dark:text-[#686A6C] uppercase tracking-wider">NIF (N° d'identification Fiscale)</label>
                  {renderCharBoxes(enterprise.nif || '123456789012345', 15)}
                </div>
                <div className="space-y-1.5">
                  <label className="block text-[9px] font-black text-[#686A6C] dark:text-[#686A6C] uppercase tracking-wider">NIN (N° d'identification Nationale)</label>
                  {renderCharBoxes(enterprise.nis || '999999999999999', 15)}
                </div>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-12 print:grid-cols-12 gap-2 print:gap-0.5 pt-1 print:pt-0 items-end">
                <div className="md:col-span-3 print:col-span-3">
                  <label className="block text-[9px] font-black text-[#686A6C] dark:text-[#686A6C] uppercase mb-1">Forme Juridique</label>
                  {renderCharBoxes('SARL', 4)}
                </div>
                <div className="md:col-span-5 print:col-span-5">
                  <label className="block text-[9px] font-black text-[#686A6C] dark:text-[#686A6C] uppercase mb-1">Article d'Imposition</label>
                  {renderCharBoxes(enterprise.ai || '16032456789', 11)}
                </div>
                <div className="md:col-span-4 print:col-span-4 text-xs pb-0.5">
                  <span className="text-[9px] font-bold text-zinc-500 uppercase block">Profession / Activité (النشاط أو المهنة)</span>
                  <span className="font-bold text-zinc-300 print:text-black print:text-[7.5px]">Services du Numérique / Conseil</span>
                </div>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 print:gap-0.5 pt-1 print:pt-0">
                <div className="text-xs">
                  <span className="text-[9px] font-bold text-zinc-500 uppercase block">M. (nom et prénom - raison sociale) / السيد(ة)</span>
                  <span className="font-extrabold text-black text-sm print: print:text-[7.5px]">{enterprise.nom}</span>
                </div>
                <div className="text-xs">
                  <span className="text-[9px] font-bold text-zinc-500 uppercase block">Adresse / العنوان</span>
                  <span className="font-semibold text-zinc-400 print:text-black print:text-[7.5px]">{[enterprise.adresse, enterprise.commune, enterprise.daira, enterprise.wilaya].filter(Boolean).join(', ') || 'Cité des 500 Logements, Alger'}</span>
                </div>
              </div>
            </div>

            {/* Page 1 Form Table */}
            <div className="border border-zinc-800 rounded-2xl overflow-x-auto print:border-[#164e8c] print:border-[1.5px]">
              <div className="flex min-w-[600px] md:min-w-0 print:min-w-0 bg-zinc-950/80 border-b border-zinc-850 text-[9px] font-black text-zinc-400 uppercase tracking-wider py-1.5 print:py-0.5 print:bg-[#f0f5fa] print:text-[#164e8c] print:border-[#164e8c] print:text-[7.5px]">
                <div className="w-14 text-center shrink-0 border-r border-zinc-850 print:border-[#164e8c] flex items-center justify-center">code</div>
                <div className="flex-1 px-3 text-left flex items-center">Catégorie de revenus soumis à la retenue à la source IRG</div>
                <div className="w-40 text-center shrink-0 border-l border-zinc-850 print:border-[#164e8c] flex items-center justify-center">Revenus imposables</div>
                <div className="w-14 text-center shrink-0 border-l border-zinc-850 print:border-[#164e8c] flex items-center justify-center">Taux</div>
                <div className="w-36 text-center shrink-0 border-l border-zinc-850 print:border-[#164e8c] flex items-center justify-center">Montants à payer (DA)</div>
              </div>

              <div className="bg-zinc-900/20 py-1 px-3 border-b border-zinc-800 font-extrabold text-xs text-zinc-200 print:text-black print:border-[#164e8c] print:bg-zinc-50 text-left">
                Prestations de services réalisées par des entreprises étrangères:
              </div>
              {renderOfficialRow('E1M10', '- Sommes payées en rémunération des prestations de Services réalisées par des entreprises étrangères (catégorie IRG)', 'E1M10_base', '24%', E1M10_amt)}
              {renderOfficialRow('E1M20', "- Produits perçus par les inventeurs au titre soit de la concession de licence d'exploitation de leurs brevets, soit de la cession ou concession de marques de fabrique, procédés ou formules de fabrication", 'E1M20_base', '24%', E1M20_amt)}
              {renderOfficialRow('E1M30', '- Sommes versées sous forme de cachets ou droits d’auteurs aux artistes ayant leur domicile fiscal hors d’Algérie', 'E1M30_base', '15%', E1M30_amt)}
              <div className="flex bg-zinc-950/30 border-b border-zinc-850 text-[11px] font-black text-zinc-300 py-1.5 pr-0 print:border-[#164e8c] print:text-black print:text-[7.5px]">
                <div className="w-14 text-center shrink-0 border-r border-zinc-850 print:border-[#164e8c] flex items-center justify-center">1</div>
                <div className="flex-1 px-3 font-extrabold text-zinc-400 print:text-black text-center flex items-center justify-center underline decoration-2 underline-offset-2">Sous Total</div>
                <div className="w-40 shrink-0 border-l border-zinc-850 print:border-[#164e8c] flex items-center justify-end"></div>
                <div className="w-14 shrink-0 border-l border-zinc-850 print:border-[#164e8c] flex items-center justify-center"></div>
                <div className="w-36 shrink-0 text-end font-mono pr-2 text-primary print:text-black print:text-[7.5px] border-l border-zinc-850 px-2 print:border-[#164e8c] flex items-center justify-end">{p1_sub1?.toLocaleString(undefined, { minimumFractionDigits: 2 })}</div>
              </div>

              <div className="bg-zinc-900/20 py-1 px-3 border-b border-zinc-800 font-extrabold text-xs text-zinc-200 print:text-black print:border-[#164e8c] print:bg-zinc-50 text-left">
                Revenus des Capitaux Mobiliers:
              </div>
              {renderOfficialRow('E2M10', '- Revenus distribués aux personnes physiques résidentes Soumis à une retenue libératoire', 'E2M10_base', '10%', E2M10_amt)}
              {renderOfficialRow('E2M20', '- Produits de bons de caisse anonyme', 'E2M20_base', '50%', E2M20_amt)}
              {renderOfficialRow('E2M30', '- Les revenus des créances, dépôts et cautionnements', 'E2M30_base', '10%', E2M30_amt)}
              {renderOfficialRow('E2M40', '- Intérêts des sommes inscrites sur les livrets d\\'épargne ou les comptes d\\'épargne particuliers:', 'E2M40_base', '', 0, true)}
              {renderOfficialRow('E2M50', '\\u00A0\\u00A0O Fraction des intérêts inférieure ou égale à 50.000 DA', 'E2M50_base', '1%', E2M50_amt)}
              {renderOfficialRow('E2M60', '\\u00A0\\u00A0O Fraction du revenu supérieure à 50.000 DA', 'E2M60_base', '10%', E2M60_amt)}
              {renderOfficialRow('E2M70', '- Les bénéfices répartis au profit de personnes physiques et Personnes morales non résidentes en Algérie', 'E2M70_base', '15%', E2M70_amt)}
              {renderOfficialRow('E2M80', '- Plus-values de cession d’actions ou de parts sociales réalisées par les personnes physiques résidentes', 'E2M80_base', '15%', E2M80_amt)}
              {renderOfficialRow('E2M90', '- Plus-values de cession d’actions ou de parts sociales réalisées par des personnes physiques non résidentes', 'E2M90_base', '20%', E2M90_amt)}
              {renderOfficialRow('E2M95', '- Plus-values de cession d’actions ou de parts sociales réalisées Par des personnes physiques non résidentes (pays conventionnés)', 'E2M95_base', '...%', E2M95_amt)}
              {renderOfficialRow('E2M100', '- Bénéfices des sociétés étrangères non résidentes (succursale établie en Algérie ou toute autre installation professionnelle au sens fiscal – article 46-8 du CIDTA) sauf pays conventionnés.', 'E2M100_base', '15%', E2M100_amt)}
              <div className="flex bg-zinc-950/30 border-b border-zinc-850 text-[11px] font-black text-zinc-300 py-1.5 pr-0 print:border-[#164e8c] print:text-black print:text-[7.5px]">
                <div className="w-14 text-center shrink-0 border-r border-zinc-850 print:border-[#164e8c] flex items-center justify-center">2</div>
                <div className="flex-1 px-3 font-extrabold text-zinc-400 print:text-black text-center flex items-center justify-center underline decoration-2 underline-offset-2">Sous Total</div>
                <div className="w-40 shrink-0 border-l border-zinc-850 print:border-[#164e8c] flex items-center justify-end"></div>
                <div className="w-14 shrink-0 border-l border-zinc-850 print:border-[#164e8c] flex items-center justify-center"></div>
                <div className="w-36 shrink-0 text-end font-mono pr-2 text-primary print:text-black print:text-[7.5px] border-l border-zinc-850 px-2 print:border-[#164e8c] flex items-center justify-end">{p1_sub2?.toLocaleString(undefined, { minimumFractionDigits: 2 })}</div>
              </div>

              <div className="bg-zinc-900/20 py-1 px-3 border-b border-zinc-800 font-extrabold text-xs text-zinc-200 print:text-black print:border-[#164e8c] print:bg-zinc-50 text-left">
                Revenus locatifs:
              </div>
              {renderOfficialRow('E1L10', '- Revenus de location à titre civil de biens immobiliers collectif à usage d’habitation', 'E1L10_base', '7%', E1L10_amt)}
              {renderOfficialRow('E1L20', '- Revenus de location à titre civil de biens immobiliers individuel', 'E1L20_base', '10%', E1L20_amt)}
              {renderOfficialRow('E1L30', '- Location de locaux à usage commercial ou professionnel', 'E1L30_base', '15%', E1L30_amt)}
              {renderOfficialRow('E1L40', '- Les revenus issus de la location de salles des fêtes, fêtes foraines et de cirques', 'E1L40_base', '15%', E1L40_amt)}
              <div className="flex bg-zinc-950/30 text-[11px] font-black text-zinc-300 py-1.5 pr-0 print:border-[#164e8c] print:text-black print:text-[7.5px]">
                <div className="w-14 text-center shrink-0 border-r border-zinc-850 print:border-[#164e8c] flex items-center justify-center">3</div>
                <div className="flex-1 px-3 font-extrabold text-zinc-400 print:text-black text-center flex items-center justify-center underline decoration-2 underline-offset-2">Sous Total</div>
                <div className="w-40 shrink-0 border-l border-zinc-850 print:border-[#164e8c] flex items-center justify-end"></div>
                <div className="w-14 shrink-0 border-l border-zinc-850 print:border-[#164e8c] flex items-center justify-center"></div>
                <div className="w-36 shrink-0 text-end font-mono pr-2 text-primary print:text-black print:text-[7.5px] border-l border-zinc-850 px-2 print:border-[#164e8c] flex items-center justify-end">{p1_sub3?.toLocaleString(undefined, { minimumFractionDigits: 2 })}</div>
              </div>
            </div>
          </div>
        );"""

case_2_new = """      case 2:
        return (
          <div className="space-y-6 print:space-y-0.5">
            {/* Traitements et salaires */}
            <div className="space-y-2 print:space-y-0">
              <div className="border border-zinc-800 rounded-2xl overflow-x-auto print:border-[#164e8c] print:border-[1.5px]">
                <div className="bg-zinc-900/20 py-1 px-3 border-b border-zinc-800 font-extrabold text-xs text-zinc-200 print:text-black print:border-[#164e8c] print:bg-zinc-50 text-left underline decoration-1 underline-offset-2">
                  Traitements et salaires :
                </div>
                {renderOfficialRow('E2L20', '- Traitements et salaires versés par les employeurs :', 'E2L20_base', '', 0, true)}
                {renderOfficialRow('E2L30', '\\u00A0\\u00A0O Personnel résident;', String(irgSalaires / 0.15), 'Barème', E2L30_amt, true)}
                {renderOfficialRow('E2L40', '\\u00A0\\u00A0O Personnel non résident', 'E2L40_base', 'Barème', E2L40_amt)}
                {renderOfficialRow('E2L50', '- Primes de rendement, gratification ou autres, ainsi que les rappels y afférents, d’une périodicité autre que mensuelle servies par les employeurs', 'E2L50_base', '10%', E2L50_amt)}
                {renderOfficialRow('E2L60', '- Sommes versées à des personnes exerçant, en sus de leur activité principale de salarié, une activité d’enseignement, de recherche, de surveillance ou d’assistanat à titre vacataire, ainsi que les rémunérations provenant de toutes activités occasionnelles à caractère intellectuel (montant annuel n’excède pas 2 000 000 DA)', 'E2L60_base', '10%', E2L60_amt)}
                <div className="flex bg-zinc-950/30 text-[11px] font-black text-zinc-300 py-1.5 pr-0 print:border-[#164e8c] print:text-black print:text-[7.5px]">
                  <div className="w-14 text-center shrink-0 border-r border-zinc-850 print:border-[#164e8c] flex items-center justify-center">4</div>
                  <div className="flex-1 px-3 font-extrabold text-zinc-400 print:text-black text-center flex items-center justify-center underline decoration-2 underline-offset-2">Sous Total</div>
                  <div className="w-40 shrink-0 border-l border-zinc-850 print:border-[#164e8c] flex items-center justify-end"></div>
                  <div className="w-14 shrink-0 border-l border-zinc-850 print:border-[#164e8c] flex items-center justify-center"></div>
                  <div className="w-36 shrink-0 text-end font-mono pr-2 text-primary print:text-black print:text-[7.5px] border-l border-zinc-850 px-2 print:border-[#164e8c] flex items-center justify-end">{p2_sub4?.toLocaleString(undefined, { minimumFractionDigits: 2 })}</div>
                </div>
              </div>
            </div>

            {/* Solde de liquidation IRG */}
            <div className="space-y-2 pt-4">
              <div className="border border-zinc-800 rounded-2xl overflow-x-auto print:border-[#164e8c] print:border-[1.5px]">
                <div className="bg-zinc-900/20 py-1 px-3 border-b border-zinc-800 font-extrabold text-xs text-zinc-200 print:text-black print:border-[#164e8c] print:bg-zinc-50 text-left underline decoration-1 underline-offset-2">
                  SOLDE DE LIQUIDATION IRG / Professionnel:
                </div>
                {renderOfficialRow('E3L10', 'Résultat taxable:', 'E3L10_base', '', 0, true)}
                {renderOfficialRow('', 'Montant des acomptes à verser', '', '', 0, true)}
                {renderOfficialRow('', 'A) - IRG/ au taux de:', '', '', 0, true)}
                {renderOfficialRow('E3L20', 'Montant du 1er acompte (1)', 'E3L20_val', '.....%', 0)}
                {renderOfficialRow('E3L30', 'Montant du 2ème acompte (2)', 'E3L30_val', '.....%', 0)}
                {renderOfficialRow('E3L40', 'Acomptes versés par les entreprises non résidentes (3)', 'E3L40_val', '', 0)}
                {renderOfficialRow('E3L50', 'Crédit d’impôt (4)', 'E3L50_val', '', 0)}
                {renderOfficialRow('E3L60', 'B) – Montant global à déduire (1+2+3+4)', 'E3L60_val', '', 0)}
                {renderOfficialRow('E3L70', 'Solde de liquidation (A-B)', 'E3L70_val', 'Barème', 0)}
                {renderOfficialRow('E3L80', 'Excédent de versement (B-A)', 'E3L80_val', '', 0)}
                {renderOfficialRow('E3L90', 'Minimum d’Imposition', 'E3L90_val', '', 0)}
                <div className="flex bg-zinc-950/30 border-t border-zinc-850 text-[11px] font-black text-zinc-300 py-1.5 pr-0 print:border-[#164e8c] print:text-black print:text-[7.5px]">
                  <div className="w-14 text-center shrink-0 border-r border-zinc-850 print:border-[#164e8c] flex items-center justify-center">5</div>
                  <div className="flex-1 px-3 font-extrabold text-zinc-400 print:text-black text-center flex items-center justify-center underline decoration-2 underline-offset-2">Sous Total</div>
                  <div className="w-40 shrink-0 border-l border-zinc-850 print:border-[#164e8c] flex items-center justify-end"></div>
                  <div className="w-14 shrink-0 border-l border-zinc-850 print:border-[#164e8c] flex items-center justify-center"></div>
                  <div className="w-36 shrink-0 text-end font-mono pr-2 text-primary print:text-black print:text-[7.5px] border-l border-zinc-850 px-2 print:border-[#164e8c] flex items-center justify-end"></div>
                </div>
              </div>
            </div>
          </div>
        );"""

case_3_new = """      case 3:
        return (
          <div className="space-y-6 print:space-y-0.5">
            <div className="border border-zinc-800 rounded-2xl overflow-x-auto print:border-[#164e8c] print:border-[1.5px]">
              <div className="bg-zinc-900/20 py-1 px-3 border-b border-zinc-800 font-extrabold text-xs text-zinc-200 print:text-black print:border-[#164e8c] print:bg-zinc-50 text-left underline decoration-1 underline-offset-2">
                IMPOT SUR LES BENEFICES DES SOCIETES:
              </div>
              {renderOfficialRow('E1B40', '- Résultat taxable:', 'E1B40_base', '', 0, true)}
              {renderOfficialRow('E1B60', '- Montant du capital social appelé', 'E1B60_base', '5%', 0, true)}
              {renderOfficialRow('', 'A) IBS au taux de :', '', '', 0, true)}
              {renderOfficialRow('E1B10', '- Activités de production de biens', 'E1B10_base', '19%', E1B10_amt)}
              {renderOfficialRow('E1B20', '- Activité de bâtiment, de travaux publics et d’hydraulique ainsi que les activités touristiques et thermales à l’exclusion des agences de voyages', 'E1B20_base', '23%', E1B20_amt)}
              {renderOfficialRow('E1B30', '- Les activités de commerce et de services', 'E1B30_base', '26%', E1B30_amt)}
              {renderOfficialRow('E1B70', 'Excédent de versement antérieur à déduire (1)', 'E1B70_val', '', 0)}
              {renderOfficialRow('E1B80', 'Montant du 1er acompte (2)', 'E1B80_val', '', 0)}
              {renderOfficialRow('E1B81', 'Montant du 2ème acompte (3)', 'E1B81_val', '', 0)}
              {renderOfficialRow('E1B82', 'Montant du 3ème acompte (4)', 'E1B82_val', '', 0)}
              {renderOfficialRow('E1B83', 'Acomptes versés par les sociétés non résidentes (5)', 'E1B83_val', '0,5%', 0)}
              {renderOfficialRow('E1B84', 'Crédit d’impôt (6)', 'E1B84_val', '', 0)}
              {renderOfficialRow('E1B85', 'B) Montant global à déduire (1+2+3+4+5+6)', 'E1B85_val', '', 0)}
              {renderOfficialRow('E1B86', 'Solde de liquidation / IBS à payer (A-B)', 'E1B86_val', '', E1B86_amt)}
              {renderOfficialRow('E1B90', 'C) Excédent de versement à reporter (B-A)', 'E1B90_val', '', 0)}
              {renderOfficialRow('E1B91', 'Minimum d’Imposition', 'E1B91_val', '', 0)}
              
              <div className="bg-zinc-900/20 py-1 px-3 border-y border-zinc-800 font-extrabold text-xs text-zinc-200 print:text-black print:border-[#164e8c] print:bg-zinc-50 text-left underline decoration-1 underline-offset-2">
                IBS RETENUS A LA SOURCE
              </div>
              {renderOfficialRow('E1B100', '- Revenus des créances, dépôts et cautionnement', 'E1B100_base', '10%', E1B100_amt)}
              {renderOfficialRow('E1B110', '- Revenus provenant de bons de caisses anonymes', 'E1B110_base', '50%', E1B110_amt)}
              {renderOfficialRow('E1B120', '- Revenus perçus dans le cadre d’un contrat de management', 'E1B120_base', '20%', E1B120_amt)}
              {renderOfficialRow('E1B130', '- Produits versés à des inventeurs résidents à l’étranger au titre, soit de la concession de licence de l’exploitation de leurs brevets, soit de la cession ou concession de marque de fabrique, procédé ou formule de fabrication', 'E1B130_base', '24%', E1B130_amt)}
              {renderOfficialRow('E1B140', '- Revenus des entreprises étrangères de transport maritime…', 'E1B140_base', '10%', E1B140_amt)}
              {renderOfficialRow('E1B150', '- Plus values de cession d’actions ou de parts sociales réalisées par des personnes physiques non résidentes d’actions ou de parts sociales réalisées par des personnes morales non résidentes (pays non conventionné) ......(1)', 'E1B150_base', '20%', E1B150_amt)}
              {renderOfficialRow('E1B160', '- Plus values de cession d’actions ou de parts sociales réalisées par des personnes physiques non résidentes d’actions ou de parts sociales réalisées par des personnes morales non résidentes (pays conventionnés)', 'E1B160_base', '...%', 0, true)}
              {renderOfficialRow('E1B170', '- Sommes payées à des sociétés n’ayant pas d’installation permanente en Algérie, en rémunération de prestations de services', 'E1B170_base', '...%', 0, true)}
              
              <div className="flex bg-zinc-950/30 text-[11px] font-black text-zinc-300 py-1.5 pr-0 print:border-[#164e8c] print:text-black print:text-[7.5px] border-t border-zinc-850">
                <div className="w-14 text-center shrink-0 border-r border-zinc-850 print:border-[#164e8c] flex items-center justify-center">6</div>
                <div className="flex-1 px-3 font-extrabold text-zinc-400 print:text-black text-center flex items-center justify-center underline decoration-2 underline-offset-2">Sous Total</div>
                <div className="w-40 shrink-0 border-l border-zinc-850 print:border-[#164e8c] flex items-center justify-end"></div>
                <div className="w-14 shrink-0 border-l border-zinc-850 print:border-[#164e8c] flex items-center justify-center"></div>
                <div className="w-36 shrink-0 text-end font-mono pr-2 text-primary print:text-black print:text-[7.5px] border-l border-zinc-850 px-2 print:border-[#164e8c] flex items-center justify-end"></div>
              </div>
            </div>
          </div>
        );"""

content = re.sub(r'      case 1:\n.*?(?=      case 2:)', case_1_new + "\n", content, flags=re.DOTALL)
content = re.sub(r'      case 2:\n.*?(?=      case 3:)', case_2_new + "\n", content, flags=re.DOTALL)
content = re.sub(r'      case 3:\n.*?(?=      case 4:)', case_3_new + "\n", content, flags=re.DOTALL)

with open("src/components/G50.tsx", "w") as f:
    f.write(content)
