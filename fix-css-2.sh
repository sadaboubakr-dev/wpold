cat << 'INNER_EOF' >> src/index.css

.pdf-export-mode input {
  display: block !important;
  background: transparent !important;
  border: none !important;
  color: black !important;
  appearance: none !important;
  padding: 0 !important;
}
INNER_EOF
bash fix-css-2.sh