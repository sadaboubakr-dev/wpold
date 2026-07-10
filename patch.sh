sed -i 's/  .print\\:hidden, /  .print\\:hidden, /g' src/index.css
sed -i 's/  button, /  button { display: none !important; }/g' src/index.css
sed -i 's/  input, //g' src/index.css
sed -i 's/  select {/  input, select { background: transparent !important; border: none !important; color: black !important; appearance: none !important; -webkit-appearance: none !important; box-shadow: none !important; }/g' src/index.css
