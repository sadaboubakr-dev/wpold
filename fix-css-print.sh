cat << 'INNER_EOF' >> src/index.css

/* Official PDF Export Styles */
.pdf-export-mode {
  background-color: white !important;
  color: black !important;
}
.pdf-export-mode * {
  color: black !important;
  border-color: black !important;
}
.pdf-export-mode .bg-zinc-950,
.pdf-export-mode .bg-zinc-900\/20,
.pdf-export-mode .bg-zinc-900\/40,
.pdf-export-mode .bg-zinc-950\/20,
.pdf-export-mode .bg-zinc-950\/30,
.pdf-export-mode .bg-zinc-950\/40,
.pdf-export-mode .bg-zinc-950\/80 {
  background-color: transparent !important;
}
.pdf-export-mode input {
  background-color: transparent !important;
  border: none !important;
  color: black !important;
  box-shadow: none !important;
}
.pdf-export-mode .print\:hidden {
  display: none !important;
}
INNER_EOF
bash fix-css-print.sh