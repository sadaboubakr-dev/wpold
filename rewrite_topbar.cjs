const fs = require('fs');
let content = fs.readFileSync('src/App.tsx', 'utf8');

const targetRegex = /\{\/\* Clean Enterprise Card \*\/\}(.|\n)*?\{t\('app\.switchFolder'\)\}\n\s*<\/MuiButton>\n\s*\{\/\* Exercice Year Dropdown Trigger Button \*\/\}(.|\n)*?\{db\.enterprise\.exercice\}\n\s*<\/MuiButton>/g;

const replacement = `{/* Enterprise & Exercice Group */}
                <Box sx={{
                  display: 'flex',
                  alignItems: 'stretch',
                  bgcolor: 'background.paper',
                  borderRadius: 1.5,
                  border: 1,
                  borderColor: 'divider',
                  overflow: 'hidden'
                }}>
                  {/* Clean Enterprise Info */}
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, px: 2, py: 0.85 }}>
                    <AlgerianFlagIcon />
                    <Typography variant="body2" sx={{ fontWeight: 700, color: 'text.primary', fontSize: '13px' }}>
                      {db.enterprise.nom}
                    </Typography>
                    <Box sx={{ borderLeft: 1, borderColor: 'divider', height: 14 }} />
                    <Box sx={{
                      px: 1,
                      py: 0.2,
                      bgcolor: theme === 'dark' ? 'rgba(16, 185, 129, 0.15)' : 'rgba(0, 122, 61, 0.08)',
                      color: theme === 'dark' ? '#34d399' : 'primary.main',
                      fontWeight: 700,
                      borderRadius: 1,
                      fontSize: '11px',
                      border: '1px solid',
                      borderColor: theme === 'dark' ? 'rgba(16, 185, 129, 0.3)' : 'rgba(0, 122, 61, 0.2)'
                    }}>
                      {db.enterprise.regime}
                    </Box>
                  </Box>
                  
                  {/* Switcher Dropdown Trigger Button */}
                  <MuiButton
                    size="small"
                    onClick={handleOpenCompanyMenu}
                    endIcon={<ArrowDropDownIcon />}
                    startIcon={<BuildingIcon />}
                    sx={{
                      borderRadius: 0,
                      border: 0,
                      borderLeft: 1,
                      borderColor: 'divider',
                      px: 1.5,
                      fontWeight: 600,
                      fontSize: '12px',
                      textTransform: 'none',
                      color: 'text.primary',
                      minWidth: 0,
                      '&:hover': {
                        bgcolor: 'action.hover'
                      }
                    }}
                  >
                    {t('app.switchFolder')}
                  </MuiButton>

                  {/* Exercice Year Dropdown Trigger Button */}
                  <MuiButton
                    size="small"
                    onClick={handleOpenExerciceMenu}
                    endIcon={<ArrowDropDownIcon />}
                    startIcon={<HistoryIcon />}
                    sx={{
                      borderRadius: 0,
                      border: 0,
                      borderLeft: 1,
                      borderColor: 'divider',
                      px: 1.5,
                      fontWeight: 600,
                      fontSize: '12px',
                      textTransform: 'none',
                      color: 'text.primary',
                      minWidth: 0,
                      '&:hover': {
                        bgcolor: 'action.hover'
                      }
                    }}
                  >
                    {lang === 'fr' ? 'Exercice' : 'سنة'} : {db.enterprise.exercice}
                  </MuiButton>
                </Box>`;

if (targetRegex.test(content)) {
  content = content.replace(targetRegex, replacement);
  fs.writeFileSync('src/App.tsx', content);
  console.log('Successfully replaced!');
} else {
  console.log('Regex did not match.');
}
