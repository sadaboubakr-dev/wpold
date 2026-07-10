cat << 'INNER_EOF' >> src/index.css

/* PDF Export Exact Official Layout Overrides */
.pdf-export-mode {
  background-color: white !important;
  color: black !important;
  padding: 10px;
}

.pdf-export-mode * {
  color: black;
}

.pdf-export-mode .print\:hidden {
  display: none !important;
}

.pdf-export-mode .border,
.pdf-export-mode .border-b,
.pdf-export-mode .border-l,
.pdf-export-mode .border-r,
.pdf-export-mode .border-t {
  border-color: #2b5a9e !important;
}

.pdf-export-mode .text-primary,
.pdf-export-mode .text-zinc-500,
.pdf-export-mode .text-zinc-400 {
  color: black !important;
}

.pdf-export-mode .bg-zinc-950\/20,
.pdf-export-mode .bg-zinc-900\/20,
.pdf-export-mode .bg-zinc-950\/80,
.pdf-export-mode .bg-zinc-950\/30,
.pdf-export-mode .bg-zinc-900\/40,
.pdf-export-mode .bg-zinc-950\/40,
.pdf-export-mode .bg-zinc-950 {
  background-color: transparent !important;
}

.pdf-export-mode table,
.pdf-export-mode th,
.pdf-export-mode td {
  border-color: #2b5a9e !important;
}

.pdf-export-mode input {
  display: none !important;
}
INNER_EOF
bash fix-css.sh